const fs = require("node:fs");
const path = require("node:path");

const MAX_SUPPLY = 500;

// Syntax checks only. This neither contacts hosting services nor verifies
// artwork, content identifiers, ownership, availability or permanence.
function validateURI(value, { directory = false } = {}) {
  if (typeof value !== "string" || !/^(https:\/\/|ipfs:\/\/)[^/?#]/.test(value) ||
      /[\s\\\u0000-\u001f\u007f]/u.test(value) || /placeholder|replace_with|your-metadata-url/i.test(value)) {
    throw new Error("Provide a published HTTPS or IPFS URI");
  }
  let uri;
  try { uri = new URL(value); } catch { throw new Error("Invalid URI syntax"); }
  const host = uri.hostname.toLowerCase();
  const authority = value.slice(value.indexOf("://") + 3).split("/")[0];
  if (!host || authority.includes("@") || uri.username || uri.password || uri.hash || uri.search || value.includes("?") || value.includes("#") ||
      /(^|\.)(localhost|example|invalid|test)$/.test(host) ||
      /(^|\.)example\.(com|net|org)$/.test(host)) {
    throw new Error("Invalid or placeholder URI");
  }
  if (uri.protocol === "ipfs:" && uri.port) {
    throw new Error("IPFS URI may not contain a port");
  }
  if (directory && (!value.endsWith("/") || uri.search)) {
    throw new Error("Metadata directory URI must end in / and have no query");
  }
  return value;
}

function validatePreparedMetadata(directory) {
  if (!fs.existsSync(directory)) throw new Error("Generate approved metadata first.");
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const json = entries.filter(entry => entry.name.toLowerCase().endsWith(".json"));
  if (!json.length || json.length > MAX_SUPPLY) throw new Error("Prepare 1–500 metadata documents.");
  const ids = new Set();
  for (const entry of json) {
    if (!entry.isFile() || !/^(0|[1-9][0-9]*)\.json$/.test(entry.name)) {
      throw new Error("Metadata files must be regular files named by exact token ID.");
    }
    const id = Number(entry.name.slice(0, -5));
    if (!Number.isInteger(id) || id >= MAX_SUPPLY || ids.has(id)) throw new Error("Invalid metadata token ID.");
    let data;
    try { data = JSON.parse(fs.readFileSync(path.join(directory, entry.name), "utf8")); }
    catch { throw new Error("Cannot read or parse metadata file " + entry.name); }
    if (data?.properties?.tokenId !== id ||
        ![data?.name, data?.description].every(value => typeof value === "string" && value.trim())) {
      throw new Error("Metadata token ID or required text does not match " + entry.name);
    }
    validateURI(data.image);
    ids.add(id);
  }
  for (let id = 0; id < ids.size; id++) {
    if (!ids.has(id)) throw new Error("Prepared metadata must cover sequential token IDs starting at 0; missing " + id + ".json.");
  }
  return ids.size;
}

module.exports = { MAX_SUPPLY, validateURI, validatePreparedMetadata };
