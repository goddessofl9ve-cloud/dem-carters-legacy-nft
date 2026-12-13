const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DemCartersLegacy", function () {
  async function deploy() {
    const [owner, receiver, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("DemCartersLegacy");
    const contract = await Factory.deploy(receiver.address, "https://example.com/metadata/");
    return { contract, owner, receiver, other };
  }


  it("rejects metadata URIs that are not HTTPS directories", async function () {
    const [owner, receiver] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("DemCartersLegacy");
    await expect(Factory.deploy(receiver.address, "http://example.com/metadata/"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https://example.com/metadata"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, ""))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https:///metadata/"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https://?query/"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https://user@example.com/metadata/"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https://example.com\\\\metadata/"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https://example.com/metadata/?query"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
    await expect(Factory.deploy(receiver.address, "https://example.com/metadata/#fragment/"))
      .to.be.revertedWith("Metadata URI must be HTTPS directory");
  });

  it("sets collection identity, royalty receiver, and 1,000-token cap", async function () {
    const { contract, receiver } = await deploy();
    expect(await contract.name()).to.equal("DEM CARTER'S PLACE - Built Different Legacy");
    expect(await contract.symbol()).to.equal("DCP");
    expect(await contract.TRUST_ADDRESS()).to.equal(receiver.address);
    expect(await contract.remainingSupply()).to.equal(1000n);
    expect(await contract.royaltyInfo(0, ethers.parseEther("1"))).to.deep.equal([
      receiver.address, ethers.parseEther("0.08")
    ]);
  });

  it("allows owner mint and returns matching metadata URI", async function () {
    const { contract, other } = await deploy();
    await contract.safeMint(other.address);
    expect(await contract.ownerOf(0)).to.equal(other.address);
    expect(await contract.tokenURI(0)).to.equal("https://example.com/metadata/0.json");
    expect(await contract.totalMinted()).to.equal(1n);
  });

  it("allows bounded batch mint to individual recipients", async function () {
    const { contract, other, receiver } = await deploy();
    await contract.batchMint([other.address, receiver.address]);
    expect(await contract.ownerOf(0)).to.equal(other.address);
    expect(await contract.ownerOf(1)).to.equal(receiver.address);
    expect(await contract.totalMinted()).to.equal(2n);
  });

  it("rejects unauthorized minting and zero recipients", async function () {
    const { contract, other } = await deploy();
    await expect(contract.connect(other).safeMint(other.address)).to.be.reverted;
    await expect(contract.safeMint(ethers.ZeroAddress)).to.be.revertedWith("Recipient is zero");
    await expect(contract.batchMint([ethers.ZeroAddress])).to.be.revertedWith("Recipient is zero");
  });

  it("rejects empty/oversized batches and supply overflow", async function () {
    const { contract, other } = await deploy();
    await expect(contract.batchMint([])).to.be.revertedWith("No recipients");
    await expect(contract.batchMint(Array(51).fill(other.address))).to.be.revertedWith("Batch too large");
    for (let i = 0; i < 20; i++) await contract.batchMint(Array(50).fill(other.address));
    await expect(contract.safeMint(other.address)).to.be.revertedWith("Maximum supply reached");
    expect(await contract.totalMinted()).to.equal(1000n);
    expect(await contract.remainingSupply()).to.equal(0n);
  });

  it("advertises ERC-721 and ERC-2981 interfaces and rejects unknown token URIs", async function () {
    const { contract } = await deploy();
    expect(await contract.supportsInterface("0x80ac58cd")).to.equal(true); // ERC-721
    expect(await contract.supportsInterface("0x2a55205a")).to.equal(true); // ERC-2981
    await expect(contract.tokenURI(0)).to.be.revertedWith("Token does not exist");
  });

  it("reverts an entire batch if a later recipient is invalid", async function () {
    const { contract, other } = await deploy();
    await expect(contract.batchMint([other.address, ethers.ZeroAddress]))
      .to.be.revertedWith("Recipient is zero");
    expect(await contract.totalMinted()).to.equal(0n);
    expect(await contract.remainingSupply()).to.equal(1000n);
  });

  it("rejects zero royalty receiver and empty metadata URI", async function () {
    const Factory = await ethers.getContractFactory("DemCartersLegacy");
    const [owner] = await ethers.getSigners();
    await expect(Factory.deploy(ethers.ZeroAddress, "https://example.com/")).to.be.revertedWith("Royalty receiver is zero");
    await expect(Factory.deploy(owner.address, "")).to.be.revertedWith("Metadata URI must be HTTPS directory");
  });
});
