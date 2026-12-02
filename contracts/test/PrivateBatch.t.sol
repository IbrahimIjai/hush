// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {PrivateBatch} from "../src/PrivateBatch.sol";
import {IQorePQC} from "../src/IQorePQC.sol";

contract PrivateBatchTest is Test {
    PrivateBatch auction;
    uint256 id;
    uint64 close;
    address buyer = address(11);
    address seller = address(12);
    bytes32 salt = bytes32(uint256(42));

    function setUp() public {
        auction = new PrivateBatch();
        close = uint64(block.timestamp + 60);
        id = auction.createBatch(close, close + 60);
    }

    function submit(address who, uint8 side, uint128 amount, uint128 limit) internal returns (uint256) {
        bytes32 hash = keccak256(abi.encode(id, side, uint256(amount), uint256(limit), salt, who));
        vm.prank(who);
        return auction.submitOrder(id, bytes("envelope"), hash);
    }
    function open(uint256 i, uint8 side, uint128 amount, uint128 limit, bool valid) internal {
        (address who, bytes32 commitment,,,,,,) = auction.orders(id, i);
        bytes memory key = new bytes(2592);
        bytes memory message = abi.encode(auction.REVEAL_DOMAIN(), block.chainid, address(auction), id, i, commitment);
        bytes memory sig = hex"1234";
        vm.mockCall(address(0xa02), abi.encodeCall(IQorePQC.pqcKeyStatus, (who)), abi.encode(true, uint8(1), key, true));
        vm.mockCall(address(0xa01), abi.encodeCall(IQorePQC.pqcVerify, (key, sig, message)), abi.encode(valid));
        if (!valid) vm.expectRevert("invalid signature");
        auction.revealOrder(id, i, side, amount, limit, salt, sig);
    }
    function testClearsOnlyTimelyRevealsWithPartialFillAndLowTickTieBreak() public {
        submit(buyer, 0, 5, 12);
        submit(seller, 1, 3, 10);
        submit(buyer, 0, 4, 8);
        submit(seller, 1, 9, 1);
        vm.warp(close);
        open(0, 0, 5, 12, true);
        open(1, 1, 3, 10, true);
        open(2, 0, 4, 8, true);
        vm.expectRevert("cannot clear");
        auction.settleBatch(id);
        vm.warp(close + 60);
        auction.settleBatch(id);
        (,,,bool finalised,uint128 price,uint256 volume) = auction.batches(id);
        assertTrue(finalised);
        assertEq(price, 10);
        assertEq(volume, 3);
        for (uint256 i; i < 4; ++i) {
            (,,,,,,,uint128 fill) = auction.orders(id, i);
            assertEq(fill, i < 2 ? 3 : 0);
        }
        vm.expectRevert("cannot clear");
        auction.settleBatch(id);
    }
    function testDeadlineAndSignatureEnforcement() public {
        submit(buyer, 0, 2, 12);
        vm.expectRevert("outside reveal window");
        auction.revealOrder(id, 0, 0, 2, 12, salt, "");
        vm.warp(close);
        vm.expectRevert("bidding closed");
        auction.submitOrder(id, "env", salt);
        open(0, 0, 2, 12, false);
        vm.expectRevert("commitment mismatch");
        auction.revealOrder(id, 0, 1, 2, 12, salt, "");
        vm.warp(close + 60);
        vm.expectRevert("outside reveal window");
        auction.revealOrder(id, 0, 0, 2, 12, salt, "");
    }
    function testRejectsValueAndClearsEmptyBatch() public {
        (bool ok,) = address(auction).call{value: 1}(abi.encodeCall(auction.submitOrder, (id, bytes("env"), salt)));
        assertFalse(ok);
        vm.warp(close + 60);
        auction.settleBatch(id);
        (,,,,uint128 price,uint256 volume) = auction.batches(id);
        assertEq(price, 0);
        assertEq(volume, 0);
    }
}
