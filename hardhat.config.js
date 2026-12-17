require("@nomicfoundation/hardhat-ethers");

// Intentionally local-only until the existing collection and authorized wallets
// are reconciled. No RPC key, signing key or public network is configured.
module.exports = { solidity: { version: "0.8.24", settings: { optimizer: { enabled: true, runs: 200 } } }, networks: { hardhat: { chainId: 31337 } }, paths: { tests: "./test/contracts" } };
