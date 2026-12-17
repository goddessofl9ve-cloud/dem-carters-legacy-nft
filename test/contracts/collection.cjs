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
});
