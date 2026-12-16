# Devitolab Dashboard

CIS-281 Final Project, created by Michael DeVito II.

This project is a simple dashboard for my homelab built entirely using JavaScript, HTML, and CSS.

## How it works

`server.js` connects to the Proxmox API at PVE node 1 and queries for data on all VMs, LXCs, storage, and nodes. It then returns all of this data in an array of objects, with each object representing a different VM, LXC, storage, or node.

This data is then passed to `api.js`, which acts as the intermediary between the client and server. The API allows the client to run functions that fetch Proxmox data and personal bookmarks from the server, keeping a secure separation between client and server.

The frontend is stored in `index.html`, with JavaScript code in `app.js` that runs on page load. This file runs through a continuous cycle of grabbing data using the API, then filtering the data by user input, and rendering the filtered data as cards for VMs/LXCs, storage, and nodes on the frontend.

`format.js` has helper functions that are used within `app.js` to format data as it is passed into the frontend. Examples include formatting bytes to gigabytes or converting uptime in seconds to minutes, hours, and days.

## Features

- Card for each VM and LXC showing status, CPU, RAM, Disk, tags, and uptime.
- Card for each attached storage showing status, type, disk, and content.
- Card for each Proxmox node showing status, CPU, RAM, disk, and uptime.
- Auto refreshes every 10 seconds, with a refresh indicator in the top right.
- Ability to search and filter VM/LXC cards by status and type.
- Status indicators that change depending on VM/LXC status:
    - Stopped, Stopping, Starting, and Running.
- Graceful failure that references a backup copy of "known good" data within 2 minutes, in the event that Proxmox is unreachable.
    - This is necessary due to previous DNS and latency issues, especially when utilizing a VPN connection to my home network.
- Custom bookmarks for quick access to services and web interfaces.

## Requirements

- `.env` file with Proxmox API token, host, and port.
- `/cert` directory with Proxmox Root CA cert for HTTPS API calls.
- Optional: `/data` for "known good" data backup and bookmarks.

## References

Below are some sources that were beneficial and helped with different aspects of this project:

- HTML Templates explained: https://www.w3schools.com/tags/tag_template.asp
- Proxmox VE API docs: https://pve.proxmox.com/wiki/Proxmox_VE_API
- JS HTML DOM navigation: https://www.w3schools.com/js/js_htmldom_navigation.asp


## AI Usage

I used Claude Code (Opus 5.5) by Anthropic for help with this project. Below is a list of everything completed by Claude.

- CSS
    - Interstellar theme.
    - Card visuals for bookmarks, guests, storage, and nodes.
    - Arrow styling for CPU/RAM usage.
    - Visuals for bookmark links.
- Implemented visuals for downtime/uptime arrows.
- Suggested a formatting bug fix in `format.js`. 
- Planned out the server-side architecture of the project (`server.js`).