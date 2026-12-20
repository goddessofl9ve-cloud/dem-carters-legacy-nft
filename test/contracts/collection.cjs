const assert = require("node:assert/strict");
const { ethers } = require("hardhat");
describe("DemCartersLegacy", function () {
  let owner, royalty, buyer, contract;
  beforeEach(async function () {
    [owner, royalty, buyer] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("DemCartersLegacy");
    contract = await Factory.deploy(owner.address, royalty.address, "ipfs://test-metadata/");
    await contract.waitForDeployment();
  });
  it("uses a 500-token cap, correct ERC interfaces and 8% royalty", async function () {
    assert.equal(await contract.MAX_SUPPLY(), 500n);
    assert.equal(await contract.remainingSupply(), 500n);
    assert.equal(await contract.supportsInterface("0x80ac58cd"), true);
    assert.equal(await contract.supportsInterface("0x2a55205a"), true);
    const [recipient, value] = await contract.royaltyInfo(0, 10000);
    assert.equal(recipient, royalty.address);
    assert.equal(value, 800n);
  });
  it("mints sequentially and resolves only existing token metadata", async function () {
    await assert.rejects(contract.tokenURI(0));
    await (await contract.safeMint(buyer.address)).wait();
    await (await contract.batchMint(buyer.address, 4)).wait();
    assert.equal(await contract.totalMinted(), 5n);
    assert.equal(await contract.remainingSupply(), 495n);
    assert.equal(await contract.balanceOf(buyer.address), 5n);
    assert.equal(await contract.tokenURI(0), "ipfs://test-metadata/0.json");
    assert.equal(await contract.tokenURI(4), "ipfs://test-metadata/4.json");
    await assert.rejects(contract.tokenURI(5));
  });
  it("rejects non-owner, empty batch, over-cap batch and zero receiver", async function () {
    await assert.rejects(contract.connect(buyer).safeMint(buyer.address));
    await assert.rejects(contract.batchMint(buyer.address, 0));
    await assert.rejects(contract.batchMint(buyer.address, 501));
    assert.equal(await contract.totalMinted(), 0n);
    const Factory = await ethers.getContractFactory("DemCartersLegacy");
    await assert.rejects(Factory.deploy(owner.address, ethers.ZeroAddress, "ipfs://test/"));
  });
  it("enforces the cap after all tokens are minted", async function () {
    this.timeout(120000);
    for (let i=0;i<10;i++) await (await contract.batchMint(buyer.address, 50)).wait();
    assert.equal(await contract.totalMinted(), 500n);
    assert.equal(await contract.remainingSupply(), 0n);
    await assert.rejects(contract.safeMint(buyer.address));
    await assert.rejects(contract.batchMint(buyer.address, 1));
  });
  it("rejects invalid constructor metadata directories", async function () {
    const Factory = await ethers.getContractFactory("DemCartersLegacy");
    for (const uri of ["", "https://", "https:///", "ftp://assets.site/", "https://assets.site", "https://assets.site/?token=x/", "ipfs://cid/#fragment/", "https://assets.site/a b/", "https://user:mock@assets.site/", "https://@assets.site/", "ipfs://@cid/"]) {
      await assert.rejects(Factory.deploy(owner.address, royalty.address, uri), /InvalidBaseURI/);
    }
  });
  it("rejects unauthorized batch mint and rolls back invalid recipients", async function () {
    await assert.rejects(contract.connect(buyer).batchMint(buyer.address, 1), /OwnableUnauthorizedAccount/);
    await assert.rejects(contract.safeMint(ethers.ZeroAddress), /ERC721InvalidReceiver/);
    await assert.rejects(contract.batchMint(await contract.getAddress(), 2), /ERC721InvalidReceiver/);
    assert.equal(await contract.totalMinted(), 0n);
    assert.equal(await contract.remainingSupply(), 500n);
    await (await contract.safeMint(buyer.address)).wait();
    assert.equal(await contract.ownerOf(0), buyer.address);
  });
  it("preserves royalty receiver and cap when contract ownership is transferred in a local simulation", async function () {
    await (await contract.transferOwnership(buyer.address)).wait();
    await assert.rejects(contract.safeMint(owner.address), /OwnableUnauthorizedAccount/);
    await (await contract.connect(buyer).safeMint(owner.address)).wait();
    assert.equal(await contract.ownerOf(0), owner.address);
    const [recipient, amount] = await contract.royaltyInfo(0, 12345);
    assert.equal(recipient, royalty.address);
    assert.equal(amount, 987n);
    assert.equal(await contract.remainingSupply(), 499n);
  });
  it("blocks nested minting by an owner that is also an ERC721 receiver", async function () {
    const Receiver = await ethers.getContractFactory("ReentrantMintReceiver");
    const receiver = await Receiver.deploy();
    await receiver.waitForDeployment();
    await (await receiver.setup(royalty.address)).wait();
    await (await receiver.mintBatch()).wait();
    const nestedCollection = await ethers.getContractAt("DemCartersLegacy", await receiver.collection());
    assert.equal(await receiver.nestedMintBlocked(), true);
    assert.equal(await receiver.nestedError(), ethers.id("ReentrancyGuardReentrantCall()").slice(0, 10));
    assert.equal(await nestedCollection.totalMinted(), 2n);
    assert.equal(await nestedCollection.remainingSupply(), 498n);
  });
});

describe("preflight credential protection", function () {
  it("does not echo invalid address inputs", function () {
    const { spawnSync } = require("node:child_process");
    const path = require("node:path");
    const marker = "MOCK_SENSITIVE_MARKER";
    for (const name of ["COLLECTION_OWNER_ADDRESS", "ROYALTY_RECEIVER_ADDRESS"]) {
      const env = {...process.env, COLLECTION_OWNER_ADDRESS: "0x0000000000000000000000000000000000000001",
        ROYALTY_RECEIVER_ADDRESS: "0x0000000000000000000000000000000000000002", [name]: marker};
      const result = spawnSync(process.execPath, [path.resolve(__dirname, "../../scripts/deploy.js")], {env, encoding: "utf8"});
      assert.equal(result.status, 1);
      assert.match(result.stderr, new RegExp(name + " must be a valid public wallet address"));
      assert.doesNotMatch(result.stdout + result.stderr, new RegExp(marker));
    }
  });
});
