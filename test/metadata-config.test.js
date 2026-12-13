const { expect } = require("chai");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { validateMetadataConfig } = require("../scripts/metadata-config");
const { MAX_SUPPLY, CONCEPTS, conceptFor, validateArtworkFiles, generateMetadata } = require("../scripts/generate-metadata");

describe("metadata configuration safety", function () {
  it("keeps metadata generation locked until the approved supply model is confirmed", function () {
    expect(() => validateMetadataConfig({
      approved: "false",
      imageBaseUri: "https://example.com/images/"
    })).to.throw("Metadata generation is locked until the owner confirms the approved 1,000-token supply and 200-edition allocation for each of the five concepts.");
  });

  it("maps all five designs to exactly 200 editions across token IDs 0-999", function () {
    expect(MAX_SUPPLY).to.equal(1000);
    expect(CONCEPTS.map((concept) => concept.name)).to.deep.equal([
      "BUILT DIFFERENT", "KING MENTALITY", "BEYOND LIMITS", "MADE TO IMPACT", "LEGACY LOADING"
    ]);
    expect(CONCEPTS.map((concept) => concept.end - concept.start + 1)).to.deep.equal([200, 200, 200, 200, 200]);
    expect(conceptFor(0).name).to.equal("BUILT DIFFERENT");
    expect(conceptFor(199).name).to.equal("BUILT DIFFERENT");
    expect(conceptFor(200).name).to.equal("KING MENTALITY");
    expect(conceptFor(399).name).to.equal("KING MENTALITY");
    expect(conceptFor(400).name).to.equal("BEYOND LIMITS");
    expect(conceptFor(599).name).to.equal("BEYOND LIMITS");
    expect(conceptFor(600).name).to.equal("MADE TO IMPACT");
    expect(conceptFor(799).name).to.equal("MADE TO IMPACT");
    expect(conceptFor(800).name).to.equal("LEGACY LOADING");
    expect(conceptFor(999).name).to.equal("LEGACY LOADING");
    expect(conceptFor(1000)).to.equal(undefined);
  });

  it("rejects an incomplete artwork set before metadata generation", function () {
    const imageDir = fs.mkdtempSync(path.join(os.tmpdir(), "dem-carters-artwork-"));
    try {
      expect(() => validateArtworkFiles(imageDir)).to.throw("file(s) missing");
    } finally {
      fs.rmSync(imageDir, { recursive: true, force: true });
    }
  });

  it("rejects files that do not have the PNG signature", function () {
    const imageDir = fs.mkdtempSync(path.join(os.tmpdir(), "dem-carters-artwork-"));
    const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    try {
      for (let tokenId = 0; tokenId < MAX_SUPPLY; tokenId++) {
        fs.writeFileSync(path.join(imageDir, `${String(tokenId).padStart(3, "0")}.png`), pngSignature);
      }
      fs.writeFileSync(path.join(imageDir, "500.png"), Buffer.from("not a png"));
      expect(() => validateArtworkFiles(imageDir)).to.throw("do not have a valid PNG signature");
    } finally {
      fs.rmSync(imageDir, { recursive: true, force: true });
    }
  });

  it("accepts a complete set with PNG signatures", function () {
    const imageDir = fs.mkdtempSync(path.join(os.tmpdir(), "dem-carters-artwork-"));
    const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    try {
      for (let tokenId = 0; tokenId < MAX_SUPPLY; tokenId++) {
        fs.writeFileSync(path.join(imageDir, `${String(tokenId).padStart(3, "0")}.png`), pngSignature);
      }
      expect(validateArtworkFiles(imageDir)).to.have.lengthOf(MAX_SUPPLY);
    } finally {
      fs.rmSync(imageDir, { recursive: true, force: true });
    }
  });

  it("rejects a missing or malformed image base URL", function () {
    expect(() => validateMetadataConfig({
      approved: "true",
      imageBaseUri: undefined
    })).to.throw("valid HTTPS directory URL");
  });

  it("accepts a clean HTTPS directory URL", function () {
    const result = validateMetadataConfig({
      approved: "true",
      imageBaseUri: "https://example.com/nft-images/"
    });
    expect(result.protocol).to.equal("https:");
    expect(result.hostname).to.equal("example.com");
    expect(result.pathname).to.equal("/nft-images/");
  });

  [
    "http://example.com/images/",
    "https:///images/",
    "https://user:password@example.com/images/",
    "https://example.com/images/?token=secret",
    "https://example.com/images/#fragment",
    "https://example.com/images"
  ].forEach((imageBaseUri) => {
    it(`rejects unsafe image base URL: ${imageBaseUri}`, function () {
      expect(() => validateMetadataConfig({
        approved: "true",
        imageBaseUri
      })).to.throw("clean HTTPS directory URL");
    });
  });
});
