const fs = require("fs");
const path = require("path");
const { validateMetadataConfig } = require("./metadata-config");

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

function main() {
  validateMetadataConfig({
    approved: process.env.SUPPLY_MODEL_APPROVED,
    imageBaseUri: IMAGE_BASE_URI
  });

  const imageDir = path.join(__dirname, "..", "images");
  const metadataDir = path.join(__dirname, "..", "metadata");

  // Validate the complete artwork set before writing any metadata.
  const artworkFiles = validateArtworkFiles(imageDir);

  fs.mkdirSync(metadataDir, { recursive: true });

  for (let tokenId = 0; tokenId < MAX_SUPPLY; tokenId++) {
    const filename = artworkFiles[tokenId];
    const concept = conceptFor(tokenId);
    if (!concept) throw new Error(`No collection concept configured for token ${tokenId}.`);

    const metadata = {
      name: `DEM CARTER'S ROYAL BRAND — ${concept.name} #${String(tokenId).padStart(3, "0")}`,
      description: concept.description,
      image: IMAGE_BASE_URI + filename,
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

    fs.writeFileSync(path.join(metadataDir, `${tokenId}.json`), JSON.stringify(metadata, null, 2) + "\n");
  }

  console.log(`Generated ${MAX_SUPPLY} metadata files after validating all artwork files.`);
}

if (require.main === module) main();

module.exports = { MAX_SUPPLY, CONCEPTS, conceptFor, validateArtworkFiles };
