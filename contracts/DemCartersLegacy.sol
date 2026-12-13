// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/// @title DEM CARTER'S PLACE - Built Different Legacy
/// @notice ERC-721 collection with ERC-2981 royalty signaling.
contract DemCartersLegacy is ERC721, ERC721Royalty, Ownable {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 1000;
    uint256 public constant MAX_BATCH_SIZE = 50;
    uint96 public constant ROYALTY_BPS = 800; // 8% (ERC-2981 basis points)

    address public immutable TRUST_ADDRESS;
    string private _metadataBaseURI;
    uint256 public totalMinted;

    constructor(address royaltyReceiver, string memory metadataBaseURI)
        ERC721("DEM CARTER'S PLACE - Built Different Legacy", "DCP")
        Ownable(msg.sender)
    {
        require(royaltyReceiver != address(0), "Royalty receiver is zero");
        require(_isHttpsDirectoryURI(metadataBaseURI), "Metadata URI must be HTTPS directory");

        TRUST_ADDRESS = royaltyReceiver;
        _metadataBaseURI = metadataBaseURI;
        _setDefaultRoyalty(royaltyReceiver, ROYALTY_BPS);
    }

    function _isHttpsDirectoryURI(string memory uri) private pure returns (bool) {
        bytes memory value = bytes(uri);
        if (value.length < 10 || value[value.length - 1] != bytes1("/")) return false;
        if (
            value[0] != bytes1("h") ||
            value[1] != bytes1("t") ||
            value[2] != bytes1("t") ||
            value[3] != bytes1("p") ||
            value[4] != bytes1("s") ||
            value[5] != bytes1(":") ||
            value[6] != bytes1("/") ||
            value[7] != bytes1("/")
        ) return false;

        // Require a non-empty authority/host before the first path separator.
        bool hasHostCharacter = false;
        for (uint256 i = 8; i < value.length - 1; i++) {
            bytes1 character = value[i];
            if (character == bytes1("/")) break;
            if (
                character == bytes1("?") ||
                character == bytes1("#") ||
                character == bytes1(" ") ||
                character == bytes1("\\t") ||
                character == bytes1("\\n") ||
                character == bytes1("\\r")
            ) return false;
            hasHostCharacter = true;
        }
        if (!hasHostCharacter) return false;

        // Query strings, fragments, and whitespace are not valid in this base URI.
        for (uint256 i = 8; i < value.length; i++) {
            bytes1 character = value[i];
            if (
                character == bytes1("?") ||
                character == bytes1("#") ||
                character == bytes1(" ") ||
                character == bytes1("\\t") ||
                character == bytes1("\\n") ||
                character == bytes1("\\r")
            ) return false;
        }
        return true;
    }

    function safeMint(address to) external onlyOwner returns (uint256 tokenId) {
        require(to != address(0), "Recipient is zero");
        require(totalMinted < MAX_SUPPLY, "Maximum supply reached");

        tokenId = totalMinted;
        totalMinted += 1;
        _safeMint(to, tokenId);
    }

    function batchMint(address[] calldata recipients) external onlyOwner {
        uint256 quantity = recipients.length;
        require(quantity > 0, "No recipients");
        require(quantity <= MAX_BATCH_SIZE, "Batch too large");
        require(totalMinted + quantity <= MAX_SUPPLY, "Maximum supply exceeded");

        for (uint256 i = 0; i < quantity; i++) {
            address recipient = recipients[i];
            require(recipient != address(0), "Recipient is zero");
            uint256 tokenId = totalMinted;
            totalMinted += 1;
            _safeMint(recipient, tokenId);
        }
    }

    function remainingSupply() external view returns (uint256) {
        return MAX_SUPPLY - totalMinted;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return string.concat(_metadataBaseURI, tokenId.toString(), ".json");
    }

    function royaltyInfo(uint256 tokenId, uint256 salePrice)
        public
        view
        override
        returns (address, uint256)
    {
        return super.royaltyInfo(tokenId, salePrice);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Royalty)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
