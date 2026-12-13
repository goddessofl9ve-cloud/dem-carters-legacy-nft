const { expect } = require("chai");
const { validateMetadataConfig, validateHttpsDirectoryUri } = require("../scripts/metadata-config");

describe("metadata configuration safety", function () {
  it("keeps metadata generation locked until the supply model is approved", function () {
    expect(() => validateMetadataConfig({
      approved: "false",
      imageBaseUri: "https://example.com/images/"
    })).to.throw("locked until the owner confirms");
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
