require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const networks = {};
if (process.env.POLYGON_AMOY_RPC_URL && process.env.DEPLOYER_PRIVATE_KEY) {
  networks.polygonAmoy = {
    url: process.env.POLYGON_AMOY_RPC_URL,
    chainId: 80002,
    accounts: [process.env.DEPLOYER_PRIVATE_KEY]
  };
}
if (process.env.POLYGON_RPC_URL && process.env.DEPLOYER_PRIVATE_KEY) {
  networks.polygon = {
    url: process.env.POLYGON_RPC_URL,
    chainId: 137,
    accounts: [process.env.DEPLOYER_PRIVATE_KEY]
  };
}

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "cancun" }
  },
  networks
};
