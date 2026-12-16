// Michael DeVito II
// server.js
// CIS 281 Final Project

// This file is responsible for running the server that makes API calls to Proxmox.

// This part of the project was conceptually planned out by Claude Opus 5.5 by Anthropic.
// All code was hand-typed and created by me.

import { createServer } from "node:http";
import { request } from "node:https";
import { readFileSync, mkdirSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

// Read config from env and load the CA file (for HTTPS API call)
const PORT = process.env.PORT || 3000;
const { PVE_HOST, PVE_TOKEN } = process.env;
const ca = readFileSync("./cert/pve-root-ca.pem");

// Initialize Mime types and public directory
const PUBLIC_DIR = fileURLToPath(new URL("./public/", import.meta.url));
const MIME_TYPES = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
};

// Backup config
const BACKUP_FILE = new URL("./data/resources.json", import.meta.url); 
mkdirSync(new URL("./data/", import.meta.url), { recursive: true }); // Make dir if not present
let lastBackup = 0;

// For debugging (and if VPN to homelab doesn't work on presentation day)
const FORCE_BACKUP = process.env.DATA_MODE === "backup";

// Bookmarks config
const BOOKMARK_FILE = new URL("./data/links.json", import.meta.url);

// Fail if config is missing
if (!PVE_HOST || !PVE_TOKEN) {
    console.error("Missing PVE_HOST or PVE_TOKEN in .env file.");
    process.exit(1);
}

// proxmox(path) - Function to make an API call to Proxmox, returns JSON data
function proxmox(path) {

    // Promise so that we can await
    return new Promise((resolve, reject) => {
        
        // req = request, res = response
        const req = request({
            host: PVE_HOST,
            port: 8006,
            path: `/api2/json${path}`,
            headers: { Authorization: `PVEAPIToken=${PVE_TOKEN}` },
            ca,
        }, res => {
            let body = "";
            res.on("data", chunk => body += chunk);
            res.on("end", () => {
                if (res.statusCode !== 200) {
                    // Error if Proxmox answers "no" to the API call
                    reject(new Error(`Proxmox returned ${res.statusCode}`));
                    return;
                }
                // Unwraps the JSON from "data"
                resolve(JSON.parse(body).data);
            });
        });
        
        // Error if Proxmox is offline or not responding
        req.on("error", reject);

        // Send error if Proxmox takes longer than 5 seconds
        req.setTimeout(5000, () => req.destroy(new Error("Proxmox request timed out.")));
        req.end();

    })

}

// sendJSON(res, status, data) - Helper for sending JSON
function sendJSON(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
}

// serveStatic(req, res) - Function to serve a static web page
async function serveStatic(req, res) {
    try {
        // Local filepaths
        const urlPath = new URL(req.url, "http://localhost").pathname;
        const relative = urlPath === "/" ? "index.html" : decodeURIComponent(urlPath);
        const filePath = join(PUBLIC_DIR, relative);

        // Prevent directory traversal by checking that the filepath
        // starts with the PUBLIC_DIR path
        if (!filePath.startsWith(PUBLIC_DIR)) {
            res.writeHead(403, { "Content-Type": "text/plain" });
            res.end("Forbidden");
            return;
        }

        // Serve the content
        const content = await readFile(filePath);
        const type = MIME_TYPES[extname(filePath)] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": type });
        res.end(content);

    } catch {
        // If file is not found
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
    }
}

// saveBackup - Function for saving backup to file
async function saveBackup(content) {
  try {
    await writeFile(BACKUP_FILE, content, 'utf8');
    console.log('Backup saved successfully.');
  } catch (err) {
    console.error('Error writing to backup file:', err);
  }
}

// getResources() - Function to decide if data comes from Proxmox or backup
async function getResources() {

    if (!FORCE_BACKUP) {
        try {
            const data = await proxmox("/cluster/resources");
    
            // Write data to backup file if successful, and only
            // every other minute
            const timestamp = Date.now();
            if (timestamp - lastBackup >= 2 * 60 * 1000) {
                lastBackup = timestamp;
                saveBackup(JSON.stringify({ timestamp, data }));
            }

            // Return the data
            return { source: "live", timestamp, data};
        } catch (err) {
            console.error("Proxmox failed, using backup:", err.message);
        }
    }

    // Use the backup if above did not return
    const text = await readFile(BACKUP_FILE, "utf8");
    return { source: "backup", ...JSON.parse(text) };

}

// Create the server
const server = createServer(async (req, res) => {

    // Logging request method, URL, and client IP
    console.log(req.method, req.url, req.socket.remoteAddress);
    
    // Route for /api/resources
    if (req.method === "GET" && req.url === "/api/resources") {
        try {
            // Get data from Proxmox and send to user
            const result = await getResources();
            sendJSON(res, 200, result);
        } catch (err) {
            // Terminal gets real error, user only gets a simple message.
            console.error("No data available:", err.message);
            sendJSON(res, 502, { error: "No data available" });
        }
        return;
    }

    // Route for /api/bookmarks
    if (req.method === "GET" && req.url === "/api/bookmarks") {
        try {
            // Read bookmarks file, send to user
            const result = await readFile(BOOKMARK_FILE, "utf8");
            sendJSON(res, 200, JSON.parse(result));
        } catch (err) {
            // Terminal gets real error, user only gets a simple message.
            console.error("No bookmarks available:", err.message);
            sendJSON(res, 200, []); 
        }
        return;
    }

    // Anything not an API route gets sent to serveStatic
    await serveStatic(req, res);
});

// Start listening
server.listen(PORT, () => {
    console.log(`Listening on http://localhost:${PORT}`);
});

// Test Proxmox API call with the CA
// proxmox("/version").then(console.log).catch(console.error);