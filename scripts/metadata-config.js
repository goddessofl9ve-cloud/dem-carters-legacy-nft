function validateHttpsDirectoryUri(value, variableName) {
  const label = variableName || "IMAGE_BASE_URI";
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Set ${label} to a valid HTTPS directory URL.`);
  }

  if (
    parsed.protocol !== "https:" ||
    !/^https:\/\/[^/?#]+\//i.test(value) ||
    !parsed.hostname ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !value.endsWith("/")
  ) {
    throw new Error(`${label} must be a clean HTTPS directory URL ending in /, without credentials, query parameters, or fragments.`);
  }

  return parsed;
}

function validateMetadataConfig({ approved, imageBaseUri }) {
  if (approved !== "true") {
    throw new Error("Metadata generation is locked until the owner confirms the total supply and per-concept edition allocation. The recovered records contain conflicting 500-piece and 1/200-per-design notations.");
  }

  return validateHttpsDirectoryUri(imageBaseUri, "IMAGE_BASE_URI");
}

module.exports = { validateMetadataConfig, validateHttpsDirectoryUri };
