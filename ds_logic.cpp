#include <iostream>
#include <cstdlib>
#include <algorithm>

using namespace std;

// AVL Node Structure
struct Node {
    int data;
    int height;
    Node* left;
    Node* right;
};

// Global root of the AVL Tree
Node* root = nullptr;

// Helper functions (required for AVL logic)
int height(Node* N) {
    if (N == nullptr) return 0;
    return N->height;
}

int max(int a, int b) {
    return (a > b) ? a : b;
}

int getBalance(Node* N) {
    if (N == nullptr) return 0;
    return height(N->left) - height(N->right);
}

// Function to get the current height of the AVL tree for the State Panel
extern "C" {
    int getTreeHeight() {
        return height(root);
    }
}

// --- ROTATION SKELETONS (REQUIRED FOR PROJECT) ---
// You must implement the full logic for these
Node* rightRotate(Node* y) {
    // LL Rotation logic here
    // ...
    return y; // Placeholder
}

Node* leftRotate(Node* x) {
    // RR Rotation logic here
    // ...
    return x; // Placeholder
}
// ------------------------------------------------

// Recursive AVL Insert function
Node* insertRec(Node* node, int data) {
    // 1. Perform standard BST insertion
    if (node == nullptr) {
        Node* newNode = (Node*)malloc(sizeof(Node));
        newNode->data = data;
        newNode->height = 1; // New node is initially at height 1
        newNode->left = newNode->right = nullptr;
        return newNode;
    }

    if (data < node->data) {
        node->left = insertRec(node->left, data);
    } else if (data > node->data) {
        node->right = insertRec(node->right, data);
    } else {
        return node; // Duplicate keys not allowed
    }

    // 2. Update height of current node
    node->height = 1 + max(height(node->left), height(node->right));

    // 3. Get balance factor
    int balance = getBalance(node);

    // 4. Perform rotations if unbalanced (LL, RR, LR, RL)
    // Example: Left Left Case
    // if (balance > 1 && data < node->left->data)
    //     return rightRotate(node); 

    return node;
}

// Public function exposed to JavaScript for AVL Insertion
extern "C" {
    // This is the function the JS wrapper will call
    void insertNodeAVL(int data) {
        root = insertRec(root, data);
    }
}

// Placeholder for getting the AVL data structure's state (nodes, connections, highlights)
// For a full visualizer, this function should return a complex JSON string or an array 
// pointer back to JavaScript for drawing.
extern "C" {
    void getAVLState() {
        cout << "AVL state requested. Root data: " << (root ? root->data : -1) << endl;
        // In your real project, this is where you serialize the tree state.
    }
}

// The 'main' function is not strictly needed for Wasm, but kept for completeness.
int main() {
    return 0;
}