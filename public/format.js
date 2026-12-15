// Michael DeVito II
// format.js
// CIS 281 Final Project

// Small helper functions designed for converting and
// formatting numbers.

export function convertBytes(bytes) {
    return Math.round(bytes / 10000000) / 100;
}

export function formatUsage(used, max) {
    return `${convertBytes(Math.min(used, max))} / ${convertBytes(max)} GB`;
}

export function convertTime(seconds) {
    let minutes = Math.floor(seconds / 60);
    let hours = Math.floor(minutes / 60);
    let days = Math.floor(hours / 24);

    hours = (hours % 24);
    minutes = (minutes % 60);
    seconds = (seconds % 60);

    let obj = { days, hours, minutes, seconds,
        toString() { return `${days}d ${hours}h ${minutes}m ${seconds}s` }
     };
    return obj;
}

export function convertPercent(fraction) {
    // number is from 0-1, calculate percentage
    return Math.floor(fraction * 100);

}