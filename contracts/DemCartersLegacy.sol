// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/// @notice Candidate for a new deployment only. Does not change any existing deployed contract.
contract DemCartersLegacy is ERC721, ERC721Royalty, Ownable {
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
        bytes memory uri = bytes(metadataBaseURI);
        if (uri.length == 0 || uri[uri.length - 1] != bytes1("/")) revert InvalidBaseURI();
        TRUST_ADDRESS = royaltyReceiver;
        _metadataBaseURI = metadataBaseURI;
        _setDefaultRoyalty(royaltyReceiver, ROYALTY_BPS);
    }

    function remainingSupply() external view returns (uint256) {
        return MAX_SUPPLY - totalMinted;
    }

    function safeMint(address to) external onlyOwner returns (uint256 tokenId) {
        if (totalMinted >= MAX_SUPPLY) revert SupplyExceeded();
        tokenId = totalMinted++;
        _safeMint(to, tokenId);
    }

    function batchMint(address to, uint256 quantity) external onlyOwner {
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
