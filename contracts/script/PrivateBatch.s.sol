pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {PrivateBatch} from "../src/PrivateBatch.sol";

contract PrivateBatchScript is Script {
    function run() public returns (PrivateBatch privateBatch) {
        vm.startBroadcast();
        privateBatch = new PrivateBatch();
        vm.stopBroadcast();
    }
}
