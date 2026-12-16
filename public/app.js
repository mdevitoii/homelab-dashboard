// Michael DeVito II
// app.js
// CIS 281 Final Project

// Necessary imports
import { getResources, getBookmarks } from "./api.js";
import { convertBytes, convertPercent, convertTime, formatUsage } from "./format.js";

console.log("Dashboard loaded");

// Global variables
const REFRESH_MS = 10000; // 10 seconds
let previous = {}; // Stores the previous state
let filters = { search: "", status: "all", type: "all" }; // Stores all filters
let state = { filters }; // Stores the current state

// Refresh bar next to the page title, fills over REFRESH_MS time
const refreshStatus = document.querySelector("#refresh-status");
refreshStatus.style.setProperty("--refresh-time", `${REFRESH_MS}ms`);

// Listeners for filters
// When triggered, save the filter to the proper type and render the page
const searchInput = document.querySelector("#search-bar");
searchInput.addEventListener("input", (event) => {
    state.filters.search = event.target.value.trim().toLowerCase();
    render();
});
const statusFilter = document.querySelector("#status-filter");
statusFilter.addEventListener("input", (event) => {
    state.filters.status = event.target.value;
    render();
});
const typeFilter = document.querySelector("#type-filter");
typeFilter.addEventListener("input", (event) => {
    state.filters.type = event.target.value;
    render();
});

// refresh() - Fetch data, update state, call render()
async function refresh() {

    // Show the spinner
    // Reading offsetWidth makes the browser apply the class
    // now, so the bar still restarts if the refresh finishes instantly
    refreshStatus.classList.add("refreshing");
    refreshStatus.offsetWidth;

    try {

        // Query the API for data
        const res = await getResources();
        // console.log(res);

        // Parsing the data
        const data = res.data.filter((r) => r.template != 1 && r.type != "network"); // Show only VMs, LXCs, Nodes, and Disks
        const guests = data.filter((r) => r.type === "lxc" || r.type === "qemu"); // Show only VMs and LXCs
        const nodes = data.filter((r) => r.type === "node"); // Show only nodes
        const source = res.source; // Used for backup functionality
        const time = res.timestamp; // Convert this later in program

        // Getting data for disks and formatting names
        let disks = data.filter((r) => r.type === "storage");
        for (let d of disks) {
            if (d.storage === "local") d.storage = "local/" + d.node;
            if (d.storage === "local-lvm") d.storage = "local-lvm/" + d.node;
        }

        // Remove duplicate disks
        let seen = new Set(); // Using a set because it removes duplicates by default
        const storage = disks.filter(disk => {
            let duplicate = seen.has(disk.storage);
            seen.add(disk.storage);
            return !duplicate;
        })

        // Sort arrays
        guests.sort();
        storage.sort((a,b) => a.storage.localeCompare(b.storage));
        nodes.sort((a,b) => a.node.localeCompare(b.node)); 

        // Store previous state
        previous = state;

        // Update state
        state = { guests: guests, disks: storage, source: source, timestamp: time, filters: filters, nodes: nodes};

        // If first run, make sure previous state and current state are the same
        if (!previous.guests) {
            previous = state;
        } 

    } catch (err) {

        // If error, log to console and then set source to backup
        console.error("Refresh failed:", err);
        state.source = "backup";

    } finally {

        // Call render() regardless of error or not
        await render();

        // Hide the spinner and restart the bar along with the timer
        refreshStatus.classList.remove("refreshing");
        setTimeout(refresh, REFRESH_MS)
    }

}

// buildGuestCard(guest, card) - Returns a guest card with details filled in
function buildGuestCard(guest, card) {

    // console.log(`${guest.id} is ${checkStatus(guest)}`);
    let status = checkStatus(guest);

    // Add status
    card.classList.add(guest.status);

    // Set guest details and metadata
    card.querySelector(".guest-name").textContent = guest.name;
    card.querySelector(".status-badge").textContent = guest.status == "running" ? "running" : "stopped";
    card.querySelector(".uptime-arrow").className = "uptime-arrow " + status;
    card.querySelector(".guest-meta").textContent = `${guest.type === "qemu" ? "VM" : "LXC"} | ID ${guest.vmid} | ${guest.node}`;

    // Set CPU details
    card.querySelector(".cpu .value").textContent = `${convertPercent(guest.cpu)}%`;
    card.querySelector(".cpu .bar-fill").style.width = `${convertPercent(guest.cpu)}%`;
    card.querySelector(".cpu .arrow").classList.add(`${compareCPU(guest)}`);

    // Set RAM details
    card.querySelector(".memory .value").textContent = formatUsage(guest.mem, guest.maxmem);
    card.querySelector(".memory .bar-fill").style.width = `${convertPercent(guest.mem / guest.maxmem)}%`;
    card.querySelector(".memory .arrow").classList.add(`${compareRAM(guest)}`);

    // Set Disk details
    // Since VMs and LXCs have different methods of storage, if a
    // guest is a VM, it shows the bar. If it is a LXC, it does not.
    if (guest.type !== "qemu") {
        card.querySelector(".disk .value").textContent = formatUsage(guest.disk, guest.maxdisk);
        card.querySelector(".disk .bar-fill").style.width = `${convertPercent(guest.disk / guest.maxdisk)}%`;
    } else {
        card.querySelector(".disk .value").textContent = `${Math.floor(convertBytes(guest.maxdisk))} GB`;
        card.querySelector(".disk .bar").hidden = true;
        card.querySelector(".disk .bar-fill").hidden = true;
    }
    
    // Set uptime and tags
    card.querySelector(".uptime .value").textContent = `${convertTime(guest.uptime)}`;
    card.querySelector(".tags .value").textContent = `${guest.tags}`;

    // Return the card to be added to the list
    return card;

}

// buildStorageCard(guest, card) - Returns a storage card with details filled in
function buildStorageCard(disk, card) {

    // Set the status
    card.classList.add(disk.status === "available" ? "running" : "stopped");

    // Set the storage metadata
    card.querySelector(".storage-name").textContent = disk.storage;
    card.querySelector(".status-badge").textContent = disk.status == "available" ? "available" : "unavailable";
    card.querySelector(".storage-meta").textContent = `${disk.plugintype}`;

    // Show the disk usage
    card.querySelector(".disk .value").textContent = formatUsage(disk.disk, disk.maxdisk);
    card.querySelector(".disk .bar-fill").style.width = `${convertPercent(disk.disk / disk.maxdisk)}%`;
    
    // Show what is being stored there
    card.querySelector(".content .value").textContent = `${disk.content}`;

    // Return the card to be added to the list
    return card;

}

// buildNodeCard(node, card) - Build a card for a Proxmox node from data
function buildNodeCard(node, card) {

    // Add the node's status
    card.classList.add(node.status === "online" ? "available" : "unavailable");

    // Node metadata, status badge, and uptime arrow
    card.querySelector(".node-name").textContent = node.node;
    card.querySelector(".status-badge").textContent = node.status == "online" ? "available" : "unavailable";
    card.querySelector(".uptime-arrow").className = "uptime-arrow " + node.status;
    card.querySelector(".node-meta").textContent = `${node.id}`;

    // If a node is offline, hide below rows
    if (node.status !== "online") {
        card.querySelectorAll(".metric, .node-details").forEach(element => {
            element.hidden = true;
        });
        return card;
    }

    // Show CPU usage
    card.querySelector(".cpu .value").textContent = `${convertPercent(node.cpu)}%`;
    card.querySelector(".cpu .bar-fill").style.width = `${convertPercent(node.cpu)}%`;

    // Show RAM usage
    card.querySelector(".memory .value").textContent = formatUsage(node.mem, node.maxmem);
    card.querySelector(".memory .bar-fill").style.width = `${convertPercent(node.mem / node.maxmem)}%`;

    // Show (primary) disk usage
    card.querySelector(".disk .value").textContent = formatUsage(node.disk, node.maxdisk);
    card.querySelector(".disk .bar-fill").style.width = `${convertPercent(node.disk / node.maxdisk)}%`;

    // Show uptime
    card.querySelector(".uptime .value").textContent = `${convertTime(node.uptime)}`;

    // Return card to be added to the list
    return card;

}

// checkStatus(guest) - Checks if guest is running, starting, stopping, or shutdown
function checkStatus(guest) {

    // Status Types:
    // Shutdown: Completely Stopped
    // Stopping: Running -> Shutdown
    // Starting: Shutdown -> Running
    // Running: Completely Started

    // New guests have no previous status, so use their current one
    let previousStatus = previous.guests.find(g => g.id === guest.id)?.status ?? guest.status;

    // Anything that isn't running counts as down
    let isRunning = guest.status === "running";
    let wasRunning = previousStatus === "running";

    // If guest is running, return if it has been running or is just now starting
    if (isRunning) return wasRunning ? "running" : "starting";

    // Else, return if it has been shutdown or is just now stopping
    return wasRunning ? "stopping" : "shutdown";

}

// compareCPU(guest) - Checks a guest's CPU usage against previous state
function compareCPU(guest) {

    // Get previous CPU and calculate the difference
    let previousCPU = previous.guests.find(g => g.id === guest.id)?.cpu ?? guest.cpu;
    let diff = Math.abs(previousCPU - guest.cpu);

    // Allow for 2% margin of up/down
    if (previousCPU > guest.cpu && diff > 0.02) return "down"; // Usage down
    if (previousCPU < guest.cpu && diff > 0.02) return "up"; // Usage up
    return "neutral"; // Usage same

}

// compareRAM(guest) - Checks a guest's RAM usage against previous state
function compareRAM(guest) {

    // Get previous RAM and calculate the difference
    let previousRAM = previous.guests.find(g => g.id === guest.id)?.mem ?? guest.mem;
    previousRAM = previousRAM / guest.maxmem;
    let currentRAM = guest.mem / guest.maxmem;
    let diff = Math.abs(previousRAM - currentRAM);

    // Allow for 0.5 GB of difference
    if (previousRAM > currentRAM && diff > 0.005) return "down"; // Usage down
    if (previousRAM < currentRAM && diff > 0.005) return "up"; // Usage up
    return "neutral"; // Usage same

}

// render() - Grab data from refresh(), apply filters, and render correct cards
async function render() {

    // Define the primary container and guest template
    let container = document.querySelector("#main");
    let template = document.querySelector("#guest-card-template");

    // Get filters
    let filter = state.filters;

    // Remove all previous error messages
    document.querySelectorAll(".error-message")?.forEach(el => el.remove());

    // Check if state is in backup. If so, continue but show an error
    if (state.source === "backup") {
        let text = document.createElement("h2");
        text.classList = "error-message";
        text.textContent = state.timestamp
            ? `Warning: Stale Data! Last Updated: ${new Date(state.timestamp).toLocaleString()}`
            : "No data available.";
        document.querySelector(".filters").appendChild(text);
    }
    
    // Check if nothing to draw
    if (!state.guests) return;

    // Apply filters
    const filtered = state.guests.filter((guest) => {
        if (filter.search && !(guest.name.toLowerCase().includes(filter.search))) return false;
        if (filter.status != "all" && (filter.status !== guest.status)) return false;
        if (filter.type != "all" && (filter.type !== guest.type)) return false;
        return true; // Only put card in filtered if it passes all filters
    });

    // Check if filtered is 0. If so, render a message and return
    if (filtered.length === 0) {
        let text = document.createElement("h2");
        text.classList = "error-message";
        text.textContent = "No matches found";
        document.querySelector("#main").replaceChildren(text);
        return;
    }

    // Build a card for each VM/LXC and add to guestCards
    // Will use uptime, name, id, type, maxdisk, maxmem, cpu, node, tags
    const guestCards = [];
    for (let guest of filtered) {
        let card = buildGuestCard(guest, template.content.firstElementChild.cloneNode(true));
        guestCards.push(card);
    }

    // Replace all so that there's not old cards still there
    container.replaceChildren(...guestCards);

    // Get storage template and container
    template = document.querySelector("#storage-card-template");
    container = document.querySelector("#storage");

    // Build a card for each storage and add to diskCards
    const diskCards = [];
    for (let disk of state.disks) {
        let card = buildStorageCard(disk, template.content.firstElementChild.cloneNode(true));
        diskCards.push(card)
    }

    // Replace all so that there's not old cards still there
    container.replaceChildren(...diskCards);

    // Get node template and container
    template = document.querySelector("#node-card-template");
    container = document.querySelector("#node");

    // Build a card for each node
    const nodeCards = [];
    for (let node of state.nodes) {
        let card = buildNodeCard(node, template.content.firstElementChild.cloneNode(true));
        nodeCards.push(card);
    }

    // Replace all so that there's not old cards still there
    container.replaceChildren(...nodeCards);

}

// renderBookmarks() - Run on page load to render bookmarks one time
async function renderBookmarks() {

    // Get bookmarks list
    let list = await getBookmarks();

    // If there are no bookmarks, don't render anything
    if (list.length === 0) return;    

    // Get container and template for bookmarks
    let container = document.querySelector(".bookmark-grid");
    container.hidden = false;
    let template = document.querySelector("#bookmark-card-template");
    let cards = [];

    // For each bookmark in the list, make a new card and append to cards
    for (let b of list) {

        let card = template.content.firstElementChild.cloneNode(true);

        // Add link and text content
        card.querySelector(".bookmark-link").href = b.link;
        card.querySelector(".bookmark-name").textContent = b.name;
        
        // If there is an icon, include it and un-hide the icon
        if (b.icon) {
            const img = card.querySelector(".bookmark-icon");
            
            // Hide the image if the file doesn't load
            img.addEventListener("error", () => img.hidden = true);

            img.src = new URL(`img/icons/${b.icon}.svg`, import.meta.url);
            img.hidden = false;
            
        }

        // Add card to array
        cards.push(card);

    }

    // Add all bookmark cards
    container.replaceChildren(...cards);

}


// On page load
renderBookmarks();
refresh();