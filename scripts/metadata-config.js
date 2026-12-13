function validateMetadataConfig({ approved, imageBaseUri }) {
  if (approved !== "true") {
    throw new Error("Metadata generation is locked until the owner confirms the total supply and per-concept edition allocation. The recovered records contain conflicting 500-piece and 1/200-per-design notations.");
  }

  let imageBase;
  try {
    imageBase = new URL(imageBaseUri);
  } catch {
    throw new Error("Set IMAGE_BASE_URI to a valid HTTPS folder URL containing the final NFT artwork.");
  }

  if (
    imageBase.protocol !== "https:" ||
    !/^https:\/\/[^/?#]+\//i.test(imageBaseUri) ||
    !imageBase.hostname ||
    imageBase.username ||
    imageBase.password ||
    imageBase.search ||
    imageBase.hash ||
    !imageBaseUri.endsWith("/")
  ) {
    throw new Error("IMAGE_BASE_URI must be a clean HTTPS directory URL ending in /, without credentials, query parameters, or fragments.");
  }

  return imageBase;
}

module.exports = { validateMetadataConfig };
