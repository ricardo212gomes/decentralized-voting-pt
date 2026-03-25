// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import {Script, console2} from "forge-std/Script.sol";
import {Election} from "../src/Election.sol";

contract ElectionScript is Script {
    Election public election;

    function setUp() public {}

    function run() public {
        vm.startBroadcast();

        address backendSigner = vm.envOr("BACKEND_SIGNER_ADDRESS", address(0));
        if (backendSigner == address(0)) {
            (, address msgSender, ) = vm.readCallers();
            require(
                msgSender != address(0),
                "Use --private-key or set BACKEND_SIGNER_ADDRESS"
            );
            backendSigner = msgSender;
        }

        election = new Election(backendSigner);
        vm.stopBroadcast();

        console2.log("Election deployed at:", address(election));
        console2.log("Backend signer:", backendSigner);
        console2.log("Chain ID:", block.chainid);
    }
}
