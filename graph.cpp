#include <iostream>
#include <vector>
#include <queue>
#include <stack>
#include <algorithm>
#include <cstdio>

using namespace std;

#define INF 999999
#define MAX_NODES 50

struct Edge {
    int dest;
    int weight;
};

vector<Edge> adj[MAX_NODES]; 
bool isActive[MAX_NODES];    
vector<int> nodeList;        

// Global flag for Graph Type
bool isDirected = true; 

void resetGlobals() {
    for(int i=0; i<MAX_NODES; i++) {
        adj[i].clear();
        isActive[i] = false;
    }
    nodeList.clear();
}

extern "C" {

    void clearGraph() {
        resetGlobals();
        printf("Graph Cleared.\n");
    }

    // Toggle Graph Type
    void setGraphType(int type) {
        // 1 = Directed, 0 = Undirected
        isDirected = (type == 1);
        resetGlobals(); 
        printf("--- Switched to %s Graph (Cleared) ---\n", isDirected ? "Directed" : "Undirected");
    }

    void addGraphNode(int id) {
        if (id < 0 || id >= MAX_NODES) return;
        if (isActive[id]) return;
        isActive[id] = true;
        nodeList.push_back(id);
    }

    void addGraphEdge(int src, int dest, int weight) {
        if (!isActive[src] || !isActive[dest]) return;
        
        // Add Forward Edge
        adj[src].push_back({dest, weight});
        
        // Add Backward Edge if Undirected
        if (!isDirected) {
            adj[dest].push_back({src, weight});
        }
        
        printf("--- Added Edge %d -> %d (Weight: %d) ---\n", src, dest, weight);
    }

    // --- Algorithms ---
    int algoResult[100]; 
    int resultCount = 0;

    void runBFS(int startNode) {
        if (!isActive[startNode]) return;
        resultCount = 0;
        bool visited[MAX_NODES] = {false};
        queue<int> q;
        visited[startNode] = true;
        q.push(startNode);
        while(!q.empty()) {
            int u = q.front(); q.pop();
            algoResult[resultCount++] = u;
            for(Edge e : adj[u]) {
                if(!visited[e.dest]) {
                    visited[e.dest] = true;
                    q.push(e.dest);
                }
            }
        }
    }

    void runDFS(int startNode) {
        if (!isActive[startNode]) return;
        resultCount = 0;
        bool visited[MAX_NODES] = {false};
        stack<int> s;
        s.push(startNode);
        while(!s.empty()) {
            int u = s.top(); s.pop();
            if(!visited[u]) {
                visited[u] = true;
                algoResult[resultCount++] = u;
                for (int i = adj[u].size() - 1; i >= 0; i--) {
                    int v = adj[u][i].dest;
                    if (!visited[v]) s.push(v);
                }
            }
        }
    }

    void runDijkstra(int start) {
        if (!isActive[start]) return;
        
        // RESET RESULT COUNTER FOR ANIMATION
        resultCount = 0;
        
        int dist[MAX_NODES];
        for(int i=0; i<MAX_NODES; i++) dist[i] = INF;
        dist[start] = 0;
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
        pq.push({0, start});
        
        while(!pq.empty()) {
            int d = pq.top().first; int u = pq.top().second; pq.pop();
            
            if (d > dist[u]) continue;

            // CRITICAL: Save visited node for JS Animation
            algoResult[resultCount++] = u;

            printf("Dijkstra Visit: %d (Dist %d)\n", u, d);
            for(Edge e : adj[u]) {
                if (dist[u] + e.weight < dist[e.dest]) {
                    dist[e.dest] = dist[u] + e.weight;
                    pq.push({dist[e.dest], e.dest});
                }
            }
        }
    }

    void runPrim(int start) {
        if (!isActive[start]) return;
        
        // RESET RESULT COUNTER FOR ANIMATION
        resultCount = 0;

        int key[MAX_NODES]; bool inMST[MAX_NODES]; int parent[MAX_NODES];
        for(int i=0; i<MAX_NODES; i++) { key[i] = INF; inMST[i] = false; parent[i] = -1; }
        key[start] = 0;
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
        pq.push({0, start});
        
        while(!pq.empty()) {
            int u = pq.top().second; pq.pop();
            
            if(inMST[u]) continue;
            inMST[u] = true;
            
            // CRITICAL: Save visited node for JS Animation
            algoResult[resultCount++] = u;

            if (parent[u] != -1) printf("MST Edge: %d-%d\n", parent[u], u);
            
            for(Edge e : adj[u]) {
                int v = e.dest; int w = e.weight;
                if (!inMST[v] && w < key[v]) {
                    key[v] = w; pq.push({key[v], v}); parent[v] = u;
                }
            }
        }
    }

    // --- Visualizers ---
    int getGraphNodeCount() { return nodeList.size(); }
    int getGraphNodeAtIndex(int i) { return nodeList[i]; }
    int getNeighborCount(int id) { return adj[id].size(); }
    int getNeighborDest(int id, int idx) { return adj[id][idx].dest; }
    int getNeighborWeight(int id, int idx) { return adj[id][idx].weight; }
    int getAlgoResultCount() { return resultCount; }
    int getAlgoResult(int i) { return algoResult[i]; }
    
    int getEdgeWeight(int u, int v) {
        for(Edge e : adj[u]) {
            if(e.dest == v) return e.weight;
        }
        return 0; 
    }
}