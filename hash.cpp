#include <iostream>
#include <vector>
#include <cstdio>

using namespace std;

#define TABLE_SIZE 13

struct HashNode {
    int data;
    bool occupied; // true = slot is full, false = empty
};

HashNode hashTable[TABLE_SIZE];

// Initialize table on startup
void initTable() {
    for (int i = 0; i < TABLE_SIZE; i++) {
        hashTable[i].occupied = false;
    }
}

int hashFunction(int key) {
    return key % TABLE_SIZE;
}

extern "C" {

    void insertHash(int key) {
        int index = hashFunction(key);
        printf("--- Insert %d (Hash: %d %% %d = %d) ---\n", key, key, TABLE_SIZE, index);

        int originalIndex = index;
        int attempts = 0;

        while (hashTable[index].occupied) {
            // Check for duplicates (optional)
            if (hashTable[index].data == key) {
                printf("   Duplicate key %d found at index %d. Skipping.\n", key, index);
                return;
            }

            printf("   Collision at [%d] (Occupied by %d). Probing to next...\n", index, hashTable[index].data);
            index = (index + 1) % TABLE_SIZE; // Linear Probing
            attempts++;

            if (attempts >= TABLE_SIZE) {
                printf("   Error: Hash Table is Full!\n");
                return;
            }
        }

        // Found empty spot
        hashTable[index].data = key;
        hashTable[index].occupied = true;
        printf("   Placed %d at index [%d]\n", key, index);
        printf("--- Done ---\n");
    }

    int searchHash(int key) {
        int index = hashFunction(key);
        printf("--- Search %d (Start at %d) ---\n", key, index);

        int attempts = 0;
        while (hashTable[index].occupied) {
            if (hashTable[index].data == key) {
                printf("   Found %d at index [%d]!\n", key, index);
                return index; // Return found index
            }

            printf("   Not at [%d]. Probing next...\n", index);
            index = (index + 1) % TABLE_SIZE;
            attempts++;

            if (attempts >= TABLE_SIZE) break; // Wrapped around completely
        }

        printf("   Value %d not found in table.\n", key);
        return -1; // Not found
    }

    void clearHash() {
        initTable(); // Reset all to empty
        printf("Hash Table Cleared.\n");
    }

    // --- Visualization Helpers ---
    int getHashCapacity() { return TABLE_SIZE; }

    // Returns value at index, or -1 if empty
    // We need a way to know if it's "Real -1" or "Empty". 
    // For this simple visualizer, we return -9999 for empty.
    int getHashElement(int index) {
        if (index < 0 || index >= TABLE_SIZE) return -9999;
        if (!hashTable[index].occupied) return -9999;
        return hashTable[index].data;
    }
}