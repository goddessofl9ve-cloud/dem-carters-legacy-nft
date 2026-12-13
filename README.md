# DEM CARTER'S PLACE — Built Different Legacy

A planned ERC-721 collection from **DEM CARTER'S ROYAL BRAND**, centered on confidence, creativity, culture, love, growth, and long-term legacy. The crowned DC emblem is intended as the collection's recurring signature.

## Approved collection plan

- Total intended supply: **1,000 NFTs**
- Per-design edition size: **200**
- Five designs: BUILT DIFFERENT, KING MENTALITY, BEYOND LIMITS, MADE TO IMPACT, and LEGACY LOADING
- Token ID ranges: 0–199, 200–399, 400–599, 600–799, and 800–999, respectively

This is the owner's approved intended supply model. It does not mean any token has been minted, sold, listed, or independently verified on-chain.

## Current technical design

- Contract: `DemCartersLegacy`
- Symbol: `DCP`
- Maximum supply: 1,000
- Royalty signaling: ERC-2981, 8% (800 basis points)
- Minting: owner-only single mint and recipient-array batch mint (maximum 50 per batch)
- Token IDs: 0–999
- Metadata URI format: `<METADATA_BASE_URI><tokenId>.json`

**Important:** ERC-2981 communicates royalty information to marketplaces; it does not force every marketplace or buyer to pay royalties. The named royalty receiver must be verified and controlled by the intended recipient before deployment.

## Recovered collection concepts

1. BUILT DIFFERENT
2. KING MENTALITY
3. BEYOND LIMITS
4. MADE TO IMPACT
5. LEGACY LOADING

The metadata generator assigns 200 sequential token IDs to each concept and records each token's edition number as “n of 200.” The crowned DC emblem is the intended recurring creative signature.

## Setup

Requires Node.js 22 (the same major version used by CI). Direct development dependencies are pinned to exact versions; transitive dependencies are not fully locked until a reviewed `package-lock.json` is committed.

```bash
npm install
cp .env.example .env
npm test
npm run compile
npm run test:local-mint
```

The local mint script refuses to run on public networks. Its sample mint is a local test only and creates no public-chain ownership evidence.

## Metadata and artwork

Before generating collection metadata, place the final 1,000 image files at `images/000.png` through `images/999.png`. Set `IMAGE_BASE_URI` to the HTTPS directory containing those exact files, ending with a slash, then run `npm run metadata`.

The generator requires `SUPPLY_MODEL_APPROVED=true` and preflights all 1,000 artwork files before writing metadata. The deploy script has the same approval gate. The approval flag is a local configuration safeguard; it does not verify artwork, wallet control, metadata hosting, or legal rights.

## Current asset inventory check

A repository-tree inspection on 2026-12-13 found no `images/000.png`–`images/999.png` artwork files and no generated `metadata/*.json` files. The generator therefore cannot produce a publishable collection yet; it intentionally stops before writing metadata when any artwork is missing. This is an inventory check of the repair branch, not a claim that no artwork exists in the owner's Library, phone, or other storage.

The five concept names and edition ranges are covered by automated unit tests. Before metadata generation, each final image must be matched to the correct design and checked for the recurring crowned DC signature, correct visual identity, and usage rights.

## Deployment safety

Deployment requires explicit environment values:
- `TRUST_WALLET_ADDRESS`: independently verify the intended royalty receiver address.
- `METADATA_BASE_URI`: clean HTTPS directory URL where the final metadata JSON files are actually hosted, ending in `/` and containing no credentials, query string, or fragment.
- `POLYGON_AMOY_RPC_URL` and/or `POLYGON_RPC_URL`
- `DEPLOYER_PRIVATE_KEY`: use a dedicated deployment wallet; never commit this value.

The deploy script allows only local Hardhat, Polygon Amoy (chain ID 80002), or Polygon PoS (chain ID 137). Polygon mainnet deployment is additionally locked unless `DEPLOY_MAINNET_CONFIRMATION=I_HAVE_VERIFIED_POLYGON_MAINNET_DEPLOYMENT_DETAILS` is explicitly set. Do not set the confirmation value until the supply, artwork, metadata, royalty receiver, launch terms, and transaction details have been reviewed.

Do not deploy to Polygon mainnet, mint for sale, announce availability, or promise utility until the contract, royalty recipient, final artwork, metadata hosting, terms/license, supply, price, and buyer benefits have been reviewed. Never share a wallet recovery phrase or private key.

## Dependency maintenance

Dependabot is configured to propose weekly npm and GitHub Actions dependency updates. Review dependency audit findings and proposed updates individually; do not run forced upgrades blindly.

## Verification status

This repository repair branch is a code-preparation effort. A successful test is not proof of a Polygon deployment, NFT mint, marketplace listing, ownership, or revenue. Record public deployment transaction hashes and token IDs only after independently checking them on the relevant block explorer.
