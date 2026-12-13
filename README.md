# DEM CARTER'S PLACE — Built Different Legacy

A planned ERC-721 collection from **DEM CARTER'S ROYAL BRAND**, centered on confidence, creativity, culture, love, growth, and long-term legacy. The crowned DC emblem is intended as the collection's recurring signature.

## Current technical design

- Contract: `DemCartersLegacy`
- Symbol: `DCP`
- Maximum supply: 500
- Royalty signaling: ERC-2981, 8% (800 basis points)
- Minting: owner-only single mint and recipient-array batch mint (maximum 50 per batch)
- Token IDs: 0–499
- Metadata URI format: `<METADATA_BASE_URI><tokenId>.json`

**Important:** ERC-2981 communicates royalty information to marketplaces; it does not force every marketplace or buyer to pay royalties. The named royalty receiver must be verified and controlled by the intended recipient before deployment.

## Collection themes

| Token IDs | Theme | Rarity label |
|---|---|---|
| 0–99 | Founder's Place | Legendary |
| 100–199 | Gold Legacy | Epic |
| 200–299 | Beyond Limits | Rare |
| 300–399 | Made to Impact | Uncommon |
| 400–499 | Legacy Loading | Common |

Rarity labels are collection design labels, not a promise of market value.

## Setup

Requires Node.js 18 or newer.

```bash
npm install
cp .env.example .env
npm test
npm run compile
npm run test:local-mint
```

The local mint script refuses to run on public networks. Its sample mint is a local test only and creates no public-chain ownership evidence.

## Metadata and artwork

Before generating the full collection metadata, place the final 500 image files at `images/000.png` through `images/499.png`. Set `IMAGE_BASE_URI` to the HTTPS directory containing those exact files, ending with a slash, then run `npm run metadata`.

The generator intentionally stops if artwork is missing. It does not invent images or point token metadata at placeholder art. Metadata is generated with token IDs 0–499 to match the contract.

## Deployment safety

Deployment requires explicit environment values:
- `TRUST_WALLET_ADDRESS`: independently verify the intended royalty receiver address.
- `METADATA_BASE_URI`: HTTPS location where the final metadata JSON files are actually hosted.
- `POLYGON_AMOY_RPC_URL` and/or `POLYGON_RPC_URL`
- `DEPLOYER_PRIVATE_KEY`: use a dedicated deployment wallet; never commit this value.

Do not deploy to Polygon mainnet, mint for sale, announce availability, or promise utility until the contract, royalty recipient, final artwork, metadata hosting, terms/license, supply, price, and buyer benefits have been reviewed. Never share a wallet recovery phrase or private key.

## Verification status

This repository repair branch is a code-preparation effort. A successful local test is not proof of a Polygon deployment, NFT mint, marketplace listing, ownership, or revenue. Record public deployment transaction hashes and token IDs only after independently checking them on the relevant block explorer.
