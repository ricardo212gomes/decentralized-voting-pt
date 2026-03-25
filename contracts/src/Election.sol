// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import {ECDSA} from "openzeppelin-contracts/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "openzeppelin-contracts/contracts/utils/cryptography/EIP712.sol";

contract Election is EIP712 {
    bytes32 private constant VOTE_AUTHORIZATION_TYPEHASH =
        keccak256("VoteAuthorization(bytes32 nifHash,uint256 candidateIndex,address voter,uint256 expiry)");

    struct Candidate {
        string name;
        uint256 voteCount;
    }

    // ============ STORAGE ============
    mapping(bytes32 => bool) public hasVoted;
    Candidate[] private candidates;
    uint256 public blankVoteCount;
    uint256 public immutable deadline;

    address public immutable backendSigner;

    // ============ EVENTS ============
    event Voted(bytes32 indexed nifHash, uint256 indexed candidateIndex);

    // ============ CONSTRUCTOR ============
    constructor(address _backendSigner) EIP712("Election", "1") {
        backendSigner = _backendSigner;

        // June 24, 2026 23:59:59 UTC
        deadline = 1782345599;

        candidates.push(Candidate("PSD", 0));

        candidates.push(Candidate("PS", 0));

        candidates.push(Candidate("CHEGA", 0));

        candidates.push(Candidate("IL", 0));

        candidates.push(Candidate("BE", 0));

        candidates.push(Candidate("PCP", 0));
    }

    // ============ VIEW FUNCTIONS ============
    function getCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    function getBlankVotes() external view returns (uint256) {
        return blankVoteCount;
    }

    function canVote(bytes32 nifHash) external view returns (bool) {
        return !hasVoted[nifHash] && block.timestamp <= deadline;
    }

    function DOMAIN_SEPARATOR() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    // ============ VOTING LOGIC ============
    /**
     * @param nifHash Hash do NIF do votante
     * @param candidateIndex Índice do candidato ou type(uint256).max para voto em branco
     * @param expiry Timestamp limite para usar a autorização do backend
     * @param backendSig Assinatura EIP-712 do backend sobre os dados do voto
     */
    function vote(bytes32 nifHash, uint256 candidateIndex, uint256 expiry, bytes memory backendSig) external {
        require(block.timestamp <= deadline, "Voting ended");
        require(block.timestamp <= expiry, "Authorization expired");
        require(!hasVoted[nifHash], "Already voted");

        // ----- Verifica assinatura do backend -----
        bytes32 structHash =
            keccak256(abi.encode(VOTE_AUTHORIZATION_TYPEHASH, nifHash, candidateIndex, msg.sender, expiry));
        bytes32 digest = _hashTypedDataV4(structHash);
        address signer = ECDSA.recover(digest, backendSig);
        require(signer == backendSigner, "Invalid backend signature");

        // ----- Marca voto -----
        hasVoted[nifHash] = true;

        if (candidateIndex == type(uint256).max) {
            unchecked {
                blankVoteCount++;
            }
        } else {
            require(candidateIndex < candidates.length, "Invalid candidate");
            unchecked {
                candidates[candidateIndex].voteCount++;
            }
        }

        emit Voted(nifHash, candidateIndex);
    }
}
