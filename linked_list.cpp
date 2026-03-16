#include <iostream>
#include <cstdlib>

using namespace std;

// Node Structure (keep this the same)
struct Node {
    int data;
    Node* next;
};

// Global head (keep this the same)
Node* head = nullptr;

// ... (Keep the working addNode function the same) ... 

extern "C" {
    void addNode(int val) {
        // ... (Your previous working addNode code here) ...
        Node* newNode = (Node*)malloc(sizeof(Node));
        if (newNode == nullptr) return; 

        newNode->data = val;
        newNode->next = nullptr;

        if (head == nullptr) {
            head = newNode;
        } else {
            Node* current = head;
            while (current->next != nullptr) {
                current = current->next;
            }
            current->next = newNode;
        }
        cout << "WASM: Added node with data " << val << endl;
    }
}
// --- NEW FUNCTION: Delete a node by value ---
extern "C" {
    void deleteNode(int val) {
        Node* current = head;
        Node* prev = nullptr;

        // Case 1: Head node itself holds the key
        if (current != nullptr && current->data == val) {
            head = current->next; // Changed head
            free(current);       // Free old head
            cout << "WASM: Deleted node with data " << val << " (Head)." << endl;
            return;
        }

        // Case 2: Search for the key to be deleted
        while (current != nullptr && current->data != val) {
            prev = current;
            current = current->next;
        }

        // Case 3: Key was not present in list
        if (current == nullptr) {
            cout << "WASM: Delete failed. Value " << val << " not found." << endl;
            return;
        }

        // Case 4: Unlink the node from the linked list
        prev->next = current->next;
        free(current); // Free the memory
        cout << "WASM: Deleted node with data " << val << "." << endl;
    }
}

// --- NEW FUNCTION: Clear the entire list ---
extern "C" {
    void clearList() {
        Node* current = head;
        Node* next;

        while (current != nullptr) {
            next = current->next;
            free(current); // Free the current node's memory
            current = next;
        }

        head = nullptr; // Reset the head pointer
        cout << "WASM: List cleared." << endl;
    }
}


// --- NEW FUNCTIONS FOR DATA TRANSFER ---

// 1. Function to return the current size of the linked list
extern "C" {
    int getListSize() {
        int count = 0;
        Node* current = head;
        while (current != nullptr) {
            count++;
            current = current->next;
        }
        return count;
    }
}

// 2. Function to write the list data into a memory buffer
// This function assumes the buffer is large enough (based on getListSize)
extern "C" {
    void getListData(int *buffer) {
        Node* current = head;
        int i = 0;
        while (current != nullptr) {
            buffer[i] = current->data; // Write data to the address pointed to by buffer
            current = current->next;
            i++;
        }
    }
}

// Add this to the bottom of linked_list.cpp
extern "C" {
    int getNodeAt(int index) {
        Node* current = head;
        int count = 0;
        while (current != nullptr) {
            if (count == index) return current->data;
            count++;
            current = current->next;
        }
        return -1; // Should not happen
    }
}

int main() {
    return 0;
}