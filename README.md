# The Plan

## Must-haves
~~- Card for each VM and container showing status, CPU, RAM, and uptime~~
~~- Auto refresh every 10 seconds~~
~~- Filter and search by name, status, or type~~
~~- Show all storage pools and status/capacity~~

## Nice-to-have
~~- Flag if a VM goes down~~
~~- Graceful failure if the API doesn't return~~
~~- Write to /data/resources.json as a "last known good data" if last write was over a minute ago. This can be referenced if the Proxmox node ever experiences an interruption~~
~~- Trend arrows next to CPU/RAM~~

## Claude work
- Updated CSS to be Interstellar themed
- Implemented visuals for downtime/uptime arrows
- Suggested a formatting bug fix

## Final things to add 
- Cards for both Proxmox nodes
- Click on name for access (Caultwarden, Guacamole, pve1 + pve2, TrueNAS, pfSense, Plex, Crafty Controller)
