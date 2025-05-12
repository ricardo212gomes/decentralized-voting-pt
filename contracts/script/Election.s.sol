// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script, console} from "forge-std/Script.sol";
import {Election} from "../src/Election.sol";

contract ElectionScript is Script {
    Election public election;

    function setUp() public {}

    function run() public {
        vm.broadcast();
        address backendSigner = 0xC0914a9D21D3EC5B40908060227B3024394D3dfD;
        election = new Election(backendSigner);
    }
}
