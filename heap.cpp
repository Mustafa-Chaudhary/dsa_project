#include <iostream>
#include <vector>
#include <algorithm>
#include <cstdio>

using namespace std;

vector<int> heap;
bool isMinHeap = true;

// --- Helper Functions ---
int getParent(int i) { return (i - 1) / 2; }
int getLeft(int i) { return (2 * i + 1); }
int getRight(int i) { return (2 * i + 2); }

void swapNodes(int i, int j) {
    int temp = heap[i];
    heap[i] = heap[j];
    heap[j] = temp;
}

// Compare based on Min/Max mode
// Returns true if 'child' violates the property with 'parent' and needs to move up
bool shouldSwap(int childVal, int parentVal) {
    if (isMinHeap) return childVal < parentVal; // Min: Child smaller? Swap.
    else return childVal > parentVal;           // Max: Child larger? Swap.
}

extern "C" {
    
    void setHeapType(int type) {
        isMinHeap = (type == 1);
        heap.clear();
        printf("Switched to %s Heap\n", isMinHeap ? "Min" : "Max");
    }

    // 1. Insert Raw (No Heapify) - Step 1 of Animation
    void insertHeapRaw(int value) {
        heap.push_back(value);
    }

    // 2. Step Heapify Up (Returns index of parent swapped with, or -1 if done)
    int stepHeapifyUp(int index) {
        if (index <= 0) return -1; // Root or error

        int p = getParent(index);
        if (shouldSwap(heap[index], heap[p])) {
            swapNodes(index, p);
            return p; // Return the new index of the node
        }
        return -1; // No swap needed, placed correctly
    }

    // 3. Extract Root Raw (Swap & Pop only) - Step 1 of Extraction
    int extractRootRaw() {
        if (heap.empty()) return -1;
        int rootVal = heap[0];
        heap[0] = heap.back();
        heap.pop_back();
        return rootVal;
    }

    // 4. Step Heapify Down (Returns index of child swapped with, or -1 if done)
    int stepHeapifyDown(int index) {
        int left = getLeft(index);
        int right = getRight(index);
        int target = index;

        // Find target to swap with
        if (left < heap.size()) {
            if (shouldSwap(heap[left], heap[target])) target = left;
        }
        if (right < heap.size()) {
            if (shouldSwap(heap[right], heap[target])) target = right;
        }

        if (target != index) {
            swapNodes(index, target);
            return target; // Return new index
        }
        return -1; // Done
    }

    // --- Visualization Helpers ---
    void clearHeap() { heap.clear(); }
    int getHeapSize() { return heap.size(); }
    int getHeapElement(int index) {
        if (index < 0 || index >= heap.size()) return -1;
        return heap[index];
    }
    
    // Allow standard insert for non-animated mode if needed
    void insertHeap(int value) {
        insertHeapRaw(value);
        int i = heap.size() - 1;
        while(i > 0) {
            int p = stepHeapifyUp(i);
            if(p == -1) break;
            i = p;
        }
    }
    
    void extractRoot() {
        extractRootRaw();
        int i = 0;
        while(true) {
            int next = stepHeapifyDown(i);
            if(next == -1) break;
            i = next;
        }
    }
}