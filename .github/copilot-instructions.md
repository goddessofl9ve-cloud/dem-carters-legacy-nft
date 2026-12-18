# DEM CARTER’$ ROYAL BRAND — repository development

This public repository is for the proposed Built Different Legacy NFT collection.
The brand's crowned DC emblem is a required artwork signature. Preserve original
art, approved descriptions, ownership evidence and metadata; do not generate
replacement artwork or claim AI-created materials are human-created. Do not
include personal identity, beneficiary, trust, payment or private business
records in this public repository.

- Current main branch specifies a candidate 500-token maximum (IDs 0–499)
  and an ERC-2981 signal of 800 basis points; do not change these or alter
  ownership or royalty addresses without explicit owner review. A prior draft
  may use different supply assumptions; do not merge it blindly.
- Preserve existing deployed contracts, wallet history and evidence. Source
  code and local simulations are not on-chain ownership or real sales.
- Use Node 22, the existing Hardhat configuration and pinned direct dependencies.
  Run `npm test` and `npm run local`. The latter is a local chain simulation.
- Keep the public network deployment gate closed. Never transmit a transaction,
  mint real tokens, sign a wallet message, move funds, or change a payout
  destination during repository maintenance.
- Never request, print, commit or transmit credentials, private keys, recovery
  phrases, API secrets or customer data. Use mock/local values in tests.
- Check file inventory and existing commits before changes. Make small,
  reviewable changes in a separate branch; add regression tests and report
  actual test results. Never overwrite artwork or publish unapproved metadata.
- Verify artwork, content rights, wallet control, hosted metadata and
  authorized existing contract separately before any real launch.
