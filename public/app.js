// Michael DeVito II
// app.js
// CIS 281 Final Project

import { getResources } from "./api.js";
import { convertBytes, convertPercent, convertTime } from "./format.js";

console.log("Frontend loaded");
let state = {};

// refresh() - fetch data, update state, call render()
async function refresh() {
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
    storage.sort();

    // Update state
    state = { guests: guests, disks: storage, source: source, timestamp: time, filters: { search: "", status: "all", type: "all" } };
    
    // Call render()
    await render();

}

function buildGuestCard(guest, card) {

    card.classList.add(guest.status);

    card.querySelector(".guest-name").textContent = guest.name;
    card.querySelector(".status-badge").textContent = guest.status == "running" ? "running" : "stopped";
    card.querySelector(".guest-meta").textContent = `${guest.type === "qemu" ? "VM" : "LXC"} | ID ${guest.id} | ${guest.node}`;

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

async function render() {

    let container = document.querySelector("#main");
    let template = document.querySelector("#guest-card-template");
    let filter = state.filters;

    // testing search
    filter.search = "true";
    console.log("trueNAS".toLowerCase().includes(filter.search.toLowerCase()));

    // Apply filters
    const filtered = state.guests.filter((guest) => {
        if (filter.search && !(guest.name.toLowerCase().includes(filter.search.toLowerCase()))) return false;
        if (filter.status != "all" && filter.status === guest.status) return false;
        if (filter.type != "type" && filter.type === guest.type) return false;
        return true;
    });
    console.log(state.guests);

    // Build a card for each VM/LXC
    // Will use uptime, name, id, type, maxdisk, maxmem, cpu, node, tags
    for (let guest of filtered) {
        let card = buildGuestCard(guest, template.content.firstElementChild.cloneNode(true));
        container.append(card);
    }

    template = document.querySelector("#storage-card-template");
    container = document.querySelector("#storage");

    // Build a card for each storage
    for (let disk of state.disks) {
        let card = buildStorageCard(disk, template.content.firstElementChild.cloneNode(true));
        container.append(card);
    }

}

refresh();