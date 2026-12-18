// A preflight, NOT a blockchain deployment. Keep this gate until an
// existing deployed collection, wallet control, public metadata and exact
// transaction terms have been reviewed. Never use a recovery phrase.
const path = require("node:path");
const { getAddress, ZeroAddress } = require("ethers");
const { validateURI, validatePreparedMetadata, MAX_SUPPLY } = require("./validate-metadata");
function main() {
  const owner = getAddress(process.env.COLLECTION_OWNER_ADDRESS || "");
  const royaltyReceiver = getAddress(process.env.ROYALTY_RECEIVER_ADDRESS || "");
  if (owner === ZeroAddress || royaltyReceiver === ZeroAddress) throw new Error("Wallet addresses cannot be zero");
  const baseURI = process.env.METADATA_BASE_URI || "";
  validateURI(baseURI, { directory: true });
  const preparedMetadataCount = validatePreparedMetadata(path.join(__dirname, "..", "metadata"));
  console.log(JSON.stringify({ intendedNetwork: "Polygon", chainId: 137, owner, royaltyReceiver, baseURI, maximumSupply: MAX_SUPPLY, preparedMetadataCount, royaltyBps: 800, status: "LOCAL SYNTAX PREFLIGHT ONLY: hosted files and wallet ownership unverified; no transaction signed or sent" }, null, 2));
}
if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
