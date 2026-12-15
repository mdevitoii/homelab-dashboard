// Michael DeVito II
// app.js
// CIS 281 Final Project

import { getResources } from "./api.js";
import { convertBytes, convertPercent, convertTime } from "./format.js";

console.log("Frontend loaded");

// Global variables
const REFRESH_MS = 10000; // 10 seconds
let state = {};
let previous = {};
let filters = { search: "", status: "all", type: "all" };
let staleTimestamp = null;

// Refresh bar next to the page title, fills over REFRESH_MS
const refreshStatus = document.querySelector("#refresh-status");
refreshStatus.style.setProperty("--refresh-time", `${REFRESH_MS}ms`);

// Listeners for filters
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

// refresh() - fetch data, update state, call render()
async function refresh() {

    // Show the spinner. Reading offsetWidth makes the browser apply the class
    // now, so the bar still restarts if the refresh finishes instantly
    refreshStatus.classList.add("refreshing");
    refreshStatus.offsetWidth;

    try {

        staleTimestamp = null;
        const res = await getResources();
        console.log(res);

        // TODO: Implement error handling for backups
        // Parsing the data
        const data = res.data.filter((r) => r.template != 1 && r.type != "network"); // Show only VMs, LXCs, and Disks
        const guests = data.filter((r) => r.type === "lxc" || r.type === "qemu");
        const source = res.source; // Implement backup later
        const time = res.timestamp; // Convert this later

        // Getting data for disks
        let disks = data.filter((r) => r.type === "storage");
        for (let d of disks) {
            if (d.storage === "local") d.storage = "local/" + d.node;
            if (d.storage === "local-lvm") d.storage = "local-lvm/" + d.node;
        }

        // Remove duplicate disks
        const seen = new Set();
        const storage = disks.filter(disk => {
            let duplicate = seen.has(disk.storage);
            seen.add(disk.storage);
            return !duplicate;
        })

        // Sort arrays
        guests.sort();   
        storage.sort((a,b) => a.storage.localeCompare(b.storage));

        // Store previous state
        previous = state;

        // Update state
        state = { guests: guests, disks: storage, source: source, timestamp: time, filters: filters};

        // if first run, make sure previous and state are the same
        if (Object.keys(previous).length === 0) {
            previous = state;
        } 

    } catch (err) {
        console.error("Refresh failed:", err);
        state.source = "backup";
        let date = new Date(state.timestamp);
        staleTimestamp = date.toLocaleTimeString();
    } finally {
        // Call render()
        await render();

        // Hide the spinner and restart the bar along with the timer
        refreshStatus.classList.remove("refreshing");
        setTimeout(refresh, REFRESH_MS)
    }

}

function buildGuestCard(guest, card) {

    console.log(`${guest.id} is ${checkStatus(guest)}`);
    let status = checkStatus(guest);

    card.classList.add(guest.status);

    card.querySelector(".guest-name").textContent = guest.name;
    card.querySelector(".status-badge").textContent = guest.status == "running" ? "running" : "stopped";
    card.querySelector(".uptime-arrow").className = "uptime-arrow " + status;
    card.querySelector(".guest-meta").textContent = `${guest.type === "qemu" ? "VM" : "LXC"} | ID ${guest.vmid} | ${guest.node}`;

    card.querySelector(".cpu .value").textContent = `${convertPercent(guest.cpu)}%`;
    card.querySelector(".cpu .bar-fill").style.width = `${convertPercent(guest.cpu)}%`;
    
    card.querySelector(".memory .value").textContent = `${convertBytes(guest.mem)} / ${convertBytes(guest.maxmem)} GB`;
    card.querySelector(".memory .bar-fill").style.width = `${convertPercent(guest.mem / guest.maxmem)}%`;

    if (guest.type !== "qemu") {
        card.querySelector(".disk .value").textContent = `${convertBytes(guest.disk)} / ${convertBytes(guest.maxdisk)} GB`;
        card.querySelector(".disk .bar-fill").style.width = `${convertPercent(guest.disk / guest.maxdisk)}%`;
    } else {
        card.querySelector(".disk .value").textContent = `${Math.floor(convertBytes(guest.maxdisk))} GB`;
        card.querySelector(".disk .bar").hidden = true;
        card.querySelector(".disk .bar-fill").hidden = true;
    }
    
    card.querySelector(".uptime .value").textContent = `${convertTime(guest.uptime)}`;
    card.querySelector(".tags .value").textContent = `${guest.tags}`;

    return card;

}

function buildStorageCard(disk, card) {

    card.classList.add(disk.status === "available" ? "running" : "stopped");

    card.querySelector(".storage-name").textContent = disk.storage;
    card.querySelector(".status-badge").textContent = disk.status == "available" ? "available" : "unavailable";
    card.querySelector(".storage-meta").textContent = `${disk.plugintype}`;

    card.querySelector(".disk .value").textContent = `${convertBytes(disk.disk)} / ${convertBytes(disk.maxdisk)} GB`;
    card.querySelector(".disk .bar-fill").style.width = `${convertPercent(disk.disk / disk.maxdisk)}%`;
    
    card.querySelector(".content .value").textContent = `${disk.content}`;

    return card;

}

function checkStatus(guest) {

    // New guests have no previous status, so use their current one
    let previousStatus = previous.guests.find(g => g.id === guest.id)?.status ?? guest.status;

    // Anything that isn't running counts as down
    let isRunning = guest.status === "running";
    let wasRunning = previousStatus === "running";

    if (isRunning) return wasRunning ? "running" : "starting";
    return wasRunning ? "stopping" : "shutdown";

}

async function render() {

    let container = document.querySelector("#main");
    let template = document.querySelector("#guest-card-template");
    let filter = state.filters;

    // Remove all previous errors
    document.querySelectorAll(".error-message")?.forEach(el => el.remove());

    // Check if state is backup
    if (state.source === "backup") {
        let text = document.createElement("h2");
        text.classList = "error-message";
        text.textContent = `Warning: Stale Data! Last Updated: ${staleTimestamp}`;
        document.querySelector(".filters").appendChild(text);
        return;
    }

    // Apply filters
    const filtered = state.guests.filter((guest) => {
        if (filter.search && !(guest.name.toLowerCase().includes(filter.search))) return false;
        if (filter.status != "all" && (filter.status !== guest.status)) return false;
        if (filter.type != "all" && (filter.type !== guest.type)) return false;
        return true;
    });

    // Check if filtered is 0. If so, render a message and return
    if (filtered.length === 0) {
        let text = document.createElement("h2");
        text.classList = "error-message";
        text.textContent = "No matches found";
        document.querySelector("#main").replaceChildren(text);
        return;
    }

    // Build a card for each VM/LXC
    // Will use uptime, name, id, type, maxdisk, maxmem, cpu, node, tags
    const guestCards = [];
    for (let guest of filtered) {
        let card = buildGuestCard(guest, template.content.firstElementChild.cloneNode(true));
        guestCards.push(card);
    }
    container.replaceChildren(...guestCards);

    template = document.querySelector("#storage-card-template");
    container = document.querySelector("#storage");

    // Build a card for each storage
    const diskCards = [];
    for (let disk of state.disks) {
        let card = buildStorageCard(disk, template.content.firstElementChild.cloneNode(true));
        diskCards.push(card)
    }
    container.replaceChildren(...diskCards);

}

refresh();