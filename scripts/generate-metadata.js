const fs = require("fs");
const path = require("path");

const MAX_SUPPLY = 500;
const IMAGE_BASE_URI = process.env.IMAGE_BASE_URI;

const THEMES = [
  { start: 0, end: 99, name: "Founder's Place", edition: "Genesis", rarity: "Legendary", color: "Black and Gold", description: "The foundation of the movement: confidence, family, and a legacy built different." },
  { start: 100, end: 199, name: "Gold Legacy", edition: "Premium", rarity: "Epic", color: "Gold", description: "A celebration of growth, ambition, and generational possibility." },
  { start: 200, end: 299, name: "Beyond Limits", edition: "Visionary", rarity: "Rare", color: "Midnight Black", description: "For visionaries who keep creating beyond conventional limits." },
  { start: 300, end: 399, name: "Made to Impact", edition: "Dynamic", rarity: "Uncommon", color: "Hot Pink and Gold", description: "A tribute to creators who turn bold ideas into meaningful impact." },
  { start: 400, end: 499, name: "Legacy Loading", edition: "Evolution", rarity: "Common", color: "Royal Black and Pink", description: "The story continues: love, growth, and prosperity for generations ahead." }
];

function themeFor(tokenId) {
  return THEMES.find((theme) => tokenId >= theme.start && tokenId <= theme.end);
}

function main() {
  if (!IMAGE_BASE_URI || !IMAGE_BASE_URI.startsWith("https://") || !IMAGE_BASE_URI.endsWith("/")) {
    throw new Error("Set IMAGE_BASE_URI to the HTTPS folder containing the final NFT artwork, ending in /.");
  }

  const imageDir = path.join(__dirname, "..", "images");
  const metadataDir = path.join(__dirname, "..", "metadata");
  fs.mkdirSync(metadataDir, { recursive: true });

  for (let tokenId = 0; tokenId < MAX_SUPPLY; tokenId++) {
    const filename = `${String(tokenId).padStart(3, "0")}.png`;
    const localImage = path.join(imageDir, filename);
    if (!fs.existsSync(localImage)) {
      throw new Error(`Missing artwork: images/${filename}. Add all final artwork before generating metadata.`);
    }

    const theme = themeFor(tokenId);
    const metadata = {
      name: `DEM CARTER'S PLACE #${String(tokenId).padStart(3, "0")} — ${theme.name}`,
      description: theme.description,
      image: IMAGE_BASE_URI + filename,
      attributes: [
        { trait_type: "Theme", value: theme.name },
        { trait_type: "Edition", value: theme.edition },
        { trait_type: "Rarity", value: theme.rarity },
        { trait_type: "Color Scheme", value: theme.color },
        { trait_type: "Collection", value: "Built Different Legacy" },
        { trait_type: "Signature", value: "Crowned DC emblem" }
      ],
      properties: {
        creators: ["DEM CARTER'S ROYAL BRAND"],
        collection: "Built Different Legacy",
        maxSupply: MAX_SUPPLY
      }
    };

    fs.writeFileSync(path.join(metadataDir, `${tokenId}.json`), JSON.stringify(metadata, null, 2) + "\n");
  }

  console.log(`Generated ${MAX_SUPPLY} metadata files after validating all artwork files.`);
}

main();
