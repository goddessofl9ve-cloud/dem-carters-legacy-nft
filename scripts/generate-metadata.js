const fs = require("fs");
const path = require("path");
const { validateMetadataConfig, validateHttpsDirectoryUri } = require("./metadata-config");

const MAX_SUPPLY = 1000;
const IMAGE_BASE_URI = process.env.IMAGE_BASE_URI;

// Owner-approved plan: 200 editions for each of the five recovered concepts.
const CONCEPTS = [
  { start: 0, end: 199, name: "BUILT DIFFERENT", description: "A statement of individuality, confidence, and the courage to build a path that is unmistakably your own." },
  { start: 200, end: 399, name: "KING MENTALITY", description: "A reminder to lead with discipline, responsibility, vision, and respect." },
  { start: 400, end: 599, name: "BEYOND LIMITS", description: "A tribute to imagination, resilience, and creating beyond yesterday's boundaries." },
  { start: 600, end: 799, name: "MADE TO IMPACT", description: "A celebration of purposeful creativity, positive influence, and meaningful contribution." },
  { start: 800, end: 999, name: "LEGACY LOADING", description: "A symbol of patience, growth, family, and building something that can outlast the moment." }
];

function conceptFor(tokenId) {
  return CONCEPTS.find((concept) => tokenId >= concept.start && tokenId <= concept.end);
}

function validateArtworkFiles(imageDir) {
  const artworkFiles = Array.from({ length: MAX_SUPPLY }, (_, tokenId) =>
    `${String(tokenId).padStart(3, "0")}.png`
  );
  const missingArtwork = artworkFiles.filter((filename) =>
    !fs.existsSync(path.join(imageDir, filename))
  );
  if (missingArtwork.length > 0) {
    throw new Error(
      `Artwork preflight failed: ${missingArtwork.length} file(s) missing. First missing: images/${missingArtwork[0]}. No metadata files were written.`
    );
  }

  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const invalidArtwork = artworkFiles.filter((filename) => {
    const file = fs.openSync(path.join(imageDir, filename), "r");
    try {
      const header = Buffer.alloc(8);
      const bytesRead = fs.readSync(file, header, 0, 8, 0);
      return bytesRead !== 8 || !header.equals(pngSignature);
    } finally {
      fs.closeSync(file);
    }
  });
  if (invalidArtwork.length > 0) {
    throw new Error(
      `Artwork preflight failed: ${invalidArtwork.length} file(s) do not have a valid PNG signature. First invalid: images/${invalidArtwork[0]}. No metadata files were written.`
    );
  }

  return artworkFiles;
}

function buildMetadata(tokenId, imageBaseUri) {
  const concept = conceptFor(tokenId);
  if (!concept) throw new Error(`No collection concept configured for token ${tokenId}.`);
  const filename = `${String(tokenId).padStart(3, "0")}.png`;
  return {
    name: `DEM CARTER'S ROYAL BRAND — ${concept.name} #${String(tokenId).padStart(3, "0")}`,
    description: concept.description,
    image: imageBaseUri + filename,
    attributes: [
      { trait_type: "Concept", value: concept.name },
      { trait_type: "Edition", value: `${tokenId - concept.start + 1} of 200` },
      { trait_type: "Collection", value: "DEM CARTER'S ROYAL BRAND" },
      { trait_type: "Creative signature", value: "Crowned DC emblem" }
    ],
    properties: {
      creators: ["DEM CARTER'S ROYAL BRAND"],
      collection: "DEM CARTER'S ROYAL BRAND",
      approvedEditionSizePerConcept: 200,
      approvedCollectionSupply: MAX_SUPPLY
    }
  };
}

function validateGeneratedMetadata(metadata, tokenId, imageBaseUri) {
  const expected = buildMetadata(tokenId, imageBaseUri);
  if (
    !metadata ||
    metadata.name !== expected.name ||
    metadata.description !== expected.description ||
    metadata.image !== expected.image ||
    !Array.isArray(metadata.attributes) ||
    metadata.attributes.length !== expected.attributes.length ||
    metadata.attributes.some((attribute, index) =>
      attribute.trait_type !== expected.attributes[index].trait_type ||
      attribute.value !== expected.attributes[index].value
    ) ||
    metadata.properties?.approvedCollectionSupply !== MAX_SUPPLY ||
    metadata.properties?.approvedEditionSizePerConcept !== 200
  ) {
    throw new Error(`Generated metadata validation failed for token ${tokenId}.`);
  }

  const imageUrl = new URL(metadata.image);
  if (imageUrl.protocol !== "https:" || !imageUrl.pathname.endsWith(`.png`)) {
    throw new Error(`Generated image URL is invalid for token ${tokenId}.`);
  }
  return true;
}

// Build in a sibling staging directory and swap only after all 1,000 JSON
// documents have been written and read back successfully. Existing metadata
// remains in place if generation or validation fails.
function generateMetadata({ imageDir, metadataDir, imageBaseUri }) {
  // Keep this exported function safe even when called outside the CLI entry point.
  validateHttpsDirectoryUri(imageBaseUri, "IMAGE_BASE_URI");
  validateArtworkFiles(imageDir);
  const parentDir = path.dirname(metadataDir);
  fs.mkdirSync(parentDir, { recursive: true });
  const stagingDir = fs.mkdtempSync(path.join(parentDir, ".metadata-staging-"));
  const backupDir = `${metadataDir}.backup-${process.pid}`;
  let movedExisting = false;

  try {
    for (let tokenId = 0; tokenId < MAX_SUPPLY; tokenId++) {
      const metadata = buildMetadata(tokenId, imageBaseUri);
      validateGeneratedMetadata(metadata, tokenId, imageBaseUri);
      const outputPath = path.join(stagingDir, `${tokenId}.json`);
      fs.writeFileSync(outputPath, JSON.stringify(metadata, null, 2) + "\n", { flag: "wx" });
    }

    const files = fs.readdirSync(stagingDir);
    if (files.length !== MAX_SUPPLY) {
      throw new Error(`Metadata staging validation failed: expected ${MAX_SUPPLY} files, found ${files.length}.`);
    }
    for (let tokenId = 0; tokenId < MAX_SUPPLY; tokenId++) {
      const filePath = path.join(stagingDir, `${tokenId}.json`);
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      validateGeneratedMetadata(parsed, tokenId, imageBaseUri);
    }

    if (fs.existsSync(backupDir)) {
      fs.rmSync(backupDir, { recursive: true, force: true });
    }
    if (fs.existsSync(metadataDir)) {
      fs.renameSync(metadataDir, backupDir);
      movedExisting = true;
    }
    try {
      fs.renameSync(stagingDir, metadataDir);
    } catch (error) {
      if (movedExisting && !fs.existsSync(metadataDir)) {
        fs.renameSync(backupDir, metadataDir);
        movedExisting = false;
      }
      throw error;
    }
    if (movedExisting) fs.rmSync(backupDir, { recursive: true, force: true });
    return MAX_SUPPLY;
  } finally {
    if (fs.existsSync(stagingDir)) fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

function main() {
  validateMetadataConfig({
    approved: process.env.SUPPLY_MODEL_APPROVED,
    imageBaseUri: IMAGE_BASE_URI
  });

  const rootDir = path.join(__dirname, "..");
  const count = generateMetadata({
    imageDir: path.join(rootDir, "images"),
    metadataDir: path.join(rootDir, "metadata"),
    imageBaseUri: IMAGE_BASE_URI
  });
  console.log(`Generated and validated ${count} metadata files; prior metadata was replaced only after the complete set passed validation.`);
}

if (require.main === module) main();

module.exports = {
  MAX_SUPPLY,
  CONCEPTS,
  conceptFor,
  validateArtworkFiles,
  buildMetadata,
  validateGeneratedMetadata,
  generateMetadata
};
