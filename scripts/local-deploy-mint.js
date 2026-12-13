const hre = require("hardhat");

async function main() {
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    throw new Error("This script is for a local Hardhat network only. It refuses to mint on a public network.");
  }

  const [owner, holderA, holderB] = await hre.ethers.getSigners();
  const baseURI = "https://example.invalid/metadata/";
  const Factory = await hre.ethers.getContractFactory("DemCartersLegacy");
  const contract = await Factory.deploy(owner.address, baseURI);
  await contract.waitForDeployment();

  const recipients = [holderA.address, holderA.address, holderB.address];
  const tx = await contract.batchMint(recipients);
  await tx.wait();

  const total = await contract.totalMinted();
  const remaining = await contract.remainingSupply();
  const uri0 = await contract.tokenURI(0);
  const [royaltyReceiver, royaltyAmount] = await contract.royaltyInfo(0, hre.ethers.parseEther("1"));

  if (total !== 3n || remaining !== 997n) throw new Error("Supply accounting check failed.");
  if (uri0 !== baseURI + "0.json") throw new Error("Token URI check failed.");
  if (royaltyReceiver.toLowerCase() !== owner.address.toLowerCase()) throw new Error("Royalty receiver check failed.");
  if (royaltyAmount !== hre.ethers.parseEther("0.08")) throw new Error("Royalty calculation check failed.");

  console.log("LOCAL TEST ONLY — no public blockchain transaction was made.");
  console.log("Contract:", await contract.getAddress());
  console.log("Local tokens minted:", total.toString());
  console.log("Remaining supply:", remaining.toString());
  console.log("Sample token URI:", uri0);
  console.log("Royalty:", hre.ethers.formatEther(royaltyAmount), "ETH per 1 ETH sale");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
