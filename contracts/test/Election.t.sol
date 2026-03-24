// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {Election} from "../src/Election.sol";

contract ElectionTest is Test {
    bytes32 private constant VOTE_AUTHORIZATION_TYPEHASH =
        keccak256(
            "VoteAuthorization(bytes32 nifHash,uint256 candidateIndex,address voter,uint256 expiry)"
        );

    uint256 private constant BACKEND_PRIVATE_KEY = 0xA11CE;

    Election public election;
    address public backendSigner;
    address public voter;
    bytes32 public nifHash;

    function setUp() public {
        backendSigner = vm.addr(BACKEND_PRIVATE_KEY);
        voter = address(0xBEEF);
        nifHash = keccak256("123456789");

        election = new Election(backendSigner);
    }

    function testVoteWithValidAuthorization() public {
        uint256 expiry = block.timestamp + 5 minutes;
        bytes memory backendSig = _signVoteAuthorization(
            nifHash,
            0,
            voter,
            expiry
        );

        vm.prank(voter);
        election.vote(nifHash, 0, expiry, backendSig);

        Election.Candidate[] memory candidates = election.getCandidates();
        assertEq(candidates[0].voteCount, 1);
        assertTrue(election.hasVoted(nifHash));
    }

    function testVoteRevertsWhenCandidateChanges() public {
        uint256 expiry = block.timestamp + 5 minutes;
        bytes memory backendSig = _signVoteAuthorization(
            nifHash,
            0,
            voter,
            expiry
        );

        vm.prank(voter);
        vm.expectRevert("Invalid backend signature");
        election.vote(nifHash, 1, expiry, backendSig);
    }

    function testVoteRevertsWhenCallerChanges() public {
        uint256 expiry = block.timestamp + 5 minutes;
        bytes memory backendSig = _signVoteAuthorization(
            nifHash,
            0,
            voter,
            expiry
        );

        vm.prank(address(0xCAFE));
        vm.expectRevert("Invalid backend signature");
        election.vote(nifHash, 0, expiry, backendSig);
    }

    function testVoteRevertsWhenAuthorizationExpires() public {
        uint256 expiry = block.timestamp + 1;
        bytes memory backendSig = _signVoteAuthorization(
            nifHash,
            0,
            voter,
            expiry
        );

        vm.warp(expiry + 1);

        vm.prank(voter);
        vm.expectRevert("Authorization expired");
        election.vote(nifHash, 0, expiry, backendSig);
    }

    function testVoteRevertsOnSecondVote() public {
        uint256 expiry = block.timestamp + 5 minutes;
        bytes memory backendSig = _signVoteAuthorization(
            nifHash,
            0,
            voter,
            expiry
        );

        vm.startPrank(voter);
        election.vote(nifHash, 0, expiry, backendSig);

        vm.expectRevert("Already voted");
        election.vote(nifHash, 0, expiry, backendSig);
        vm.stopPrank();
    }

    function _signVoteAuthorization(
        bytes32 voterNifHash,
        uint256 candidateIndex,
        address authorizedVoter,
        uint256 expiry
    ) internal view returns (bytes memory) {
        bytes32 structHash = keccak256(
            abi.encode(
                VOTE_AUTHORIZATION_TYPEHASH,
                voterNifHash,
                candidateIndex,
                authorizedVoter,
                expiry
            )
        );
        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", election.DOMAIN_SEPARATOR(), structHash)
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(
            BACKEND_PRIVATE_KEY,
            digest
        );

        return abi.encodePacked(r, s, v);
    }
}
