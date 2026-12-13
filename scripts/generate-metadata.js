const fs = require("fs");
const path = require("path");

const MAX_SUPPLY = 500;
const IMAGE_BASE_URI = process.env.IMAGE_BASE_URI;

// Provisional 100-token allocation per concept, derived from the current
// 500-token contract cap. This is not a final edition promise.
const CONCEPTS = [
  { start: 0, end: 99, name: "BUILT DIFFERENT", description: "A statement of individuality, confidence, and the courage to build a path that is unmistakably your own." },
  { start: 100, end: 199, name: "KING MENTALITY", description: "A reminder to lead with discipline, responsibility, vision, and respect." },
  { start: 200, end: 299, name: "BEYOND LIMITS", description: "A tribute to imagination, resilience, and creating beyond yesterday's boundaries." },
  { start: 300, end: 399, name: "MADE TO IMPACT", description: "A celebration of purposeful creativity, positive influence, and meaningful contribution." },
  { start: 400, end: 499, name: "LEGACY LOADING", description: "A symbol of patience, growth, family, and building something that can outlast the moment." }
];

function conceptFor(tokenId) {
  return CONCEPTS.find((concept) => tokenId >= concept.start && tokenId <= concept.end);
}

function main() {
  if (process.env.SUPPLY_MODEL_APPROVED !== "true") {
    throw new Error("Metadata generation is locked until the owner confirms the total supply and per-concept edition allocation. The recovered records contain conflicting 500-piece and 1/200-per-design notations.");
  }
  let imageBase;
  try {
    imageBase = new URL(IMAGE_BASE_URI);
  } catch {
    throw new Error("Set IMAGE_BASE_URI to a valid HTTPS folder URL containing the final NFT artwork.");
  }
  if (
    imageBase.protocol !== "https:" ||
    !imageBase.hostname ||
    imageBase.username ||
    imageBase.password ||
    imageBase.search ||
    imageBase.hash ||
    !IMAGE_BASE_URI.endsWith("/")
  ) {
    throw new Error("IMAGE_BASE_URI must be a clean HTTPS directory URL ending in /, without credentials, query parameters, or fragments.");
  }

  const imageDir = path.join(__dirname, "..", "images");
  const metadataDir = path.join(__dirname, "..", "metadata");

  // Preflight the complete artwork set before writing anything. This avoids
  // leaving a misleading partial metadata directory when an image is absent.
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
        { trait_type: "Collection", value: "DEM CARTER'S ROYAL BRAND" },
        { trait_type: "Creative signature", value: "Crowned DC emblem" }
      ],
      properties: {
        creators: ["DEM CARTER'S ROYAL BRAND"],
        collection: "DEM CARTER'S ROYAL BRAND",
        conceptAllocation: "Provisional 100-token group; not a final edition statement",
        configuredSupplyCap: MAX_SUPPLY
      }
    };

    fs.writeFileSync(path.join(metadataDir, `${tokenId}.json`), JSON.stringify(metadata, null, 2) + "\n");
  }

  console.log(`Generated ${MAX_SUPPLY} metadata files after validating all artwork files.`);
}

main();
