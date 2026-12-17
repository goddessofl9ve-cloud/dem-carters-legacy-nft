// A preflight, NOT a blockchain deployment. Keep this gate until an
// existing deployed collection, wallet control, public metadata and exact
// transaction terms have been reviewed. Never use a recovery phrase.
const fs = require("node:fs");
const path = require("node:path");
const { getAddress, ZeroAddress } = require("ethers");
function main() {
  const owner = getAddress(process.env.COLLECTION_OWNER_ADDRESS || "");
  const royaltyReceiver = getAddress(process.env.ROYALTY_RECEIVER_ADDRESS || "");
  if (owner === ZeroAddress || royaltyReceiver === ZeroAddress) throw new Error("Wallet addresses cannot be zero");
  const baseURI = process.env.METADATA_BASE_URI || "";
  if (!/^(https:\/\/|ipfs:\/\/).+\/$/.test(baseURI) || /example|placeholder|replace_with/i.test(baseURI)) {
    throw new Error("Provide a real published metadata directory URI ending in /");
  }
  if (!fs.existsSync(path.join(__dirname,"..","metadata","0.json"))) throw new Error("Generate and validate metadata first.");
  console.log(JSON.stringify({ intendedNetwork: "Polygon", chainId: 137, owner, royaltyReceiver, baseURI, maximumSupply: 500, royaltyBps: 800, status: "PREFLIGHT ONLY: no transaction signed or sent" }, null, 2));
}
if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
