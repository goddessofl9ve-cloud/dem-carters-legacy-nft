const { ethers } = require("hardhat");

async function main() {
  const network = await ethers.provider.getNetwork();
  if (network.chainId !== 31337n) throw new Error("Refusing to mint outside the local development chain.");
  const [owner, receiver, collector] = await ethers.getSigners();
  const Factory = await ethers.getContractFactory("DemCartersLegacy");
  const contract = await Factory.deploy(owner.address, receiver.address, "https://local.invalid/metadata/");
  await contract.waitForDeployment();
  await (await contract.batchMint(collector.address, 5)).wait();
  const [recipient, amount] = await contract.royaltyInfo(0, 10000);
  console.log({ localContract: await contract.getAddress(), chainId: String(network.chainId), localMinted: String(await contract.totalMinted()), remaining: String(await contract.remainingSupply()), testRoyaltyRecipient: recipient, royaltyOn10000: String(amount) });
  console.log("Local simulation only: no Polygon deployment or actual NFT sale.");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
