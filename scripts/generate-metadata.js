const fs = require("node:fs");
const path = require("node:path");

const BRAND = "DEM CARTER’$ ROYAL BRAND";
const COLLECTION = "Built Different Legacy";
const MAX_SUPPLY = 500;

function buildMetadata(entries) {
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > MAX_SUPPLY) throw new Error("Supply 1–500 approved artwork entries");
  const ids = new Set();
  return entries.map(entry => {
    const { tokenId, name, description, image } = entry;
    if (!Number.isInteger(tokenId) || tokenId < 0 || tokenId >= MAX_SUPPLY || ids.has(tokenId)) throw new Error("Invalid or duplicate token ID");
    ids.add(tokenId);
    if (![name, description].every(v => typeof v === "string" && v.trim())) throw new Error("Name and description are required");
    if (typeof image !== "string" || !/^(ipfs:\/\/|https:\/\/).+/.test(image) || /example|placeholder|replace_with|your-metadata-url/i.test(image)) throw new Error("Provide a real published image URI");
    return {tokenId, metadata: {name, description, image, attributes:[{trait_type:"Brand",value:BRAND},{trait_type:"Collection",value:COLLECTION}], properties:{tokenId, collection:COLLECTION}}};
  });
}
function main() {
  const manifestPath = process.argv[2];
  if (!manifestPath) throw new Error("Usage: npm run metadata -- approved-artwork.json");
  const entries = JSON.parse(fs.readFileSync(manifestPath,"utf8"));
  const generated = buildMetadata(entries);
  const directory = path.resolve(__dirname,"..","metadata");
  // Fail rather than overwrite existing original records or silently leave a partial replacement.
  if (fs.existsSync(directory) && fs.readdirSync(directory).length) throw new Error("metadata/ is not empty; reconcile/save existing files before regenerating.");
  fs.mkdirSync(directory,{recursive:true});
  for (const {tokenId,metadata} of generated) fs.writeFileSync(path.join(directory,tokenId+".json"),JSON.stringify(metadata,null,2)+"\n",{flag:"wx"});
  console.log("Created "+generated.length+" metadata documents. Verify hosted image and metadata URLs before deployment; no tokens minted.");
}
module.exports = { buildMetadata };
if (require.main === module) { try { main(); } catch(error) { console.error(error.message); process.exitCode=1; } }
