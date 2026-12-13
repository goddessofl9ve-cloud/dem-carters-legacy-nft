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

## Recovered collection concepts

The recovered project evidence records these five artwork concepts:

1. BUILT DIFFERENT
2. KING MENTALITY
3. BEYOND LIMITS
4. MADE TO IMPACT
5. LEGACY LOADING

The metadata generator now uses these exact concept names and no longer invents rarity tiers. Its current 500-token code configuration groups 100 token IDs under each concept as a provisional technical allocation only.

**Supply notation requiring owner confirmation:** the recovered archive includes a collection poster labeled “500 pieces” and separate artwork/evidence showing `1/200` on each of five designs. Those statements do not reconcile on their own: `1/200` could be a design mockup or imply 1,000 pieces if applied to every design. The contract retains a 500-token cap, but neither a poster nor a code constant proves approved or minted supply. Confirm the intended per-design and total supply before deployment or publishing final metadata.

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

The generator intentionally stops unless `SUPPLY_MODEL_APPROVED=true` is set after the owner confirms the final total supply and per-concept edition allocation; it also stops if artwork is missing. The deploy script has the same supply-approval gate. Do not set this flag while the recovered 500-piece and 1/200-per-design records remain unresolved. The current contract and generator still carry a provisional 500-token cap and 100-token-per-concept mapping, not an approved edition plan. They must be updated together if the owner chooses a different supply.

## Deployment safety

Deployment requires explicit environment values:
- `TRUST_WALLET_ADDRESS`: independently verify the intended royalty receiver address.
- `METADATA_BASE_URI`: clean HTTPS directory URL where the final metadata JSON files are actually hosted, ending in `/` and containing no credentials, query string, or fragment.
- `POLYGON_AMOY_RPC_URL` and/or `POLYGON_RPC_URL`
- `DEPLOYER_PRIVATE_KEY`: use a dedicated deployment wallet; never commit this value.

The deploy script first requires `SUPPLY_MODEL_APPROVED=true`, then allows only local Hardhat, Polygon Amoy (chain ID 80002), or Polygon PoS (chain ID 137). Polygon mainnet deployment is additionally locked unless `DEPLOY_MAINNET_CONFIRMATION=I_HAVE_VERIFIED_POLYGON_MAINNET_DEPLOYMENT_DETAILS` is explicitly set. This lock is a safety check, not a substitute for reviewing the supply conflict, artwork, metadata, wallet, launch terms, and transaction details. Do not set the confirmation value until those decisions are complete.

Do not deploy to Polygon mainnet, mint for sale, announce availability, or promise utility until the contract, royalty recipient, final artwork, metadata hosting, terms/license, supply, price, and buyer benefits have been reviewed. Never share a wallet recovery phrase or private key.

## Dependency maintenance

Dependabot is configured to propose weekly npm and GitHub Actions dependency updates. The current CI install reported dependency audit findings; review each proposed update and retest before merging. Do not run forced upgrades blindly.

## Verification status

This repository repair branch is a code-preparation effort. A successful local test is not proof of a Polygon deployment, NFT mint, marketplace listing, ownership, or revenue. Record public deployment transaction hashes and token IDs only after independently checking them on the relevant block explorer.
