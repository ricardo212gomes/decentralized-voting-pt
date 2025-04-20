// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {Election} from "../src/Election.sol";

contract ElectionScript is Script {
    Election public election;

    function setUp() public {}

    function run() public {
        vm.startBroadcast();

        election = new Election();

        vm.stopBroadcast();
    }
}
