// Michael DeVito II
// format.js
// CIS 281 Final Project

// Small helper functions designed for converting and
// formatting numbers.

// convertBytes(bytes) - Convert from bytes to GB
export function convertBytes(bytes) {
    return Math.round(bytes / 10000000) / 100;
}

// formatUsage(used, max) - Format RAM/Disk usage as N/N GB (ex: 10.18/12.00 GB)
export function formatUsage(used, max) {
    return `${convertBytes(Math.min(used, max))} / ${convertBytes(max)} GB`;
}

// convertTime(seconds) - Convert uptime from seconds to minutes, hours, and days
export function convertTime(seconds) {
    let minutes = Math.floor(seconds / 60);
    let hours = Math.floor(minutes / 60);
    let days = Math.floor(hours / 24);

    hours = (hours % 24);
    minutes = (minutes % 60);
    seconds = (seconds % 60);

    // Return separate as an object, but also have a custom toString() method
    let obj = { days, hours, minutes, seconds,
        toString() { return `${days}d ${hours}h ${minutes}m ${seconds}s` }
     };
    return obj;
}

// convertPercent(fraction) - Convert CPU usage from 0-1 range to 0-100% range
export function convertPercent(fraction) {
    // number is from 0-1, calculate percentage
    return Math.floor(fraction * 100);
}