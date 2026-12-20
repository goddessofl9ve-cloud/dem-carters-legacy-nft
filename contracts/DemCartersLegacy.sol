// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Candidate for a new deployment only. Does not change any existing deployed contract.
contract DemCartersLegacy is ERC721, ERC721Royalty, Ownable, ReentrancyGuard {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 500;
    uint96 public constant ROYALTY_BPS = 800;
    address public immutable TRUST_ADDRESS;
    uint256 public totalMinted;
    string private _metadataBaseURI;

    error InvalidRoyaltyReceiver();
    error InvalidBaseURI();
    error InvalidQuantity();
    error SupplyExceeded();

    constructor(address initialOwner, address royaltyReceiver, string memory metadataBaseURI)
        ERC721("DEM CARTER'S PLACE - Built Different Legacy", "DCP")
        Ownable(initialOwner)
    {
        if (royaltyReceiver == address(0)) revert InvalidRoyaltyReceiver();
        if (!_validBaseURI(bytes(metadataBaseURI))) revert InvalidBaseURI();
        TRUST_ADDRESS = royaltyReceiver;
        _metadataBaseURI = metadataBaseURI;
        _setDefaultRoyalty(royaltyReceiver, ROYALTY_BPS);
    }

    // Basic on-chain guard; off-chain preflight must still verify the actual
    // public metadata and artwork before any separately authorized deployment.
    function _validBaseURI(bytes memory uri) private pure returns (bool) {
        bytes memory httpsPrefix = bytes("https://");
        bytes memory ipfsPrefix = bytes("ipfs://");
        uint256 prefixLength;
        if (_startsWith(uri, httpsPrefix)) prefixLength = httpsPrefix.length;
        else if (_startsWith(uri, ipfsPrefix)) prefixLength = ipfsPrefix.length;
        else return false;
        if (uri.length <= prefixLength + 1 || uri[prefixLength] == bytes1("/") ||
            uri[uri.length - 1] != bytes1("/")) return false;
        bool inAuthority = true;
        for (uint256 i = prefixLength; i < uri.length; ++i) {
            uint8 c = uint8(uri[i]);
            if (c == 47) inAuthority = false;
            if (inAuthority && c == 64) return false; // Reject userinfo in the authority.
            if (c <= 32 || c == 127 || c == 35 || c == 63 || c == 92) return false;
        }
        return true;
    }

    function _startsWith(bytes memory value, bytes memory prefix) private pure returns (bool) {
        if (value.length < prefix.length) return false;
        for (uint256 i = 0; i < prefix.length; ++i) {
            if (value[i] != prefix[i]) return false;
        }
        return true;
    }

    function remainingSupply() external view returns (uint256) {
        return MAX_SUPPLY - totalMinted;
    }

    function safeMint(address to) external onlyOwner nonReentrant returns (uint256 tokenId) {
        if (totalMinted >= MAX_SUPPLY) revert SupplyExceeded();
        tokenId = totalMinted++;
        _safeMint(to, tokenId);
    }

    function batchMint(address to, uint256 quantity) external onlyOwner nonReentrant {
        if (quantity == 0) revert InvalidQuantity();
        if (quantity > MAX_SUPPLY - totalMinted) revert SupplyExceeded();
        for (uint256 i = 0; i < quantity; i++) {
            if (totalMinted >= MAX_SUPPLY) revert SupplyExceeded();
            uint256 tokenId = totalMinted++;
            _safeMint(to, tokenId);
        }
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(_metadataBaseURI, tokenId.toString(), ".json");
    }

    function supportsInterface(bytes4 interfaceId) public view
        override(ERC721, ERC721Royalty) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
