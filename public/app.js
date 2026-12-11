// Michael DeVito II
// app.js
// CIS 281 Final Project

import { getResources } from "./api.js";

console.log("Front end loaded");

async function init() {
    const data = await getResources();
    console.log(data);
}

init();