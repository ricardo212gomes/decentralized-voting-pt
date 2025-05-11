// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

contract Election {
    uint256 public number;

    // Backend signer address (hardcoded here for simplicity)
    address public immutable backendSigner;

    constructor(address _backendSigner) {
        backendSigner = _backendSigner;
    }

    function setNumber(uint256 newNumber) public {
        number = newNumber;
    }

    function increment(bytes memory backendSig) public {
        // 1. Recreate the signed message hash
        bytes32 messageHash = keccak256(abi.encodePacked(msg.sender, "increment"));
        bytes32 ethSignedMessageHash = toEthSignedMessageHash(messageHash);

        // 2. Recover signer address
        address signer = recoverSigner(ethSignedMessageHash, backendSig);

        require(signer == backendSigner, "Invalid backend signature");

        number++;
    }

    // ============ Helper methods for ECDSA ============

    function toEthSignedMessageHash(bytes32 hash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", hash));
    }

    function recoverSigner(bytes32 ethSignedMessageHash, bytes memory signature) internal pure returns (address) {
        require(signature.length == 65, "Invalid signature length");

        bytes32 r;
        bytes32 s;
        uint8 v;

        assembly {
            r := mload(add(signature, 32))
            s := mload(add(signature, 64))
            v := byte(0, mload(add(signature, 96)))
        }

        return ecrecover(ethSignedMessageHash, v, r, s);
    }
}
