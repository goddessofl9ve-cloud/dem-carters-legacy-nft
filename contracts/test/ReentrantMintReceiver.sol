// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "../DemCartersLegacy.sol";

// Local regression fixture only; not a deployment target.
contract ReentrantMintReceiver is IERC721Receiver {
    DemCartersLegacy public collection;
    bool public nestedMintBlocked;
    bytes4 public nestedError;

    function setup(address royaltyReceiver) external {
        require(address(collection) == address(0), "Already initialized");
        collection = new DemCartersLegacy(address(this), royaltyReceiver, "ipfs://test-metadata/");
    }

    function mintBatch() external {
        collection.batchMint(address(this), 2);
    }

    function onERC721Received(address, address, uint256, bytes calldata) external returns (bytes4) {
        require(msg.sender == address(collection), "Unexpected collection");
        try collection.safeMint(address(this)) {
            revert("Nested mint unexpectedly succeeded");
        } catch (bytes memory reason) {
            nestedMintBlocked = true;
            if (reason.length >= 4) nestedError = bytes4(reason);
        }
        return IERC721Receiver.onERC721Received.selector;
    }
}
