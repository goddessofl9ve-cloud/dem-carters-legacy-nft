# DEM CARTER’$ ROYAL BRAND — Built Different Legacy Collection

A project of DEM CARTER’$ ROYAL BRAND. Identity, confidence, creativity, culture and family legacy. The crowned DC emblem is the signature standard for the artwork.

## Status

This repository contains a candidate ERC-721 / ERC-2981 source-code repair for a proposed collection, not a verified Polygon mainnet deployment. No official minted token IDs, existing contract address, wallet ownership, paid royalties, or available NFT listings are implied by this repository. Preserve existing on-chain assets and identify the original contract before considering any new deployment.

- Maximum supply: 500, token IDs 0–499.
- Royalty signal: 8% (800 basis points); marketplace royalty payment is not guaranteed.
- Royalty receiver and initial owner are independent constructor inputs. Verify both separately; the historic hardcoded recipient is unverified and not reused automatically.
- Five initial concepts: Built Different, King Mentality, Beyond Limits, Made to Impact, Legacy Loading. The remaining editions require explicitly approved artwork and descriptions.
- Target network for any separately approved future launch: Polygon mainnet, chain ID 137.

## Local development

Use Node 22. Run `npm ci --ignore-scripts --no-audit`, then `npm run audit` and `npm test`. `npm run local` deploys and mints five test tokens to Hardhat's ephemeral development chain only. It does not deploy or mint on Polygon. The on-chain tests cover ownership access, supply boundaries, mint rollback, token URI, interfaces and royalties. The candidate requires a basic HTTPS/IPFS metadata directory ending in /, and prevents nested minting via receiver callbacks.

### Dependency maintenance

The committed npm lockfile makes CI installs reproducible. The audit check fails on moderate, high or critical findings. Direct development dependencies are pinned; targeted overrides select patched transitive versions of `ws`, `tmp`, `serialize-javascript`, `diff`, `glob`, `minimatch` and `cookie`. Review overrides when upstream packages adopt fixes. The local-only toolchain still contains low-severity advisories involving the older ethers v5/elliptic dependency chain. Removing them may require a separately reviewed Hardhat 3 migration. Dependabot proposes updates for review; never merge blindly or use `npm audit fix --force` without a compatibility test. The Solidity compiler remains 0.8.24, and the contract itself is unchanged by this dependency update.

## Metadata preparation

Preserve original files. A manifest of approved individually hosted artwork is required; entries contain `tokenId`, `name`, `description`, and `image` (a real HTTPS or IPFS URI). Public image and metadata URIs must not contain credentials, fragments, or query strings, including signed expiring URLs. For a proposed new sequential collection, generation requires a contiguous prefix from token ID 0; it stages files locally and refuses to replace a nonempty metadata directory. For example use one entry per verified asset. Run `npm run metadata -- approved-artwork.json` to generate JSON for those entries only. Do not mint a token until its artwork/metadata have been verified. The prefix used by the contract must end with a slash and preserve the files exactly as `0.json`, etc. Where possible use immutable content-addressed hosting.

## Deployment gate

The supplied `npm run preflight` only validates inputs and prints a candidate configuration. It checks the local metadata files for consecutive token IDs from zero, exact filename/ID matches, required text and image URI syntax, and prints the prepared count. It does not fetch hosted files, verify artwork or wallet control, sign, broadcast, deploy or mint. A passing check is not approval to mint: mint no more than the independently verified approved metadata count. It requires `COLLECTION_OWNER_ADDRESS`, `ROYALTY_RECEIVER_ADDRESS` and `METADATA_BASE_URI`. Before adding live-network configuration: reconcile on-chain history; confirm original contract/mints; verify wallet control independently; verify artwork, rights, public metadata, buyer disclosures, and delivery; test; obtain explicit approval for any exact transaction.

Never commit private keys, recovery phrases or credentials.

## Read-only Polygon ownership and royalty audit

The Etherscan V2 client is independent of Hardhat and fixes every request to Polygon mainnet (chain ID 137). It does not deploy, mint, sign, transfer, approve, or write on-chain. Set `ETHERSCAN_API_KEY` in your private local environment (never paste it into a command, commit, or issue). Check the [official chain list](https://api.etherscan.io/v2/chainlist) and your plan access; do not purchase access automatically.

Use public addresses and decimal token IDs, with no private records checked into this public repository. Replace the uppercase placeholders before running:

```sh
npm run etherscan:audit -- transfers721 WALLET CONTRACT PAGE END_BLOCK
npm run etherscan:audit -- transfers1155 WALLET CONTRACT PAGE END_BLOCK
npm run etherscan:audit -- owner721 CONTRACT TOKEN_ID
npm run etherscan:audit -- balance721 CONTRACT WALLET
npm run etherscan:audit -- balance1155 CONTRACT WALLET TOKEN_ID
npm run etherscan:audit -- royalty CONTRACT TOKEN_ID 10000
npm run test:etherscan
```

For transfers, use `-` for CONTRACT to omit the contract filter, start PAGE at 1, and set END_BLOCK to a fixed current Polygon block from the explorer; increment PAGE as long as hasMore is true. Transfer pages are historical events, not current balances or complete inventory. Contract reads require the actual deployed address, correct token standard and token IDs. The royalty sample is in arbitrary integer sale-price units, not a real sale or amount owed; the result is only an ERC-2981 signal. Check the contract and token existence independently, compare the receiver with a separately confirmed business recipient, and never infer wallet control, legal ownership or actual payments from this result. API failures are not zero holdings. Keep results private. The tests use mocked responses only; live access must be confirmed separately.
