const fs = require("node:fs");
const path = require("node:path");

const BRAND = "DEM CARTER’$ ROYAL BRAND";
const COLLECTION = "Built Different Legacy";
const { MAX_SUPPLY, validateURI } = require("./validate-metadata");

function buildMetadata(entries) {
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > MAX_SUPPLY) throw new Error("Supply 1–500 approved artwork entries");
  const ids = new Set();
  return entries.map(entry => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error("Invalid artwork entry");
    const { tokenId, name, description, image } = entry;
    if (!Number.isInteger(tokenId) || tokenId < 0 || tokenId >= MAX_SUPPLY || ids.has(tokenId)) throw new Error("Invalid or duplicate token ID");
    ids.add(tokenId);
    if (![name, description].every(v => typeof v === "string" && v.trim())) throw new Error("Name and description are required");
    validateURI(image);
    return {tokenId, metadata: {name, description, image, attributes:[{trait_type:"Brand",value:BRAND},{trait_type:"Collection",value:COLLECTION}], properties:{tokenId, collection:COLLECTION}}};
  });
}
// Prepare only the contiguous prefix that the deployment preflight accepts.
// Build and validate everything before making any visible output.
function writePreparedMetadata(entries, directory) {
  const generated = buildMetadata(entries).sort((a, b) => a.tokenId - b.tokenId);
  if (generated.some((entry, index) => entry.tokenId !== index)) {
    throw new Error("Prepared metadata must cover consecutive token IDs starting at 0.");
  }
  if (fs.existsSync(directory) && fs.readdirSync(directory).length) {
    throw new Error("metadata/ is not empty; reconcile/save existing files before regenerating.");
  }

  // Stage the entire set next to the destination before publishing locally.
  // Renaming the completed directory cannot overwrite a nonempty destination.
  const staging = fs.mkdtempSync(path.join(path.dirname(directory), ".metadata-stage-"));
  try {
    for (const { tokenId, metadata } of generated) {
      fs.writeFileSync(path.join(staging, tokenId + ".json"), JSON.stringify(metadata, null, 2) + "\n", { flag: "wx" });
    }
    fs.renameSync(staging, directory);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
  return generated.length;
}

function main() {
  const manifestPath = process.argv[2];
  if (!manifestPath) throw new Error("Usage: npm run metadata -- approved-artwork.json");
  let entries;
  try { entries = JSON.parse(fs.readFileSync(manifestPath, "utf8")); }
  catch { throw new Error("Cannot read or parse approved artwork manifest"); }
  const directory = path.resolve(__dirname, "..", "metadata");
  const count = writePreparedMetadata(entries, directory);
  console.log("Created " + count + " metadata documents. Verify hosted image and metadata URLs before deployment; no tokens minted.");
}
module.exports = { buildMetadata, writePreparedMetadata };
if (require.main === module) { try { main(); } catch(error) { console.error(error.message); process.exitCode=1; } }
