// Michael DeVito II
// api.js
// CIS 281 Final Project

// This file serves as an intermediary
// between the server and client.

// Connection flow:
// app.js -> api.js -> server.js -> Proxmox Cluster

// getResources() - Called in app.js, fetches data from server.js
export async function getResources() {
    const res = await fetch("/api/resources");
    const data = await res.json();
    return data;
}

// getBookmarks() - Called in app.js, fetches bookmarks from server.js
export async function getBookmarks() {
    try {

        const res = await fetch("/api/bookmarks");

        // If response fails, return empty bookmark list
        if (!res.ok) return [];

        const data = await res.json();
        return data;

    } catch (err) {

        // If error, return empty bookmark list
        console.error("Error loading bookmarks:", err);
        return [];

    }
}