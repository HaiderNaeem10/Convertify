const fs = require("node:fs");
const path = require("node:path");

const backendValue = process.env.CONVERTIFY_API_BASE_URL;
if (!backendValue) {
    throw new Error("Set CONVERTIFY_API_BASE_URL to the HTTPS origin of the PHP backend.");
}

let backend;
try {
    backend = new URL(backendValue);
} catch {
    throw new Error("CONVERTIFY_API_BASE_URL must be a valid HTTPS origin.");
}

if (backend.protocol !== "https:"
    || !backend.hostname
    || backend.username
    || backend.password
    || backend.pathname !== "/"
    || backend.search
    || backend.hash) {
    throw new Error("CONVERTIFY_API_BASE_URL must be an HTTPS origin with no path, credentials, query, or fragment.");
}

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
fs.copyFileSync(path.join(root, "index.php"), path.join(output, "index.html"));
fs.cpSync(path.join(root, "assets"), path.join(output, "assets"), { recursive: true });
fs.writeFileSync(
    path.join(output, "assets", "js", "config.js"),
    `window.CONVERTIFY_API_BASE_URL = ${JSON.stringify(backend.origin)};\n`,
    "utf8"
);
