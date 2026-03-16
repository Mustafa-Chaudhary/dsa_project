#include <iostream>
#include <cstdlib>
#include <algorithm>
#include <cstdio>

using namespace std;

struct AVLNode {
    int data;
    int height;
    AVLNode* left;
    AVLNode* right;
};

AVLNode* avlRoot = nullptr;
bool isAutoBalance = true; // Toggle for animation steps

// --- Helpers ---
int getHeight(AVLNode* n) {
    if (n == nullptr) return 0;
    return n->height;
}

int maxVal(int a, int b) {
    return (a > b) ? a : b;
}

int getBalance(AVLNode* n) {
    if (n == nullptr) return 0;
    return getHeight(n->left) - getHeight(n->right);
}

AVLNode* createAVLNode(int data) {
    AVLNode* node = (AVLNode*)malloc(sizeof(AVLNode));
    node->data = data;
    node->left = nullptr;
    node->right = nullptr;
    node->height = 1;
    return node;
}

// --- Rotations ---
AVLNode* rightRotate(AVLNode* y) {
    printf(">> [Rotation] Right Rotation on Node %d\n", y->data);
    AVLNode* x = y->left;
    AVLNode* T2 = x->right;
    x->right = y;
    y->left = T2;
    y->height = maxVal(getHeight(y->left), getHeight(y->right)) + 1;
    x->height = maxVal(getHeight(x->left), getHeight(x->right)) + 1;
    return x;
}

AVLNode* leftRotate(AVLNode* x) {
    printf(">> [Rotation] Left Rotation on Node %d\n", x->data);
    AVLNode* y = x->right;
    AVLNode* T2 = y->left;
    y->left = x;
    x->right = T2;
    x->height = maxVal(getHeight(x->left), getHeight(x->right)) + 1;
    y->height = maxVal(getHeight(y->left), getHeight(y->right)) + 1;
    return y;
}

// --- Core Balance Logic (Refactored for reuse) ---
AVLNode* applyBalance(AVLNode* node, int data) {
    int balance = getBalance(node);

    // Left Left
    if (balance > 1 && getBalance(node->left) >= 0) return rightRotate(node);
    
    // Left Right
    if (balance > 1 && getBalance(node->left) < 0) {
        node->left = leftRotate(node->left);
        return rightRotate(node);
    }

    // Right Right
    if (balance < -1 && getBalance(node->right) <= 0) return leftRotate(node);

    // Right Left
    if (balance < -1 && getBalance(node->right) > 0) {
        node->right = rightRotate(node->right);
        return leftRotate(node);
    }
    return node;
}

// --- Recursive Insert ---
AVLNode* insertAVLRec(AVLNode* node, int data) {
    if (node == nullptr) return createAVLNode(data);

    if (data < node->data) node->left = insertAVLRec(node->left, data);
    else if (data > node->data) node->right = insertAVLRec(node->right, data);
    else return node;

    // Update Height
    node->height = 1 + maxVal(getHeight(node->left), getHeight(node->right));

    // Only balance if flag is TRUE
    if (isAutoBalance) {
        return applyBalance(node, data);
    }
    return node;
}

// --- Recursive Rebalance (For Step 2 of Animation) ---
AVLNode* rebalanceTreeRec(AVLNode* node) {
    if (node == nullptr) return nullptr;
    
    // Post-order traversal: fix children first
    node->left = rebalanceTreeRec(node->left);
    node->right = rebalanceTreeRec(node->right);
    
    // Update height and balance current node
    node->height = 1 + maxVal(getHeight(node->left), getHeight(node->right));
    return applyBalance(node, 0); // Data 0 is dummy, logic uses balance factor
}

// --- Deletion (Keep logic simple) ---
AVLNode* minValueNode(AVLNode* node) {
    AVLNode* current = node;
    while (current->left != nullptr) current = current->left;
    return current;
}

AVLNode* deleteAVLRec(AVLNode* root, int key) {
    if (root == nullptr) return root;
    if (key < root->data) root->left = deleteAVLRec(root->left, key);
    else if (key > root->data) root->right = deleteAVLRec(root->right, key);
    else {
        if ((root->left == nullptr) || (root->right == nullptr)) {
            AVLNode* temp = root->left ? root->left : root->right;
            if (temp == nullptr) { temp = root; root = nullptr; }
            else *root = *temp;
            free(temp);
        } else {
            AVLNode* temp = minValueNode(root->right);
            root->data = temp->data;
            root->right = deleteAVLRec(root->right, temp->data);
        }
    }
    if (root == nullptr) return root;
    root->height = 1 + maxVal(getHeight(root->left), getHeight(root->right));
    return applyBalance(root, key);
}

void clearAVLRec(AVLNode* node) {
    if (node == nullptr) return;
    clearAVLRec(node->left);
    clearAVLRec(node->right);
    free(node);
}

// --- API ---
extern "C" {
    void setAVLAutoBalance(int enable) {
        isAutoBalance = (enable == 1);
    }

    void triggerAVLBalance() {
        printf("--- Triggering Balance Step ---\n");
        avlRoot = rebalanceTreeRec(avlRoot);
    }

    void insertNodeAVL(int data) {
        printf("--- Insert %d ---\n", data);
        avlRoot = insertAVLRec(avlRoot, data);
    }
    
    void deleteNodeAVL(int data) {
        printf("--- Delete %d ---\n", data);
        if(!avlRoot) return;
        avlRoot = deleteAVLRec(avlRoot, data);
    }
    
    void clearAVL() { clearAVLRec(avlRoot); avlRoot = nullptr; }

    // Accessors
    int getAVLRoot() { return (int)avlRoot; }
    int getAVLData(int p) { return (p==0)?-1:((AVLNode*)p)->data; }
    int getAVLLeft(int p) { return (p==0)?0:(int)((AVLNode*)p)->left; }
    int getAVLRight(int p) { return (p==0)?0:(int)((AVLNode*)p)->right; }
    int getAVLHeight(int p) { return (p==0)?0:((AVLNode*)p)->height; }
    int getAVLBalance(int p) { 
        if (p==0) return 0;
        return getHeight(((AVLNode*)p)->left) - getHeight(((AVLNode*)p)->right);
    }
}