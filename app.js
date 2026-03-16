// ==============================================================================
// 1. Initialization & Log Capture
// ==============================================================================
let visualHeap = []; // Array of { value: 10, x: 0, y: 0, color: 'default' }
let wasmFunctions = {};
let graphCoords = {}; // Stores positions {id: {x, y}}
let avlVisuals = {}; // Stores animation state for AVL Tree { value: {x, y, opacity...} }
let isWasmReady = false;
// Stores animation state for Hash Table: { index: 'color_string' }
let hashHighlights = {};

// Capture C++ "printf" output and show it in the Log Panel
Module.print = function(text) {
    console.log("[Wasm Log]: " + text);
    const logPanel = document.getElementById('log-message');
    if (logPanel) {
        const time = new Date().toLocaleTimeString();
        // Add new line at the top with timestamp
        logPanel.innerHTML = `[${time}] ${text}<br>` + logPanel.innerHTML.slice(0, 300);
    }
};

function initializeWasm() {
    if (isWasmReady) return;

    try {
        // --- Linked List Wrappers ---
        wasmFunctions.addNode = Module.cwrap('addNode', 'void', ['number']);
        wasmFunctions.deleteNode = Module.cwrap('deleteNode', 'void', ['number']);
        wasmFunctions.clearListWasm = Module.cwrap('clearList', 'void', []);
        wasmFunctions.getListSize = Module.cwrap('getListSize', 'number', []);
        try { wasmFunctions.getNodeAt = Module.cwrap('getNodeAt', 'number', ['number']); } catch(e){}

        // --- AVL Tree Operations ---
        wasmFunctions.insertNodeAVL = Module.cwrap('insertNodeAVL', 'void', ['number']);
        wasmFunctions.deleteNodeAVL = Module.cwrap('deleteNodeAVL', 'void', ['number']);
        wasmFunctions.clearAVL = Module.cwrap('clearAVL', 'void', []);

        // --- AVL Tree Visualization Accessors ---
        wasmFunctions.getAVLRoot = Module.cwrap('getAVLRoot', 'number', []);
        wasmFunctions.getAVLData = Module.cwrap('getAVLData', 'number', ['number']);
        wasmFunctions.getAVLLeft = Module.cwrap('getAVLLeft', 'number', ['number']);
        wasmFunctions.getAVLRight = Module.cwrap('getAVLRight', 'number', ['number']);
        wasmFunctions.getAVLHeight = Module.cwrap('getAVLHeight', 'number', ['number']);
        wasmFunctions.getAVLBalance = Module.cwrap('getAVLBalance', 'number', ['number']);
        wasmFunctions.setAVLAutoBalance = Module.cwrap('setAVLAutoBalance', 'void', ['number']);
        wasmFunctions.triggerAVLBalance = Module.cwrap('triggerAVLBalance', 'void', []);
        

        // --- Binary Heap (NEW) ---
        wasmFunctions.insertHeap = Module.cwrap('insertHeap', 'void', ['number']);
        wasmFunctions.extractRoot = Module.cwrap('extractRoot', 'void', []);
        wasmFunctions.clearHeap = Module.cwrap('clearHeap', 'void', []);
        wasmFunctions.getHeapSize = Module.cwrap('getHeapSize', 'number', []);
        wasmFunctions.getHeapElement = Module.cwrap('getHeapElement', 'number', ['number']);
        wasmFunctions.setHeapType = Module.cwrap('setHeapType', 'void', ['number']);
        wasmFunctions.insertHeapRaw = Module.cwrap('insertHeapRaw', 'void', ['number']);
        wasmFunctions.stepHeapifyUp = Module.cwrap('stepHeapifyUp', 'number', ['number']);
        wasmFunctions.extractRootRaw = Module.cwrap('extractRootRaw', 'number', []);
        wasmFunctions.stepHeapifyDown = Module.cwrap('stepHeapifyDown', 'number', ['number']);

        // --- Hash Table (NEW) ---
        wasmFunctions.insertHash = Module.cwrap('insertHash', 'void', ['number']);
        wasmFunctions.searchHash = Module.cwrap('searchHash', 'number', ['number']); // Returns index
        wasmFunctions.clearHash = Module.cwrap('clearHash', 'void', []);
        wasmFunctions.getHashCapacity = Module.cwrap('getHashCapacity', 'number', []);
        wasmFunctions.getHashElement = Module.cwrap('getHashElement', 'number', ['number']);

        // --- Graph & Algorithms (NEW) ---
        wasmFunctions.addGraphNode = Module.cwrap('addGraphNode', 'void', ['number']);
        wasmFunctions.addGraphEdge = Module.cwrap('addGraphEdge', 'void', ['number', 'number', 'number']);
        wasmFunctions.runBFS = Module.cwrap('runBFS', 'void', ['number']);
        wasmFunctions.runDFS = Module.cwrap('runDFS', 'void', ['number']);
        wasmFunctions.runDijkstra = Module.cwrap('runDijkstra', 'void', ['number']);
        wasmFunctions.runPrim = Module.cwrap('runPrim', 'void', ['number']);
        wasmFunctions.clearGraph = Module.cwrap('clearGraph', 'void', []);
        
        // Graph Visualizers
        wasmFunctions.getGraphNodeCount = Module.cwrap('getGraphNodeCount', 'number', []);
        wasmFunctions.getGraphNodeAtIndex = Module.cwrap('getGraphNodeAtIndex', 'number', ['number']);
        wasmFunctions.getNeighborCount = Module.cwrap('getNeighborCount', 'number', ['number']);
        wasmFunctions.getNeighborDest = Module.cwrap('getNeighborDest', 'number', ['number', 'number']);
        wasmFunctions.getNeighborWeight = Module.cwrap('getNeighborWeight', 'number', ['number', 'number']);
        wasmFunctions.getAlgoResultCount = Module.cwrap('getAlgoResultCount', 'number', []);
        wasmFunctions.getAlgoResult = Module.cwrap('getAlgoResult', 'number', ['number']);
        wasmFunctions.setGraphType = Module.cwrap('setGraphType', 'void', ['number']);
        wasmFunctions.getEdgeWeight = Module.cwrap('getEdgeWeight', 'number', ['number', 'number']);
        isWasmReady = true;
        Module.print("System Ready. Linked List, AVL & Heap Loaded.");
        
    } catch (err) {
        console.error("Wasm Init Failed:", err);
    }
}

// Check periodically if Wasm is loaded
const safetyCheck = setInterval(() => {
    if (isWasmReady) clearInterval(safetyCheck);
    if (typeof Module !== 'undefined' && Module.cwrap) {
        initializeWasm();
        clearInterval(safetyCheck);
    }
}, 500);

// ==============================================================================
// 2. UI Logic
// ==============================================================================

function logMessage(msg) {
    const logPanel = document.getElementById('log-message');
    if (logPanel) {
        const time = new Date().toLocaleTimeString();
        // Prepend new message at the top
        logPanel.innerHTML = `[${time}] ${msg}<br>` + logPanel.innerHTML.slice(0, 300);
    }
    console.log(msg); // Also print to console for debugging
}

document.addEventListener('DOMContentLoaded', () => {
    const s = document.getElementById('ds-selector');
    if(s) {
        s.addEventListener('change', () => {
            document.querySelectorAll('.ds-buttons').forEach(d => d.classList.add('hidden'));
            const t = document.getElementById(`${s.value}-buttons`);
            if(t) t.classList.remove('hidden');
            
            const ctx = document.getElementById('visualizer').getContext('2d');
            ctx.clearRect(0,0,900,550);

            // SHOW TABLE ONLY FOR GRAPH
            const tableArea = document.getElementById('table-area');
            if(s.value === 'graph') {
                tableArea.classList.remove('hidden');
                tableArea.style.display = 'block';
                renderAdjacencyMatrix(); // Initial Render
            } else {
                tableArea.classList.add('hidden');
                tableArea.style.display = 'none';
            }
        });
    }
});

function getInputValue() {
    if (!isWasmReady) { alert("System loading..."); return null; }
    const val = parseInt(document.getElementById('valueInput').value);
    if (isNaN(val)) { alert("Enter a number"); return null; }
    document.getElementById('valueInput').value = '';
    return val;
}

// ==============================================================================
// GLOBAL STATE FOR ANIMATION
// ==============================================================================
// We keep a mirror of the list here to handle x/y positions for animation
let visualNodes = []; 
// Structure: { id: unique, value: 10, x: 50, y: 150, opacity: 1, scale: 1 }

const NODE_SPACING = 120;
const START_X = 100;
const START_Y = 200;

// Start the Render Loop immediately
requestAnimationFrame(renderLoop);

// ==============================================================================
// LINKED LIST LOGIC (With Animations)
// ==============================================================================

function insertToList() {
    const val = getInputValue();
    if (val === null) return;

    // 1. Update C++ Backend (The "Truth")
    wasmFunctions.addNode(val);
    const size = wasmFunctions.getListSize();
    document.getElementById('list-size').textContent = size; // Update text immediately

    // 2. Create a new Visual Node in JS
    // Start it slightly off-screen or faded out
    const newNode = {
        value: val,
        x: START_X + (visualNodes.length * NODE_SPACING) + 50, // Start slightly to the right
        y: START_Y,
        opacity: 0,
        scale: 0.5
    };
    visualNodes.push(newNode);

    // 3. Animate it appearing and moving to correct spot
    anime({
        targets: newNode,
        opacity: 1,
        scale: 1,
        x: START_X + (visualNodes.length - 1) * NODE_SPACING, // Target X
        duration: 800,
        easing: 'easeOutElastic(1, .8)'
    });

    logMessage(`Inserted ${val}. Animation started.`);
}

function deleteFromList() {
    const val = getInputValue();
    if (val === null) return;

    // 1. Find the node visually first (so we can animate it out)
    const indexToRemove = visualNodes.findIndex(n => n.value === val);
    
    if (indexToRemove === -1) {
        alert("Value not found in list!");
        return;
    }

    // 2. Update C++ Backend
    wasmFunctions.deleteNode(val);
    document.getElementById('list-size').textContent = wasmFunctions.getListSize();

    // 3. Animate the node disappearing (Drop down and fade)
    const nodeToRemove = visualNodes[indexToRemove];
    
    anime({
        targets: nodeToRemove,
        y: START_Y + 100, // Drop down
        opacity: 0,
        duration: 500,
        easing: 'easeInQuad',
        complete: function() {
            // 4. Remove from JS array after animation is done
            visualNodes.splice(indexToRemove, 1);
            
            // 5. Slide remaining nodes to the left to fill the gap
            repositionNodes();
        }
    });

    logMessage(`Deleting ${val}...`);
}

function clearList() {
    if (!isWasmReady) return;
    wasmFunctions.clearListWasm();
    
    // Animate all nodes exploding outward
    anime({
        targets: visualNodes,
        scale: 0,
        opacity: 0,
        duration: 600,
        easing: 'easeInBack',
        complete: function() {
            visualNodes = [];
            document.getElementById('list-size').textContent = 0;
        }
    });
}

// Helper: Shifts all nodes to their correct index position
function repositionNodes() {
    visualNodes.forEach((node, index) => {
        anime({
            targets: node,
            x: START_X + index * NODE_SPACING,
            y: START_Y, // Reset Y in case it was moved
            duration: 600,
            easing: 'easeOutQuad' // Smooth slide
        });
    });
}

// ==============================================================================
// RENDER LOOP (Runs 60fps)
// ==============================================================================

// ==============================================================================
// 3. ANIMATED RENDER LOOP (The Engine)
// ==============================================================================

function renderLoop() {
    const canvas = document.getElementById('visualizer');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const selector = document.getElementById('ds-selector');
    
    // Default to 'linkedlist' if selector is missing
    const mode = selector ? selector.value : 'linkedlist';

    // 1. Clear the Canvas for the new frame
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 2. Draw the active Data Structure
    if (mode === 'linkedlist') {
        drawAnimatedLinkedList(ctx);
    } 
    else if (mode === 'avl') {
        drawAnimatedAVL(ctx);
    }
    else if (mode === 'heap') {
        // Draws the visualHeap state (handling red/orange highlights)
        drawBinaryHeap(); 
    }
    else if (mode === 'hash') {
        // Draws the Hash Table grid
        drawHashTable(); 
    }
    else if (mode === 'graph') {
        // Draws the nodes and edges
        drawGraph();
    }
    
    // 3. Loop
    requestAnimationFrame(renderLoop);
}

function drawAnimatedLinkedList(ctx) {
    if (visualNodes.length === 0) {
        ctx.font = "20px Arial";
        ctx.fillStyle = "#555";
        ctx.textAlign = "center";
        ctx.fillText("List is Empty", 450, 200);
        
        // Draw HEAD/TAIL pointers pointing to nothing
        drawPointer(ctx, 100, 200, "HEAD");
        return;
    }

    // 1. Draw HEAD Pointer (Always points to first node)
    // We follow the x-position of the first node for smooth movement
    if (visualNodes[0]) {
        drawPointer(ctx, visualNodes[0].x, visualNodes[0].y, "HEAD");
    }

    // 2. Draw Nodes and Arrows
    for (let i = 0; i < visualNodes.length; i++) {
        const node = visualNodes[i];
        
        // Apply Opacity/Scale from animation state
        ctx.globalAlpha = node.opacity; 
        
        // Draw Arrow to next node
        if (i < visualNodes.length - 1) {
            const nextNode = visualNodes[i+1];
            drawArrow(ctx, node.x + 25, node.y, nextNode.x - 25, nextNode.y);
        } else {
            // Last node points to NULL
            drawNullPointer(ctx, node.x + 25, node.y);
            
            // Draw TAIL Pointer
            drawPointer(ctx, node.x, node.y, "TAIL", true); 
        }

        // Draw Node Box
        const size = 50 * node.scale; // Scale box
        const offset = size / 2;
        
        ctx.beginPath();
        ctx.rect(node.x - offset, node.y - offset, size, size);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.strokeStyle = "#28a745";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw Value
        ctx.fillStyle = "#000";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 16px Arial";
        ctx.fillText(node.value, node.x, node.y);

        ctx.globalAlpha = 1.0; // Reset opacity
    }
}

// --- Drawing Helpers ---

function drawArrow(ctx, x1, y1, x2, y2) {
    const headlen = 10;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
    ctx.fillStyle = "#333";
    ctx.fill();
}

function drawNullPointer(ctx, x, y) {
    // Draw a small line then "NULL"
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 30, y);
    ctx.stroke();
    
    ctx.fillStyle = "#dc3545";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "left";
    ctx.fillText("NULL", x + 35, y);
}

function drawPointer(ctx, targetX, targetY, label, isTail = false) {
    const yOffset = isTail ? 50 : -50; // Head above, Tail below
    const x = targetX;
    const y = targetY + yOffset;

    ctx.fillStyle = isTail ? "#007bff" : "#d63384"; // Blue for Tail, Pink for Head
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y);

    // Draw arrow pointing to the node
    if (isTail) {
        drawArrow(ctx, x, y - 10, targetX, targetY + 25);
    } else {
        drawArrow(ctx, x, y + 5, targetX, targetY - 25);
    }
}

// ==============================================================================
// 5. AVL TREE (STEP-BY-STEP ANIMATION)
// ==============================================================================

async function insertToAVL() {
    const val = getInputValue(); 
    if (val === null) return;

    // Step 1: Disable Auto-Balance and Insert (It acts like a normal BST)
    wasmFunctions.setAVLAutoBalance(0); 
    wasmFunctions.insertNodeAVL(val);
    
    // Animate the "Attachment" (Node appears at bottom)
    syncAVLAnimation(); 
    await delay(1200); // Wait for user to see it attached

    // Step 2: Find Imbalance & Highlight RED
    const unbalancedNodeValue = findUnbalancedNodeValue();
    
    if (unbalancedNodeValue !== null) {
        logMessage(`Imbalance detected at Node ${unbalancedNodeValue}. Fixing...`);
        
        // Highlight visually
        if (avlVisuals[unbalancedNodeValue]) {
            avlVisuals[unbalancedNodeValue].highlight = true; // Set red flag
        }
        
        await delay(1500); // Wait for user to see the RED node
        
        // Step 3: Trigger Rotation in C++
        wasmFunctions.triggerAVLBalance();
        
        // Step 4: Animate Rotation
        syncAVLAnimation(); // Nodes slide to new positions
        
        // Remove highlight after slide finishes
        if (avlVisuals[unbalancedNodeValue]) {
            avlVisuals[unbalancedNodeValue].highlight = false; 
        }
        logMessage("Tree Balanced.");
    } else {
        logMessage("Tree is balanced. No rotation needed.");
    }

    // Reset C++ flag
    wasmFunctions.setAVLAutoBalance(1);
}

// Helper to find which node (value) has bad balance factor
function findUnbalancedNodeValue() {
    const rootPtr = wasmFunctions.getAVLRoot();
    let foundValue = null;

    // Recursively check nodes
    function check(nodePtr) {
        if (nodePtr === 0 || foundValue !== null) return;
        
        const b = wasmFunctions.getAVLBalance(nodePtr);
        if (b > 1 || b < -1) {
            foundValue = wasmFunctions.getAVLData(nodePtr); // Found one!
            return;
        }
        
        check(wasmFunctions.getAVLLeft(nodePtr));
        check(wasmFunctions.getAVLRight(nodePtr));
    }
    
    if (rootPtr !== 0) check(rootPtr);
    return foundValue;
}
// Helper: Finds the value that will replace the deleted node (Successor/Child)
function findReplacementValue(valToDelete) {
    let node = wasmFunctions.getAVLRoot();
    
    // 1. Search for the node pointer in C++
    while(node !== 0) {
        let d = wasmFunctions.getAVLData(node);
        if (d === valToDelete) break;
        if (valToDelete < d) node = wasmFunctions.getAVLLeft(node);
        else node = wasmFunctions.getAVLRight(node);
    }
    
    if (node === 0) return null; // Not found

    // 2. Determine Replacement based on BST Deletion Logic
    const left = wasmFunctions.getAVLLeft(node);
    const right = wasmFunctions.getAVLRight(node);

    // Case A: Two Children -> Replacement is Min of Right Subtree (Successor)
    if (left !== 0 && right !== 0) {
        let curr = right;
        while (wasmFunctions.getAVLLeft(curr) !== 0) {
            curr = wasmFunctions.getAVLLeft(curr);
        }
        return wasmFunctions.getAVLData(curr);
    } 
    // Case B: One Child -> Replacement is that child
    else if (left !== 0) return wasmFunctions.getAVLData(left);
    else if (right !== 0) return wasmFunctions.getAVLData(right);
    
    // Case C: Leaf -> No replacement
    return null; 
}
async function deleteFromAVL() {
    const val = getInputValue(); 
    if (val === null) return;
    
    if (wasmFunctions.getAVLRoot() === 0) return alert("Tree is Empty");
    if (!avlVisuals[val]) { alert("Node not found!"); return; }

    logMessage(`Found node ${val}. Analyzing deletion...`);

    // STEP 1: Highlight Target (RED)
    avlVisuals[val].highlight = true; 

    // STEP 2: Find and Highlight Replacement (GREEN)
    const replaceVal = findReplacementValue(val);
    if (replaceVal !== null && avlVisuals[replaceVal]) {
        avlVisuals[replaceVal].isReplacement = true; // Custom flag for Green
        logMessage(`Node ${val} will be replaced by ${replaceVal}`);
    }

    // Wait for user to see Red/Green setup
    await delay(1200);

    // STEP 3: Animate the Target fading out
    logMessage(`Removing ${val}...`);
    
    // If we have a replacement, maybe animate it moving slightly? 
    // For now, just fading out the target is cleaner.
    await anime({
        targets: avlVisuals[val],
        opacity: 0,
        scale: 0,
        duration: 600,
        easing: 'easeInBack'
    }).finished;

    // STEP 4: Execute C++ Deletion
    wasmFunctions.deleteNodeAVL(val);
    
    // Cleanup JS State
    delete avlVisuals[val]; 
    if (replaceVal !== null && avlVisuals[replaceVal]) {
        delete avlVisuals[replaceVal].isReplacement; // Remove Green flag
    }

    // STEP 5: Rebalance
    syncAVLAnimation(); 
}
function clearAVL() {
    wasmFunctions.clearAVL();
    avlVisuals = {}; // Wipe visual state
    if(document.getElementById('avl-height')) document.getElementById('avl-height').textContent = 0;
}
// --- 1. The Sync Logic: Matches C++ Structure to JS Coordinates ---
function syncAVLAnimation() {
    const rootPtr = wasmFunctions.getAVLRoot();
    
    // Step A: Calculate where every node SHOULD be right now
    const targetPositions = {}; // map { value: {x, y, h, b} }
    
    function traverse(nodePtr, x, y, offset) {
        if (nodePtr === 0) return;
        const val = wasmFunctions.getAVLData(nodePtr);
        const h = wasmFunctions.getAVLHeight(nodePtr);
        const b = wasmFunctions.getAVLBalance(nodePtr);
        
        // Store the "Ideal" position
        targetPositions[val] = { x: x, y: y, h: h, b: b };
        
        const left = wasmFunctions.getAVLLeft(nodePtr);
        const right = wasmFunctions.getAVLRight(nodePtr);
        
        if (left !== 0) traverse(left, x - offset, y + 60, offset / 2);
        if (right !== 0) traverse(right, x + offset, y + 60, offset / 2);
    }

    // Start calculation from Root (Center of canvas)
    if (rootPtr !== 0) traverse(rootPtr, 450, 50, 180);

    // Step B: Animate nodes to their new homes
    for (const [val, target] of Object.entries(targetPositions)) {
        // If this is a new node, create it at the target position (faded out)
        if (!avlVisuals[val]) {
            avlVisuals[val] = { 
                x: target.x, 
                y: target.y - 50, // Start slightly above
                value: val, 
                opacity: 0, 
                scale: 0, 
                h: target.h, 
                b: target.b 
            };
        }

        // Update stats text immediately
        avlVisuals[val].h = target.h;
        avlVisuals[val].b = target.b;

        // Use anime.js to slide the node to the new x/y
        anime({
            targets: avlVisuals[val],
            x: target.x,
            y: target.y,
            opacity: 1,
            scale: 1,
            duration: 800,
            easing: 'easeOutExpo' // Smooth slide feeling
        });
    }

    // Step C: Remove nodes that exist in JS but are gone from C++
    for (const val of Object.keys(avlVisuals)) {
        if (!targetPositions[val]) {
            delete avlVisuals[val]; 
        }
    }
    
    // Update Height UI
    if (rootPtr !== 0 && document.getElementById('avl-height')) {
        document.getElementById('avl-height').textContent = wasmFunctions.getAVLHeight(rootPtr);
    }
}

// --- 2. The Drawing Logic: Draws based on JS state, not C++ ---
function drawAnimatedAVL(ctx) {
    if (Object.keys(avlVisuals).length === 0) {
        ctx.font = "20px Arial"; ctx.fillStyle = "#555"; ctx.textAlign = "center";
        ctx.fillText("AVL Tree is Empty", 450, 50); return;
    }

    // A. Draw Lines (Keep existing logic)
    const rootPtr = wasmFunctions.getAVLRoot();
    function drawLinesRec(nodePtr) {
        if (nodePtr === 0) return;
        const val = wasmFunctions.getAVLData(nodePtr);
        const parentVis = avlVisuals[val];
        if (!parentVis) return;
        const leftPtr = wasmFunctions.getAVLLeft(nodePtr);
        const rightPtr = wasmFunctions.getAVLRight(nodePtr);
        if (leftPtr !== 0) {
            const lVal = wasmFunctions.getAVLData(leftPtr);
            const childVis = avlVisuals[lVal];
            if (childVis) {
                ctx.beginPath(); ctx.moveTo(parentVis.x, parentVis.y); ctx.lineTo(childVis.x, childVis.y);
                ctx.strokeStyle = "#555"; ctx.lineWidth = 2; ctx.stroke();
                drawLinesRec(leftPtr);
            }
        }
        if (rightPtr !== 0) {
            const rVal = wasmFunctions.getAVLData(rightPtr);
            const childVis = avlVisuals[rVal];
            if (childVis) {
                ctx.beginPath(); ctx.moveTo(parentVis.x, parentVis.y); ctx.lineTo(childVis.x, childVis.y);
                ctx.strokeStyle = "#555"; ctx.lineWidth = 2; ctx.stroke();
                drawLinesRec(rightPtr);
            }
        }
    }
    if(rootPtr !== 0) drawLinesRec(rootPtr);

    // B. Draw Nodes
    for (const val of Object.keys(avlVisuals)) {
        const n = avlVisuals[val];
        ctx.globalAlpha = n.opacity;
        
        ctx.beginPath(); 
        ctx.arc(n.x, n.y, 22, 0, 6.28);

        // --- UPDATED COLOR LOGIC ---
        if (n.highlight) {
            ctx.fillStyle = "#dc3545"; // RED (Delete Target)
            ctx.strokeStyle = "#a71d2a";
        } else if (n.isReplacement) {
            ctx.fillStyle = "#28a745"; // GREEN (Replacement Node)
            ctx.strokeStyle = "#1e7e34";
        } else {
            ctx.fillStyle = "#007bff"; // BLUE (Normal)
            ctx.strokeStyle = "#0056b3";
        }
        // ---------------------------

        ctx.fill(); ctx.lineWidth = 2; ctx.stroke();

        ctx.fillStyle = "white"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "bold 14px Arial"; ctx.fillText(n.value, n.x, n.y);

        ctx.font = "11px monospace";
        ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(n.x+20, n.y-20, 55, 16);
        ctx.fillStyle = "black"; ctx.textAlign = "left"; 
        ctx.fillText(`H:${n.h} B:${n.b}`, n.x+22, n.y-8);

        ctx.globalAlpha = 1;
    }
}

function drawAVLTree() {
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const rootPtr = wasmFunctions.getAVLRoot();
    if (rootPtr === 0) {
        ctx.font = "20px Arial";
        ctx.fillStyle = "black";
        ctx.textAlign = "center";
        ctx.fillText("AVL Tree is Empty", canvas.width/2, 50);
        return;
    }

    function drawNode(nodePtr, x, y, offset) {
        if (nodePtr === 0) return;

        const data = wasmFunctions.getAVLData(nodePtr);
        const leftPtr = wasmFunctions.getAVLLeft(nodePtr);
        const rightPtr = wasmFunctions.getAVLRight(nodePtr);
        const height = wasmFunctions.getAVLHeight(nodePtr);
        const balance = wasmFunctions.getAVLBalance(nodePtr);

        // Draw Edges
        ctx.strokeStyle = "#555"; ctx.lineWidth = 2;
        if (leftPtr !== 0) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - offset, y + 60); ctx.stroke();
            drawNode(leftPtr, x - offset, y + 60, offset / 2);
        }
        if (rightPtr !== 0) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + offset, y + 60); ctx.stroke();
            drawNode(rightPtr, x + offset, y + 60, offset / 2);
        }

        // Draw Node
        ctx.beginPath(); ctx.arc(x, y, 22, 0, 2 * Math.PI);
        ctx.fillStyle = "#007bff"; ctx.fill();
        ctx.strokeStyle = "#0056b3"; ctx.stroke();

        // Draw Data
        ctx.fillStyle = "white"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "bold 14px Arial";
        ctx.fillText(data, x, y);

        // Draw Stats (Height & Balance)
        ctx.font = "11px monospace";
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.fillRect(x + 20, y - 20, 55, 16);
        
        ctx.fillStyle = "black"; ctx.textAlign = "left";
        const statText = `H:${height} B:${balance}`;
        ctx.fillText(statText, x + 22, y - 8);
        
        if(nodePtr === rootPtr) {
            const hEl = document.getElementById('avl-height');
            if(hEl) hEl.textContent = height;
        }
    }
    drawNode(rootPtr, canvas.width / 2, 50, 180);
}

// ==============================================================================
// 5. Binary Heap Logic
// ==============================================================================

// ==============================================================================
// HEAP ANIMATION LOGIC
// ==============================================================================

function toggleHeapType() {
    const t = parseInt(document.getElementById('heapTypeSelector').value);
    wasmFunctions.setHeapType(t);
    visualHeap = []; // Clear JS state
    drawBinaryHeap();
    alert(`Switched to ${t === 1 ? "Min" : "Max"} Heap (Cleared)`);
}

// Helper to calculate X, Y for any heap index
function getHeapCoords(index) {
    const startX = 450;
    const startY = 150;
    if (index === 0) return { x: startX, y: startY };

    const level = Math.floor(Math.log2(index + 1));
    const offset = 180 / Math.pow(2, level - 1); // Reduced spacing per level
    
    // Find parent coordinates
    const parentIdx = Math.floor((index - 1) / 2);
    const parentCoords = getHeapCoords(parentIdx); // Recursion (cached in real app, but fine here)
    
    const isLeft = (index % 2 !== 0);
    
    return {
        x: parentCoords.x + (isLeft ? -offset : offset),
        y: parentCoords.y + 60
    };
}

// Sync JS visual array with C++ data instantly (for initialization/reset)
function syncHeapVisuals() {
    const size = wasmFunctions.getHeapSize();
    visualHeap = [];
    for(let i=0; i<size; i++) {
        const val = wasmFunctions.getHeapElement(i);
        const coords = getHeapCoords(i);
        visualHeap.push({ value: val, x: coords.x, y: coords.y, highlight: null });
    }
}

async function insertToHeap() {
    const val = getInputValue();
    if (val === null) return;

    // 1. Insert Raw into C++ (No Heapify yet)
    wasmFunctions.insertHeapRaw(val);
    
    // 2. Add to Visual Array at the end
    const index = visualHeap.length;
    const coords = getHeapCoords(index);
    
    // Create node (Fade In)
    const newNode = { value: val, x: coords.x, y: coords.y + 30, highlight: 'new' };
    visualHeap.push(newNode);
    
    // Animate appearance
    await anime({ targets: newNode, y: coords.y, opacity: [0, 1], duration: 500 }).finished;
    newNode.highlight = null;

    // 3. Percolation Up Animation Loop
    let currIdx = index;
    while (true) {
        // Ask C++: Do I need to swap?
        // We call the step function. It modifies C++ heap and returns the NEW index of our node.
        // If -1, we are done.
        const nextIdx = wasmFunctions.stepHeapifyUp(currIdx);
        
        if (nextIdx === -1) {
            logMessage("Heap property satisfied.");
            break; 
        }

        logMessage(`Percolating Up: Swapping ${val} with parent.`);

        // HIGHLIGHT: Red = Moving Node, Orange = Parent
        visualHeap[currIdx].highlight = 'red';
        visualHeap[nextIdx].highlight = 'orange';
        drawBinaryHeap(); // Draw highlights
        await delay(800); // Pause to show selection

        // SWAP ANIMATION
        const nodeA = visualHeap[currIdx];
        const nodeB = visualHeap[nextIdx];
        
        // Swap coordinates in animation
        await anime({
            targets: nodeA, x: nodeB.x, y: nodeB.y, duration: 800, easing: 'easeInOutQuad'
        }).finished;
        
        // Manually set nodeB (parent) to nodeA's old pos (snap, or animate if you want complex concurrent animations)
        // For simplicity, we swap the objects in the array and reset coords
        const tempVal = visualHeap[currIdx].value;
        visualHeap[currIdx].value = visualHeap[nextIdx].value;
        visualHeap[nextIdx].value = tempVal;
        
        // Reset Colors
        visualHeap[currIdx].highlight = null;
        visualHeap[nextIdx].highlight = null;
        
        // Re-sync positions perfectly
        syncHeapVisuals();
        drawBinaryHeap();

        currIdx = nextIdx; // Update current index for next iteration
    }
}

async function extractRoot() {
    if (wasmFunctions.getHeapSize() === 0) return alert("Empty");

    // 1. Highlight Root and Last (Swap targets)
    const lastIdx = visualHeap.length - 1;
    visualHeap[0].highlight = 'orange'; // Root
    visualHeap[lastIdx].highlight = 'red'; // Last node (replacer)
    drawBinaryHeap();
    logMessage("Swapping Root with Last Element...");
    await delay(1000);

    // 2. Perform Raw Extract in C++
    wasmFunctions.extractRootRaw();

    // 3. Update JS Visuals: Move last to first, remove last
    visualHeap[0].value = visualHeap[lastIdx].value; // Overwrite root val
    visualHeap.pop(); // Remove last node
    syncHeapVisuals(); // Snap to positions
    visualHeap[0].highlight = 'red'; // Highlight the node that needs to sink
    drawBinaryHeap();
    
    logMessage("Root extracted. Percolating Down...");
    await delay(800);

    // 4. Percolation Down Loop
    let currIdx = 0;
    while (true) {
        const nextIdx = wasmFunctions.stepHeapifyDown(currIdx);
        
        if (nextIdx === -1) {
            visualHeap[currIdx].highlight = null;
            drawBinaryHeap();
            logMessage("Heap property satisfied.");
            break;
        }

        logMessage(`Percolating Down: Swapping with child.`);

        // Highlight Swap Target
        visualHeap[nextIdx].highlight = 'orange';
        drawBinaryHeap();
        await delay(800);

        // Swap Values in JS Array to match C++
        const temp = visualHeap[currIdx].value;
        visualHeap[currIdx].value = visualHeap[nextIdx].value;
        visualHeap[nextIdx].value = temp;

        // Move the Red Highlight to the new position
        visualHeap[currIdx].highlight = null;
        visualHeap[nextIdx].highlight = 'red';
        
        syncHeapVisuals(); // update coords
        drawBinaryHeap();
        
        currIdx = nextIdx;
        await delay(800);
    }
    // Clear final highlight
    if(visualHeap[currIdx]) visualHeap[currIdx].highlight = null;
    drawBinaryHeap();
}

function clearHeap() {
    wasmFunctions.clearHeap();
    visualHeap = [];
    drawBinaryHeap();
}

function drawBinaryHeap() {
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (visualHeap.length === 0) {
        ctx.fillText("Heap Empty", 450, 150);
        return;
    }

    // 1. Draw Array (Top)
    let arrX = 50, arrY = 50;
    ctx.textAlign = "left"; ctx.fillStyle = "black"; ctx.fillText("Array:", 50, 30);
    visualHeap.forEach((n, i) => {
        ctx.beginPath(); ctx.rect(arrX, arrY, 40, 40);
        ctx.fillStyle = "#f0f0f0"; ctx.fill(); ctx.strokeStyle = "#333"; ctx.stroke();
        ctx.fillStyle = "black"; ctx.textAlign = "center"; ctx.fillText(n.value, arrX+20, arrY+25);
        arrX += 45;
    });

    // 2. Draw Tree Connections
    ctx.textAlign = "left"; ctx.fillStyle = "black"; ctx.fillText("Tree:", 50, 130);
    
    // Draw lines first based on index math
    visualHeap.forEach((node, i) => {
        if (i === 0) return;
        const parentIdx = Math.floor((i - 1) / 2);
        const parent = visualHeap[parentIdx];
        if (parent) {
            ctx.beginPath();
            ctx.moveTo(parent.x, parent.y);
            ctx.lineTo(node.x, node.y);
            ctx.strokeStyle = "#555";
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    });

    // 3. Draw Nodes
    visualHeap.forEach((n, i) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 20, 0, 6.28);

        // COLOR LOGIC
        if (n.highlight === 'red') {
            ctx.fillStyle = "#dc3545"; // Moving Node
            ctx.strokeStyle = "#a71d2a";
        } else if (n.highlight === 'orange') {
            ctx.fillStyle = "#fd7e14"; // Swap Target
            ctx.strokeStyle = "#e8590c";
        } else if (n.highlight === 'new') {
            ctx.fillStyle = "#20c997"; // Just Inserted
            ctx.strokeStyle = "#12a174";
        } else {
            ctx.fillStyle = "#28a745"; // Standard Green
            ctx.strokeStyle = "#1e7e34";
        }

        ctx.fill(); ctx.stroke();

        ctx.fillStyle = "white"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "bold 14px Arial"; ctx.fillText(n.value, n.x, n.y);
    });
}

// --- Hash Table Logic ---
async function insertToHash() {
    const val = getInputValue();
    if (val === null) return;

    const capacity = wasmFunctions.getHashCapacity();
    let idx = val % capacity; // Simple Hash Function
    
    logMessage(`Hashing: ${val} % ${capacity} = Index ${idx}`);

    // --- ANIMATION LOOP ---
    let attempts = 0;
    while(attempts < capacity) {
        // 1. Highlight Current Index Yellow (Checking)
        hashHighlights[idx] = 'yellow';
        await delay(600);

        const existingVal = wasmFunctions.getHashElement(idx);

        // Case A: Spot is Empty (or marked deleted, handled as empty here)
        if (existingVal === -9999) {
            hashHighlights[idx] = '#28a745'; // GREEN (Found Spot)
            logMessage(`Found empty spot at ${idx}. Inserting.`);
            await delay(600);
            break; 
        } 
        // Case B: Duplicate (Optional check)
        else if (existingVal === val) {
            alert("Duplicate value!");
            hashHighlights = {};
            return;
        }
        // Case C: Collision
        else {
            hashHighlights[idx] = '#dc3545'; // RED (Collision)
            logMessage(`Collision at ${idx}. Probing next...`);
            await delay(600);
            
            // Remove highlight from this node so we can move to next
            delete hashHighlights[idx];
            
            // Linear Probing
            idx = (idx + 1) % capacity;
            attempts++;
        }
    }

    // 2. Commit to C++ Backend
    wasmFunctions.insertHash(val);
    
    // 3. Clear Animation State
    hashHighlights = {}; 
}

async function searchHash() {
    const val = getInputValue();
    if (val === null) return;

    const capacity = wasmFunctions.getHashCapacity();
    let idx = val % capacity;

    logMessage(`Searching for ${val} (Start Hash: ${idx})`);

    let attempts = 0;
    while (attempts < capacity) {
        
        // STEP 1: Highlight Boundary RED (Traversing)
        hashHighlights[idx] = { type: 'border', color: '#dc3545' }; // Red Border
        await delay(600); // Wait for user to see

        const existingVal = wasmFunctions.getHashElement(idx);

        // Case A: Found the Value
        if (existingVal === val) {
            // STEP 2: Highlight Whole Box RED (Found)
            hashHighlights[idx] = { type: 'fill', color: '#dc3545' }; 
            logMessage(`Found ${val} at Index ${idx}!`);
            
            await delay(1500); // Keep it visible for a moment
            hashHighlights = {}; // Clear
            return;
        } 
        // Case B: Hit Empty Slot (Stop Searching)
        else if (existingVal === -9999) {
            logMessage("Hit empty slot. Value not found.");
            // Optional: flash grey to show "Empty"
            hashHighlights[idx] = { type: 'fill', color: '#ccc' };
            await delay(500);
            hashHighlights = {};
            return;
        } 
        // Case C: Occupied by something else (Collision)
        else {
            // Leave the Red Border for a split second, then move on
            // (We remove the highlight from this index to show movement)
            delete hashHighlights[idx]; 
            
            idx = (idx + 1) % capacity; // Linear Probe
            attempts++;
        }
    }
    
    logMessage("Scanned entire table. Not found.");
    hashHighlights = {};
}

function clearHash() {
    wasmFunctions.clearHash();
    hashHighlights = {}; // Clear visuals
    // No need to call drawHashTable here if renderLoop is running
}

// ==============================================================================
// GRAPH LOGIC & ANIMATIONS
// ==============================================================================

// --- Animation State ---
let currentPath = [];      // Stores the sequence of nodes to visit
let pathIndex = 0;         // Current step in the animation
let animationInterval = null;

function stopGraphAnimation() {
    if(animationInterval) clearInterval(animationInterval);
    currentPath = [];
    pathIndex = 0;
    drawGraph(); // Reset to standard view
}

function toggleGraphType() {
    if (!isWasmReady) return;
    const type = parseInt(document.getElementById('graphTypeSelector').value);
    
    wasmFunctions.setGraphType(type); 
    
    // Clear positions and UI
    stopGraphAnimation();
    graphCoords = {};
    const ctx = document.getElementById('visualizer').getContext('2d');
    ctx.clearRect(0,0,900,550);
    
    renderAdjacencyMatrix(); 
    
    alert(`Switched to ${type === 1 ? "Directed" : "Undirected"} Graph. (Graph Cleared)`);
}

function addGraphNode() {
    stopGraphAnimation(); // Stop any running animation
    const id = getInputValue();
    if (id === null) return;
    
    wasmFunctions.addGraphNode(id);
    
    // Assign random position
    if (!graphCoords[id]) {
        graphCoords[id] = {
            x: Math.floor(Math.random() * 800) + 50,
            y: Math.floor(Math.random() * 450) + 50
        };
    }
    drawGraph();
    renderAdjacencyMatrix();
}

function addGraphEdge() {
    stopGraphAnimation();
    const u = parseInt(prompt("Enter Source Node ID:"));
    const v = parseInt(prompt("Enter Destination Node ID:"));
    const w = parseInt(prompt("Enter Weight:", "1"));
    
    if (isNaN(u) || isNaN(v) || isNaN(w)) return alert("Invalid Inputs");
    
    wasmFunctions.addGraphEdge(u, v, w);
    drawGraph();
    renderAdjacencyMatrix();
}

// --- Algorithms (Updated for Path Display & Animation) ---

function runBFS() {
    const start = getInputValue(); 
    if(start===null) return;
    
    stopGraphAnimation();
    wasmFunctions.runBFS(start);
    
    // 1. Get Result from C++
    const count = wasmFunctions.getAlgoResultCount();
    if (count === 0) return alert("BFS Failed / No Path");
    
    // 2. Build Path String
    currentPath = [];
    let pathString = "BFS Order: ";
    for(let i=0; i<count; i++) {
        const nodeID = wasmFunctions.getAlgoResult(i);
        currentPath.push(nodeID);
        pathString += nodeID + (i < count-1 ? " → " : "");
    }
    
    // 3. Update Text UI
    const out = document.getElementById('path-output');
    if(out) {
        out.innerHTML = pathString;
        out.style.borderLeftColor = "#17a2b8"; // Info Blue
    }
    
    // 4. Start Animation
    animateTraversal();
}

function runDFS() { 
    const start = getInputValue(); 
    if(start===null) return;
    
    stopGraphAnimation();
    wasmFunctions.runDFS(start);
    
    const count = wasmFunctions.getAlgoResultCount();
    currentPath = [];
    let pathString = "DFS Order: ";
    for(let i=0; i<count; i++) {
        const nodeID = wasmFunctions.getAlgoResult(i);
        currentPath.push(nodeID);
        pathString += nodeID + (i < count-1 ? " → " : "");
    }
    
    const out = document.getElementById('path-output');
    if(out) {
        out.innerHTML = pathString;
        out.style.borderLeftColor = "#6f42c1"; // Purple
    }
    
    animateTraversal();
}

function runDijkstra() {
    const start = getInputValue(); 
    if(start===null) return;
    
    stopGraphAnimation();
    wasmFunctions.runDijkstra(start);
    
    const count = wasmFunctions.getAlgoResultCount();
    currentPath = [];
    let pathString = "Dijkstra Process Order: ";
    for(let i=0; i<count; i++) {
        const nodeID = wasmFunctions.getAlgoResult(i);
        currentPath.push(nodeID);
        pathString += nodeID + (i < count-1 ? " → " : "");
    }
    
    const out = document.getElementById('path-output');
    if(out) {
        out.innerHTML = pathString;
        out.style.borderLeftColor = "#fd7e14"; // Orange
    }
    
    animateTraversal();
}

function runPrim() {
    const start = getInputValue(); 
    if(start===null) return;
    
    stopGraphAnimation();
    wasmFunctions.runPrim(start);
    
    const count = wasmFunctions.getAlgoResultCount();
    currentPath = [];
    let pathString = "Prim's MST Order: ";
    for(let i=0; i<count; i++) {
        const nodeID = wasmFunctions.getAlgoResult(i);
        currentPath.push(nodeID);
        pathString += nodeID + (i < count-1 ? " - " : "");
    }
    
    const out = document.getElementById('path-output');
    if(out) {
        out.innerHTML = pathString;
        out.style.borderLeftColor = "#28a745"; // Green
    }
    
    animateTraversal();
}

// --- Animation Loop ---
function animateTraversal() {
    pathIndex = 0;
    // Draw first frame immediately
    drawGraphAnimated(pathIndex); 
    
    animationInterval = setInterval(() => {
        pathIndex++;
        if (pathIndex >= currentPath.length) {
            clearInterval(animationInterval);
            return;
        }
        drawGraphAnimated(pathIndex);
    }, 1000); // 1 Second per step
}

// --- Helper: Standard Draw (Static) ---
function drawGraph(highlightNodeID = -1) {
    // If we are animating, don't let the static draw override it
    if (currentPath.length > 0 && animationInterval) return;
    
    // Reuse the animated draw logic but show "everything unvisited"
    // by passing -1 as index, effectively drawing the base graph
    drawGraphAnimated(-1); 
}

// --- MAIN DRAWING FUNCTION (Handles Colors & Arrows) ---
function drawGraphAnimated(currentIndex) {
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const nodeCount = wasmFunctions.getGraphNodeCount();
    if(nodeCount === 0) { ctx.fillText("Graph Empty", 400, 200); return; }

    const selector = document.getElementById('graphTypeSelector');
    const isDirected = selector ? (selector.value === "1") : true;

    // Create a Set of "Visited" nodes up to the current step
    const visitedSet = new Set();
    if (currentIndex >= 0) {
        for(let k=0; k<=currentIndex; k++) visitedSet.add(currentPath[k]);
    }
    
    // Identify the "Head" of the animation (active node)
    const latestNode = (currentIndex >= 0 && currentIndex < currentPath.length) ? currentPath[currentIndex] : -1;

    // 1. Draw Edges
    for (let i = 0; i < nodeCount; i++) {
        const uID = wasmFunctions.getGraphNodeAtIndex(i);
        const uC = graphCoords[uID];
        if (!uC) continue;

        const neighborCount = wasmFunctions.getNeighborCount(uID);
        for(let j=0; j<neighborCount; j++) {
            const vID = wasmFunctions.getNeighborDest(uID, j);
            const w = wasmFunctions.getNeighborWeight(uID, j);
            const vC = graphCoords[vID];
            
            if(vC) {
                // Determine Edge Color
                // Gold if both nodes involved are part of the visited path so far
                const isVisitedEdge = visitedSet.has(uID) && visitedSet.has(vID);
                
                ctx.beginPath();
                ctx.moveTo(uC.x, uC.y);
                ctx.lineTo(vC.x, vC.y);
                
                if(isVisitedEdge) {
                    ctx.strokeStyle = "#f1c40f"; // Gold Path
                    ctx.lineWidth = 4;
                } else {
                    ctx.strokeStyle = "#ccc"; // Standard Grey
                    ctx.lineWidth = 2;
                }
                ctx.stroke();
                
                // Draw Arrow if Directed
                const midX = (uC.x + vC.x) / 2;
                const midY = (uC.y + vC.y) / 2;

                if (isDirected) {
                    const angle = Math.atan2(vC.y - uC.y, vC.x - uC.x);
                    ctx.beginPath();
                    ctx.moveTo(midX, midY);
                    ctx.lineTo(midX - 10 * Math.cos(angle - 0.5), midY - 10 * Math.sin(angle - 0.5));
                    ctx.lineTo(midX - 10 * Math.cos(angle + 0.5), midY - 10 * Math.sin(angle + 0.5));
                    ctx.fillStyle = isVisitedEdge ? "#f1c40f" : "#999";
                    ctx.fill();
                }

                // Draw Weight
                ctx.fillStyle = "red";
                ctx.font = "bold 12px Arial";
                // Shift text slightly up to avoid overlapping line
                ctx.fillText(w, midX, midY - 10);
            }
        }
    }

    // 2. Draw Nodes
    for (let i = 0; i < nodeCount; i++) {
        const id = wasmFunctions.getGraphNodeAtIndex(i);
        const c = graphCoords[id];
        if (!c) continue;

        ctx.beginPath();
        ctx.arc(c.x, c.y, 25, 0, Math.PI * 2);
        
        // Node Color Logic
        if (id === latestNode) {
            ctx.fillStyle = "#ff5722"; // Orange (Currently Processing)
            ctx.strokeStyle = "#bf360c";
            ctx.lineWidth = 3;
        } 
        else if (visitedSet.has(id)) {
            ctx.fillStyle = "#4caf50"; // Green (Visited)
            ctx.strokeStyle = "#2e7d32";
            ctx.lineWidth = 2;
        } 
        else {
            ctx.fillStyle = "#f5f5f5"; // Grey (Unvisited)
            ctx.strokeStyle = "#999";
            ctx.lineWidth = 2;
        }
        
        ctx.fill();
        ctx.stroke();

        // Text Color
        ctx.fillStyle = (id === latestNode || visitedSet.has(id)) ? "white" : "black";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 14px Arial";
        ctx.fillText(id, c.x, c.y);
    }
}

// --- Table Renderer ---
function renderAdjacencyMatrix() {
    const container = document.getElementById('matrix-output');
    if (!container) return;

    const count = wasmFunctions.getGraphNodeCount();
    if (count === 0) {
        container.innerHTML = "Graph is empty.";
        return;
    }

    let html = '<table class="adj-table"><thead><tr><th></th>';
    const nodeIDs = [];
    for(let i=0; i<count; i++) {
        const id = wasmFunctions.getGraphNodeAtIndex(i);
        nodeIDs.push(id);
        html += `<th>${id}</th>`;
    }
    html += '</tr></thead><tbody>';

    for(let i=0; i<count; i++) {
        const u = nodeIDs[i];
        html += `<tr><th>${u}</th>`;
        for(let j=0; j<count; j++) {
            const v = nodeIDs[j];
            const weight = wasmFunctions.getEdgeWeight(u, v);
            if(weight > 0) {
                html += `<td class="has-edge">${weight}</td>`;
            } else {
                html += `<td>0</td>`;
            }
        }
        html += '</tr>';
    }
    html += '</tbody></table>';
    container.innerHTML = html;
}

// ==============================================================================
// 6. Linked List Drawing Helper
// ==============================================================================

function drawLinkedList(arr) {
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    let x = 50, y = 150;
    if (arr.length === 0) { 
        ctx.font = "20px Arial";
        ctx.fillStyle = "black";
        ctx.textAlign = "center";
        ctx.fillText("List is Empty", 400, 150); 
        return; 
    }

    arr.forEach((val, i) => {
        // Draw Box
        ctx.beginPath(); 
        ctx.rect(x, y-25, 50, 50); 
        ctx.strokeStyle='green'; 
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw Text
        ctx.fillStyle='black'; 
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "16px Arial";
        ctx.fillText(val, x+25, y);
        
        // Draw Arrow
        if (i < arr.length - 1) {
            ctx.beginPath(); 
            ctx.moveTo(x+50, y); 
            ctx.lineTo(x+100, y); 
            ctx.strokeStyle = "black";
            ctx.stroke();
            
            // Arrowhead
            ctx.beginPath(); 
            ctx.lineTo(x+100, y); 
            ctx.lineTo(x+90, y-5); 
            ctx.lineTo(x+90, y+5); 
            ctx.fill();
        }
        x+=100;
    });
}
// --- Hash Table Drawing ---
function drawHashTable() {
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    // Note: renderLoop clears the canvas, so we just draw on top
    
    const capacity = wasmFunctions.getHashCapacity();
    const startX = 50;
    const startY = 100;
    const boxSize = 50;
    const spacing = 10;
    
    let occupiedCount = 0;

    ctx.font = "16px Arial"; ctx.fillStyle = "black"; ctx.textAlign = "left";
    ctx.fillText(`Hash Table (Size: ${capacity}, Linear Probing)`, 50, 50);

    for (let i = 0; i < capacity; i++) {
        const val = wasmFunctions.getHashElement(i);
        
        const row = Math.floor(i / 10);
        const col = i % 10;
        const x = startX + col * (boxSize + spacing);
        const y = startY + row * (boxSize + 40);

        // 1. Determine Base Fill Color
        let fillColor = "#f8f9fa"; // Default Empty (Grey)
        if (val !== -9999) {
            fillColor = "#d1e7dd"; // Occupied (Light Green)
            occupiedCount++;
        }

        // 2. Check Animation State
        let strokeColor = "#ccc";
        let lineWidth = 1;
        
        // Check if there is a special highlight instruction for this index
        if (hashHighlights[i]) {
            const h = hashHighlights[i];
            
            if (h.type === 'border') {
                // SEARCHING: Keep base fill, but Thick Red Border
                strokeColor = h.color; // Red
                lineWidth = 4;         // Thick
            } 
            else if (h.type === 'fill') {
                // FOUND: Override fill completely
                fillColor = h.color;   // Red
                strokeColor = "#333";
                lineWidth = 2;
            }
        } else if (val !== -9999) {
             strokeColor = "#0f5132"; // Normal Occupied Border
        }

        // 3. Draw the Box
        ctx.beginPath();
        ctx.rect(x, y, boxSize, boxSize);
        ctx.fillStyle = fillColor;
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        // 4. Draw Index
        ctx.fillStyle = "#666"; ctx.font = "12px Arial"; ctx.textAlign = "center";
        ctx.fillText(i, x + boxSize/2, y + boxSize + 15);

        // 5. Draw Value
        if (val !== -9999) {
            ctx.fillStyle = "black"; ctx.font = "bold 14px Arial";
            ctx.fillText(val, x + boxSize/2, y + boxSize/2 + 5);
        }
    }
    
    const lf = ((occupiedCount / capacity) * 100).toFixed(1);
    if(document.getElementById('load-factor')) document.getElementById('load-factor').textContent = `${lf}%`;
}

// --- Graph Drawing ---
function drawGraph(highlightNodeID = -1) {
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const nodeCount = wasmFunctions.getGraphNodeCount();
    if(nodeCount === 0) { ctx.fillText("Graph Empty", 400, 200); return; }

    // 1. Check if Directed or Undirected
    const selector = document.getElementById('graphTypeSelector');
    const isDirected = selector ? (selector.value === "1") : true;

    // 2. Draw All Edges first
    for (let i = 0; i < nodeCount; i++) {
        const uID = wasmFunctions.getGraphNodeAtIndex(i);
        const uC = graphCoords[uID];
        if (!uC) continue;

        const neighborCount = wasmFunctions.getNeighborCount(uID);
        for(let j=0; j<neighborCount; j++) {
            const vID = wasmFunctions.getNeighborDest(uID, j);
            const w = wasmFunctions.getNeighborWeight(uID, j);
            const vC = graphCoords[vID];
            
            if(vC) {
                // Draw Line
                ctx.beginPath();
                ctx.moveTo(uC.x, uC.y);
                ctx.lineTo(vC.x, vC.y);
                ctx.strokeStyle = "#555";
                ctx.lineWidth = 2;
                ctx.stroke();
                
                // Midpoint calculations
                const midX = (uC.x + vC.x) / 2;
                const midY = (uC.y + vC.y) / 2;

                // --- ARROW LOGIC ---
                if (isDirected) {
                    // Calculate angle for the arrow
                    const angle = Math.atan2(vC.y - uC.y, vC.x - uC.x);
                    
                    // Draw Triangle Arrowhead at midpoint
                    ctx.beginPath();
                    ctx.moveTo(midX, midY);
                    ctx.lineTo(midX - 10 * Math.cos(angle - Math.PI / 6), midY - 10 * Math.sin(angle - Math.PI / 6));
                    ctx.lineTo(midX - 10 * Math.cos(angle + Math.PI / 6), midY - 10 * Math.sin(angle + Math.PI / 6));
                    ctx.fillStyle = "black";
                    ctx.fill();
                }

                // Draw Weight (Always show)
                ctx.fillStyle = "red";
                ctx.font = "bold 12px Arial";
                // Offset weight slightly up so it doesn't overlap the line/arrow too much
                ctx.fillText(w, midX, midY - 10);
            }
        }
    }

    // 3. Draw Nodes (Circles)
    for (let i = 0; i < nodeCount; i++) {
        const id = wasmFunctions.getGraphNodeAtIndex(i);
        const c = graphCoords[id];
        if (!c) continue;

        ctx.beginPath();
        ctx.arc(c.x, c.y, 25, 0, Math.PI * 2);
        
        if (id === highlightNodeID) {
            ctx.fillStyle = "yellow"; // Highlight active node
            ctx.strokeStyle = "orange";
        } else {
            ctx.fillStyle = "#e0e0e0"; // Normal node
            ctx.strokeStyle = "#333";
        }
        
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "black";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle"; // Centers text vertically
        ctx.font = "bold 14px Arial";
        ctx.fillText(id, c.x, c.y);
    }
}
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

