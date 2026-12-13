const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

const AMOY_CHAIN_ID = 80002n;
const POLYGON_CHAIN_ID = 137n;
const MAINNET_CONFIRMATION = "I_HAVE_VERIFIED_POLYGON_MAINNET_DEPLOYMENT_DETAILS";

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();
  const chainId = network.chainId;
  const royaltyReceiver = process.env.TRUST_WALLET_ADDRESS;
  const metadataBaseURI = process.env.METADATA_BASE_URI;

  if (process.env.SUPPLY_MODEL_APPROVED !== "true") {
    throw new Error("Deployment is locked until the owner confirms the total supply and per-concept edition allocation.");
  }
  if (!royaltyReceiver || !hre.ethers.isAddress(royaltyReceiver) || royaltyReceiver === hre.ethers.ZeroAddress) {
    throw new Error("Set TRUST_WALLET_ADDRESS to the independently verified royalty receiver address.");
  }
  let metadataURL;
  try {
    metadataURL = new URL(metadataBaseURI);
  } catch {
    throw new Error("Set METADATA_BASE_URI to a valid HTTPS URL for the final hosted metadata directory.");
  }
  if (
    metadataURL.protocol !== "https:" ||
    !metadataURL.hostname ||
    metadataURL.username ||
    metadataURL.password ||
    metadataURL.search ||
    metadataURL.hash ||
    !metadataBaseURI.endsWith("/")
  ) {
    throw new Error("METADATA_BASE_URI must be a clean HTTPS directory URL ending in /, without credentials, query parameters, or fragments.");
  }

  if (chainId === POLYGON_CHAIN_ID) {
    if (process.env.DEPLOY_MAINNET_CONFIRMATION !== MAINNET_CONFIRMATION) {
      throw new Error("Polygon mainnet deployment is locked. After independently reviewing supply, artwork, metadata, receiver, and launch approvals, set DEPLOY_MAINNET_CONFIRMATION to the exact confirmation phrase documented in this script.");
    }
  } else if (chainId !== AMOY_CHAIN_ID && chainId !== 31337n && chainId !== 1337n) {
    throw new Error(`Refusing deployment on unapproved chain ID ${chainId.toString()}.`);
  }

  console.log("DEM CARTER'S PLACE — deployment preflight");
  console.log("Network:", hre.network.name, "Chain ID:", chainId.toString());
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
    chainId: chainId.toString(),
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
