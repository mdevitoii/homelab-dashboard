// Michael DeVito II
// api.js
// CIS 281 Final Project

// This file serves as an intermediary
// between the server and client.

// Connection flow:
// app.js -> api.js -> server.js -> Proxmox Cluster

export async function getResources() {
    
    const res = await fetch("/api/resources");
    const data = await res.json();
    return data;

}