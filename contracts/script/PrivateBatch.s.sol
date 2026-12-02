pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {PrivateBatch} from "../src/PrivateBatch.sol";

contract PrivateBatchScript is Script {
    error UnsupportedChain(uint256 chainId);

    function run() public returns (PrivateBatch privateBatch) {
        if (block.chainid != 9800 && block.chainid != 31337) {
            revert UnsupportedChain(block.chainid);
        }

        vm.startBroadcast();
        privateBatch = new PrivateBatch();
        vm.stopBroadcast();
    }
}
