pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {PrivateBatch} from "../src/PrivateBatch.sol";

contract PqcVerifyMock {
    function pqcVerify(bytes calldata, bytes calldata, bytes calldata) external pure returns (bool valid) {
        valid = true;
    }
}

contract PqcKeyStatusMock {
    function pqcKeyStatus(address)
        external
        pure
        returns (bool registered, uint8 algorithmId, bytes memory pubkey, bool possessionProven)
    {
        return (true, 1, hex"1234", true);
    }
}

contract PrivateBatchTest is Test {
    address internal constant PQC_VERIFY = 0x0000000000000000000000000000000000000a01;
    address internal constant PQC_KEY_STATUS = 0x0000000000000000000000000000000000000a02;

    PrivateBatch internal privateBatch;
    address internal operator = address(0xA11CE);
    address internal buyer = address(0xB0B);
    address internal seller = address(0x5E11E2);
    bytes internal pubkey = hex"1234";
    bytes internal signature = hex"5678";

    function setUp() public {
        privateBatch = new PrivateBatch();
        PqcVerifyMock verifyMock = new PqcVerifyMock();
        PqcKeyStatusMock statusMock = new PqcKeyStatusMock();
        vm.etch(PQC_VERIFY, address(verifyMock).code);
        vm.etch(PQC_KEY_STATUS, address(statusMock).code);
    }

    function mockPqc(address account) internal {
        vm.mockCall(
            PQC_KEY_STATUS,
            abi.encodeWithSignature("pqcKeyStatus(address)", account),
            abi.encode(true, uint8(1), pubkey, true)
        );
    }

    function mockPqcVerify(bytes memory pubkeyValue, bytes memory signatureValue, bytes memory message) internal {
        vm.mockCall(
            PQC_VERIFY,
            abi.encodeWithSignature("pqcVerify(bytes,bytes,bytes)", pubkeyValue, signatureValue, message),
            abi.encode(true)
        );
    }

    function testCreateUnsignedBatch() public {
        vm.prank(operator);
        uint256 batchId = privateBatch.createBatch(uint64(block.timestamp + 1 hours), keccak256("curve"));

        (address storedOperator, uint64 deadline, bytes32 commitment,,,,,,) = privateBatch.batches(batchId);
        assertEq(storedOperator, operator);
        assertEq(deadline, uint64(block.timestamp + 1 hours));
        assertEq(commitment, keccak256("curve"));
    }

    function testSignedCurveAllowsOrders() public {
        mockPqc(operator);
        vm.prank(operator);
        uint256 batchId = privateBatch.createBatch(
            uint64(block.timestamp + 1 hours), keccak256("curve"), keccak256("parameters"), signature
        );

        vm.warp(block.timestamp + 100);
        vm.deal(buyer, 10 ether);
        bytes32 commitment = keccak256("order");
        vm.prank(buyer);
        uint256 orderId = privateBatch.submitOrder{value: 1 ether}(batchId, bytes("ciphertext"), commitment);
        assertEq(orderId, 0);
    }

    function testCannotSubmitBeforeCurveCommitment() public {
        vm.prank(operator);
        uint256 batchId = privateBatch.createBatch(uint64(block.timestamp + 1 hours), keccak256("curve"));

        vm.deal(buyer, 1 ether);
        vm.prank(buyer);
        vm.expectRevert(PrivateBatch.CurveNotCommitted.selector);
        privateBatch.submitOrder{value: 1 ether}(batchId, bytes("ciphertext"), keccak256("order"));
    }

    function testRevealAndSettlement() public {
        mockPqc(operator);
        vm.prank(operator);
        uint256 batchId = privateBatch.createBatch(
            uint64(block.timestamp + 1 hours), keccak256("curve"), keccak256("parameters"), signature
        );

        bytes32 buySalt = bytes32(uint256(1));
        bytes32 buyCommitment =
            keccak256(abi.encode(batchId, uint256(0), uint8(PrivateBatch.Side.BUY), 2 ether, 100, buySalt, buyer));
        bytes32 sellSalt = bytes32(uint256(2));
        bytes32 sellCommitment =
            keccak256(abi.encode(batchId, uint256(1), uint8(PrivateBatch.Side.SELL), 1 ether, 80, sellSalt, seller));

        uint256 buyCommitOrder;
        uint256 sellCommitOrder;
        vm.deal(buyer, 10 ether);
        vm.prank(buyer);
        buyCommitOrder = privateBatch.submitOrder{value: 10 ether}(batchId, bytes("buyer-ciphertext-2"), buyCommitment);
        vm.prank(seller);
        sellCommitOrder = privateBatch.submitOrder(batchId, bytes("seller-ciphertext-2"), sellCommitment);

        vm.warp(block.timestamp + 2 hours);
        mockPqc(buyer);
        mockPqc(seller);

        privateBatch.revealOrder(batchId, buyCommitOrder, PrivateBatch.Side.BUY, 2 ether, 100, buySalt, signature);
        privateBatch.revealOrder(batchId, sellCommitOrder, PrivateBatch.Side.SELL, 1 ether, 80, sellSalt, signature);

        (uint256 clearingPrice, uint256 volume) = privateBatch.calculateClearingPrice(batchId);
        assertGt(clearingPrice, 0);
        assertEq(volume, 1 ether);

        privateBatch.settleBatch(batchId);
        (,,,,,,, uint256 storedClearingPrice,) = privateBatch.batches(batchId);
        assertEq(storedClearingPrice, clearingPrice);
    }

    function testCannotRevealBeforeDeadline() public {
        mockPqc(operator);
        vm.prank(operator);
        uint256 batchId = privateBatch.createBatch(
            uint64(block.timestamp + 1 hours), keccak256("curve"), keccak256("parameters"), signature
        );

        vm.prank(buyer);
        uint256 orderId = privateBatch.submitOrder(batchId, bytes("ciphertext"), keccak256("order"));

        vm.expectRevert(PrivateBatch.BatchClosed.selector);
        privateBatch.revealOrder(batchId, orderId, PrivateBatch.Side.BUY, 1 ether, 100, bytes32(uint256(1)), signature);
    }
}
