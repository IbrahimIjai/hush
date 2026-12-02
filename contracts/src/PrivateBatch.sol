// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IQorePQC} from "./IQorePQC.sol";

/// @notice Single-market price discovery in integer demo lots and ticks. No asset custody.
contract PrivateBatch {
    uint256 public constant MAX_ORDERS = 24;
    bytes32 public constant REVEAL_DOMAIN = keccak256("PrivateBatch:reveal:v2");
    IQorePQC private constant STATUS = IQorePQC(address(0x0a02));
    IQorePQC private constant VERIFY = IQorePQC(address(0x0a01));

    struct Batch {
        uint64 close;
        uint64 revealEnd;
        uint64 count;
        bool finalised;
        uint128 price;
        uint256 volume;
    }
    struct Order {
        address bidder;
        bytes32 commitment;
        bytes envelope;
        bool revealed;
        uint8 side;
        uint128 amount;
        uint128 limit;
        uint128 fill;
    }
    uint256 public nextBatchId = 1;
    mapping(uint256 => Batch) public batches;
    mapping(uint256 => mapping(uint256 => Order)) public orders;

    event BatchCreated(uint256 indexed batchId, uint64 close, uint64 revealEnd);
    event OrderSubmitted(uint256 indexed batchId, uint256 indexed orderId, address indexed bidder, bytes32 commitment);
    event OrderRevealed(uint256 indexed batchId, uint256 indexed orderId);
    event BatchSettled(uint256 indexed batchId, uint128 price, uint256 volume);

    function createBatch(uint64 close, uint64 revealEnd) external returns (uint256 id) {
        require(close > block.timestamp && revealEnd > close, "invalid windows");
        id = nextBatchId++;
        batches[id].close = close;
        batches[id].revealEnd = revealEnd;
        emit BatchCreated(id, close, revealEnd);
    }

    function submitOrder(uint256 id, bytes calldata envelope, bytes32 commitment) external returns (uint256 index) {
        Batch storage batch = batches[id];
        require(block.timestamp < batch.close, "bidding closed");
        require(batch.count < MAX_ORDERS && commitment != 0 && envelope.length > 0 && envelope.length <= 4096, "invalid order");
        index = batch.count++;
        Order storage order = orders[id][index];
        order.bidder = msg.sender;
        order.commitment = commitment;
        order.envelope = envelope;
        emit OrderSubmitted(id, index, msg.sender, commitment);
    }

    function revealOrder(uint256 id, uint256 index, uint8 side, uint128 amount, uint128 limit, bytes32 salt, bytes calldata signature) external {
        Batch storage batch = batches[id];
        require(block.timestamp >= batch.close && block.timestamp < batch.revealEnd, "outside reveal window");
        Order storage order = orders[id][index];
        require(index < batch.count && !order.revealed && side < 2 && amount > 0 && limit > 0, "invalid reveal");
        bytes32 commitment = keccak256(abi.encode(id, side, uint256(amount), uint256(limit), salt, order.bidder));
        require(commitment == order.commitment, "commitment mismatch");
        (bool registered, uint8 algorithm, bytes memory key, bool proven) = STATUS.pqcKeyStatus(order.bidder);
        require(registered && algorithm == 1 && proven && key.length == 2592, "unproven key");
        bytes memory message = abi.encode(REVEAL_DOMAIN, block.chainid, address(this), id, index, commitment);
        require(VERIFY.pqcVerify(key, signature, message), "invalid signature");
        order.revealed = true;
        order.side = side;
        order.amount = amount;
        order.limit = limit;
        emit OrderRevealed(id, index);
    }

    function settleBatch(uint256 id) external {
        Batch storage batch = batches[id];
        require(batch.close != 0 && block.timestamp >= batch.revealEnd && !batch.finalised, "cannot clear");
        // Among revealed limit ticks, choose the lowest tick that maximizes executable lots.
        for (uint256 i; i < batch.count; ++i) {
            Order storage candidate = orders[id][i];
            if (!candidate.revealed) continue;
            uint256 buys;
            uint256 sells;
            for (uint256 j; j < batch.count; ++j) {
                Order storage order = orders[id][j];
                if (!order.revealed) continue;
                if (order.side == 0 && order.limit >= candidate.limit) buys += order.amount;
                if (order.side == 1 && order.limit <= candidate.limit) sells += order.amount;
            }
            uint256 volume = buys < sells ? buys : sells;
            if (volume > batch.volume || (volume > 0 && volume == batch.volume && candidate.limit < batch.price)) {
                batch.volume = volume;
                batch.price = candidate.limit;
            }
        }
        uint256[2] memory remaining = [batch.volume, batch.volume];
        // Eligible orders on each side receive lots in submission order.
        for (uint256 i; i < batch.count; ++i) {
            Order storage order = orders[id][i];
            if (!order.revealed || (order.side == 0 ? order.limit < batch.price : order.limit > batch.price)) continue;
            uint128 fill = remaining[order.side] < order.amount ? uint128(remaining[order.side]) : order.amount;
            order.fill = fill;
            remaining[order.side] -= fill;
        }
        batch.finalised = true;
        emit BatchSettled(id, batch.price, batch.volume);
    }
}
