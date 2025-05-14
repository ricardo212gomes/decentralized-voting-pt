// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

contract Election {
    struct Participant {
        string name;
        uint256 voteCount;
    }

    address public immutable backendSigner;
    mapping(bytes32 => bool) public isWhitelisted;
    mapping(bytes32 => bool) public hasVoted;

    Participant[] private participants;

    constructor(address _backendSigner) {
        backendSigner = _backendSigner;

        // Set fixed participants
        participants.push(Participant("PSD", 0));
        participants.push(Participant("PS", 0));
        participants.push(Participant("CHEGA", 0));
        participants.push(Participant("IL", 0));
        participants.push(Participant("BE", 0));
        participants.push(Participant("PCP", 0));
    }

    function getParticipants() external view returns (Participant[] memory) {
        return participants;
    }

    // Only backend can whitelist a hashed email (via signed message)
    function addToWhitelist(bytes32 emailHash, bytes memory backendSig) public {
        bytes32 messageHash = keccak256(abi.encodePacked(emailHash, "whitelist"));
        bytes32 ethSignedMessageHash = toEthSignedMessageHash(messageHash);
        address signer = recoverSigner(ethSignedMessageHash, backendSig);

        require(signer == backendSigner, "Invalid backend signature");
        isWhitelisted[emailHash] = true;
    }

    // Vote only if email is whitelisted and hasn't voted before
    function vote(bytes32 emailHash, uint256 participantIndex) public {
        require(isWhitelisted[emailHash], "Not whitelisted");
        require(!hasVoted[emailHash], "Already voted");
        require(participantIndex < participants.length, "Invalid participant index");

        participants[participantIndex].voteCount += 1;
        hasVoted[emailHash] = true;
    }

    function isEmailWhitelisted(bytes32 emailHash) external view returns (bool) {
        return isWhitelisted[emailHash];
    }

    function canVote(bytes32 emailHash) public view returns (bool) {
        return isWhitelisted[emailHash] && !hasVoted[emailHash];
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
