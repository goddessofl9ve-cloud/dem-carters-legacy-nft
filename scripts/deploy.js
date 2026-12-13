const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();
  const royaltyReceiver = process.env.TRUST_WALLET_ADDRESS;
  const metadataBaseURI = process.env.METADATA_BASE_URI;

  if (!royaltyReceiver || !hre.ethers.isAddress(royaltyReceiver) || royaltyReceiver === hre.ethers.ZeroAddress) {
    throw new Error("Set TRUST_WALLET_ADDRESS to the verified royalty receiver address.");
  }
  if (!metadataBaseURI || !metadataBaseURI.startsWith("https://") || !metadataBaseURI.endsWith("/")) {
    throw new Error("Set METADATA_BASE_URI to an HTTPS URL ending in /, for example https://example.com/metadata/.");
  }

  console.log("DEM CARTER'S PLACE — deployment preflight");
  console.log("Network:", hre.network.name, "Chain ID:", network.chainId.toString());
  console.log("Deployer:", deployer.address);
  console.log("Royalty receiver:", royaltyReceiver);
  console.log("Metadata base URI:", metadataBaseURI);
  console.log("Supply cap: 500 | ERC-2981 royalty: 8%");
  console.log("No NFTs will be minted by this script.");

  const Factory = await hre.ethers.getContractFactory("DemCartersLegacy");
  const contract = await Factory.deploy(royaltyReceiver, metadataBaseURI);
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const tx = contract.deploymentTransaction();
  const record = {
    collection: "DEM CARTER'S PLACE - Built Different Legacy",
    symbol: "DCP",
    contractAddress: address,
    network: hre.network.name,
    chainId: network.chainId.toString(),
    deployer: deployer.address,
    royaltyReceiver,
    royaltyBasisPoints: 800,
    maxSupply: 500,
    metadataBaseURI,
    deploymentTransaction: tx ? tx.hash : null,
    warning: "Deployment record only. This script does not mint tokens."
  };

  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${hre.network.name}-deployment.json`);
  fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");

  console.log("Contract deployed:", address);
  console.log("Deployment record:", file);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
