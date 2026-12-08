# The Plan

## Must-haves
- Card for each VM and container showing status, CPU, RAM, and uptime
- Auto refresh every 15 seconds
- Filter and search by name, status, or type
- Show all storage pools and status/capacity

## Nice-to-have
- Trend arrows next to CPU/RAM
- Flag if a VM goes down
- Graceful failure if the API doesn't return

## Features I just thought of
- Have the server write to /data/resources.json as a "last known good data" if last write was over a minute ago. This can be referenced if the Proxmox node ever experiences an interruption