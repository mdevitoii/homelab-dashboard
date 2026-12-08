// Michael DeVito II
// server.js
// CIS 281 Final Project

// This file is responsible for running the server that makes API
// calls to Proxmox.

// This part of the project was assisted by Claude Opus 5.5 by Anthropic.
// All code was hand-typed.

import { createServer } from "node:http";
import { request } from "node:https";
import { readFileSync } from "node:fs";

// Read config from env and load the CA file (for HTTPS API call)
const PORT = process.env.PORT || 3000;
const { PVE_HOST, PVE_TOKEN } = process.env;
const ca = readFileSync("./cert/pve-root-ca.pem");

// Fail if config is missing
if (!PVE_HOST || !PVE_TOKEN) {
    console.error("Missing PVE_HOST or PVE_TOKEN in .env file.");
    process.exit(1);
}

// Function to make an API call to Proxmox, returns JSON data.
// Can be called with await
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

// Helper for sending JSON
function sendJSON(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
}

// Create the server
const server = createServer(async (req, res) => {
    console.log(req.method, req.url);
    
    // Route for /api/resources
    if (req.method === "GET" && req.url === "/api/resources") {
        try {
            // Get data from Proxmox and send to user
            const data = await proxmox("/cluster/resources");
            sendJSON(res, 200, data);
        } catch (err) {
            // Terminal gets real error, user only gets a simple message.
            console.error("Proxmox request failed:", err.message);
            sendJSON(res, 502, { error: "Could not reach Proxmox" });
        }
        return;
    }

    // Any route that does not get matched is not found
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
});

// Start listening
server.listen(PORT, () => {
    console.log(`Listening on http://localhost:${PORT}`);
});

// Test Proxmox API call with the CA
// proxmox("/version").then(console.log).catch(console.error);