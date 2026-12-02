pragma solidity ^0.8.24;

interface IPQCVerify {
    function pqcVerify(bytes calldata pubkey, bytes calldata signature, bytes calldata message)
        external
        view
        returns (bool valid);
}

interface IPQCKeyStatus {
    function pqcKeyStatus(address account)
        external
        view
        returns (bool registered, uint8 algorithmId, bytes memory pubkey, bool possessionProven);
}

contract PrivateBatch {
    address public constant PQC_VERIFY = 0x0000000000000000000000000000000000000a01;
    address public constant PQC_KEY_STATUS = 0x0000000000000000000000000000000000000a02;
    bytes32 public constant CURVE_DOMAIN = keccak256("PrivateBatch:curve:v1");
    bytes32 public constant REVEAL_DOMAIN = keccak256("PrivateBatch:reveal:v1");

    enum Side {
        BUY,
        SELL
    }

    enum BatchStatus {
        OPEN,
        SETTLED,
        CANCELLED
    }

    struct Batch {
        address operator;
        uint64 deadline;
        bytes32 curveCommitment;
        bytes32 curveHash;
        bytes curveSignature;
        bool curveVerified;
        uint256 orderCount;
        uint256 clearingPrice;
        BatchStatus status;
    }

    struct Order {
        address bidder;
        bytes ciphertext;
        bytes32 ciphertextHash;
        bytes32 commitment;
        uint256 escrow;
        bool revealed;
        bool settled;
        bool refunded;
        Side side;
        uint256 amount;
        uint256 limit;
    }

    uint256 public nextBatchId = 1;
    mapping(uint256 => Batch) public batches;
    mapping(uint256 => mapping(uint256 => Order)) public orders;

    event BatchCreated(uint256 indexed batchId, address indexed operator, uint64 deadline, bytes32 curveCommitment);
    event CurveCommitted(uint256 indexed batchId, address indexed operator, bytes32 curveHash);
    event OrderSubmitted(
        uint256 indexed batchId, uint256 indexed orderId, address indexed bidder, bytes32 commitment, uint256 escrow
    );
    event OrderRevealed(uint256 indexed batchId, uint256 indexed orderId, Side side, uint256 amount, uint256 limit);
    event BatchSettled(uint256 indexed batchId, uint256 clearingPrice, uint256 matchedVolume);
    event BatchCancelled(uint256 indexed batchId);
    event EscrowRefunded(uint256 indexed batchId, uint256 indexed orderId, address indexed bidder, uint256 amount);

    error InvalidDeadline();
    error BatchDoesNotExist();
    error BatchClosed();
    error BatchNotClosed();
    error BatchAlreadyFinal();
    error CurveNotCommitted();
    error InvalidCurveCommitment();
    error InvalidCommitment();
    error InvalidReveal();
    error AlreadyRevealed();
    error PqcInactive();
    error PqcKeyNotProven();
    error InvalidPqcSignature();
    error InvalidStatus();
    error TransferFailed();
    error InvalidAmount();

    modifier batchExists(uint256 batchId) {
        if (batchId == 0 || batchId >= nextBatchId) revert BatchDoesNotExist();
        _;
    }

    function createBatch(uint64 deadline, bytes32 curveCommitment) external returns (uint256 batchId) {
        batchId = _createBatch(deadline, curveCommitment);
    }

    function createBatch(uint64 deadline, bytes32 curveCommitment, bytes32 curveHash, bytes calldata curveSignature)
        external
        returns (uint256 batchId)
    {
        batchId = _createBatch(deadline, curveCommitment);
        commitCurve(batchId, curveHash, curveSignature);
    }

    function _createBatch(uint64 deadline, bytes32 curveCommitment) internal returns (uint256 batchId) {
        if (deadline <= block.timestamp) revert InvalidDeadline();
        if (curveCommitment == bytes32(0)) revert InvalidCurveCommitment();

        batchId = nextBatchId++;
        Batch storage batch = batches[batchId];
        batch.operator = msg.sender;
        batch.deadline = deadline;
        batch.curveCommitment = curveCommitment;
        batch.status = BatchStatus.OPEN;

        emit BatchCreated(batchId, msg.sender, deadline, curveCommitment);
    }

    function commitCurve(uint256 batchId, bytes32 curveHash, bytes calldata curveSignature)
        public
        batchExists(batchId)
    {
        Batch storage batch = batches[batchId];
        if (batch.status != BatchStatus.OPEN) revert BatchAlreadyFinal();
        if (msg.sender != batch.operator) revert InvalidStatus();
        if (batch.curveCommitment == bytes32(0) || curveHash == bytes32(0)) revert InvalidCurveCommitment();

        bytes memory pubkey = _provenPqcPublicKey(msg.sender);
        bytes memory message = abi.encode(CURVE_DOMAIN, block.chainid, batchId, batch.curveCommitment, curveHash);
        if (!_pqcVerify(pubkey, curveSignature, message)) revert InvalidPqcSignature();

        batch.curveHash = curveHash;
        batch.curveSignature = curveSignature;
        batch.curveVerified = true;
        emit CurveCommitted(batchId, msg.sender, curveHash);
    }

    function submitOrder(uint256 batchId, bytes calldata ciphertext, bytes32 commitment)
        external
        payable
        batchExists(batchId)
        returns (uint256 orderId)
    {
        Batch storage batch = batches[batchId];
        if (batch.status != BatchStatus.OPEN) revert BatchAlreadyFinal();
        if (block.timestamp >= batch.deadline) revert BatchClosed();
        if (!batch.curveVerified) revert CurveNotCommitted();
        if (commitment == bytes32(0) || ciphertext.length == 0) revert InvalidCommitment();

        orderId = batch.orderCount++;
        Order storage order = orders[batchId][orderId];
        order.bidder = msg.sender;
        order.ciphertext = ciphertext;
        order.commitment = commitment;
        order.escrow = msg.value;

        emit OrderSubmitted(batchId, orderId, msg.sender, commitment, msg.value);
    }

    function submitOrder(uint256 batchId, bytes32 ciphertextHash, bytes32 commitment)
        external
        payable
        batchExists(batchId)
        returns (uint256 orderId)
    {
        Batch storage batch = batches[batchId];
        if (batch.status != BatchStatus.OPEN) revert BatchAlreadyFinal();
        if (block.timestamp >= batch.deadline) revert BatchClosed();
        if (!batch.curveVerified) revert CurveNotCommitted();
        if (commitment == bytes32(0) || ciphertextHash == bytes32(0)) revert InvalidCommitment();

        orderId = batch.orderCount++;
        Order storage order = orders[batchId][orderId];
        order.bidder = msg.sender;
        order.ciphertextHash = ciphertextHash;
        order.commitment = commitment;
        order.escrow = msg.value;

        emit OrderSubmitted(batchId, orderId, msg.sender, commitment, msg.value);
    }

    function revealOrder(
        uint256 batchId,
        uint256 orderId,
        Side side,
        uint256 amount,
        uint256 limit,
        bytes32 salt,
        bytes calldata signature
    ) external batchExists(batchId) {
        _revealOrder(batchId, orderId, side, amount, limit, salt, signature);
    }

    function _revealOrder(
        uint256 batchId,
        uint256 orderId,
        Side side,
        uint256 amount,
        uint256 limit,
        bytes32 salt,
        bytes calldata signature
    ) internal {
        Batch storage batch = batches[batchId];
        if (batch.status != BatchStatus.OPEN) revert BatchAlreadyFinal();
        if (block.timestamp < batch.deadline) revert BatchClosed();
        if (amount == 0) revert InvalidAmount();

        Order storage order = orders[batchId][orderId];
        if (order.bidder == address(0)) revert InvalidReveal();
        if (order.revealed) revert AlreadyRevealed();

        bytes32 expected = keccak256(abi.encode(batchId, orderId, uint8(side), amount, limit, salt, order.bidder));
        if (expected != order.commitment) revert InvalidCommitment();

        bytes memory pubkey = _provenPqcPublicKey(order.bidder);
        bytes memory message =
            abi.encode(REVEAL_DOMAIN, block.chainid, batchId, orderId, uint8(side), amount, limit, salt, order.bidder);
        if (!_pqcVerify(pubkey, signature, message)) revert InvalidPqcSignature();

        order.revealed = true;
        order.side = side;
        order.amount = amount;
        order.limit = limit;
        emit OrderRevealed(batchId, orderId, side, amount, limit);
    }

    function settleBatch(uint256 batchId)
        external
        batchExists(batchId)
        returns (uint256 clearingPrice, uint256 matchedVolume)
    {
        Batch storage batch = batches[batchId];
        if (batch.status != BatchStatus.OPEN) revert BatchAlreadyFinal();
        if (block.timestamp < batch.deadline) revert BatchNotClosed();
        if (!batch.curveVerified) revert CurveNotCommitted();

        (clearingPrice, matchedVolume) = calculateClearingPrice(batchId);
        batch.clearingPrice = clearingPrice;
        batch.status = BatchStatus.SETTLED;

        uint256[] memory buyRemaining = new uint256[](batch.orderCount);
        uint256[] memory sellRemaining = new uint256[](batch.orderCount);

        for (uint256 i = 0; i < batch.orderCount; i++) {
            Order storage order = orders[batchId][i];
            if (!order.revealed || order.settled) continue;
            if (order.side == Side.BUY) {
                if (order.limit >= clearingPrice) buyRemaining[i] = order.amount;
            } else {
                if (order.limit <= clearingPrice) sellRemaining[i] = order.amount;
            }
        }

        for (uint256 i = 0; i < batch.orderCount; i++) {
            if (buyRemaining[i] == 0) continue;

            Order storage buy = orders[batchId][i];
            for (uint256 j = 0; j < batch.orderCount && buyRemaining[i] != 0; j++) {
                if (sellRemaining[j] == 0) continue;

                Order storage sell = orders[batchId][j];
                uint256 matched = buyRemaining[i] < sellRemaining[j] ? buyRemaining[i] : sellRemaining[j];
                uint256 notional = matched * clearingPrice;
                if (buy.escrow < notional) {
                    uint256 affordable = buy.escrow / clearingPrice;
                    matched = affordable < matched ? affordable : matched;
                    notional = matched * clearingPrice;
                }
                if (matched == 0) break;

                buyRemaining[i] -= matched;
                sellRemaining[j] -= matched;
                buy.escrow -= notional;
                buy.settled = true;
                sell.settled = true;

                (bool sent,) = sell.bidder.call{value: notional}("");
                if (!sent) revert TransferFailed();
            }
        }

        for (uint256 i = 0; i < batch.orderCount; i++) {
            Order storage order = orders[batchId][i];
            if (order.revealed && order.side == Side.BUY && order.escrow != 0 && !order.refunded) {
                uint256 refund = order.escrow;
                order.escrow = 0;
                order.refunded = true;
                (bool sent,) = order.bidder.call{value: refund}("");
                if (!sent) revert TransferFailed();
                emit EscrowRefunded(batchId, i, order.bidder, refund);
            }
        }

        emit BatchSettled(batchId, clearingPrice, matchedVolume);
    }

    function calculateClearingPrice(uint256 batchId)
        public
        view
        batchExists(batchId)
        returns (uint256 clearingPrice, uint256 matchedVolume)
    {
        Batch storage batch = batches[batchId];
        uint256 bestVolume;
        uint256 bestPrice;

        for (uint256 i = 0; i < batch.orderCount; i++) {
            Order storage candidate = orders[batchId][i];
            if (!candidate.revealed) continue;
            if (candidate.side == Side.BUY) {
                (uint256 volume,) = _volumeAtPrice(batchId, candidate.limit);
                if (volume > bestVolume) {
                    bestVolume = volume;
                    bestPrice = candidate.limit;
                }
            }
        }

        if (bestVolume == 0) {
            for (uint256 i = 0; i < batch.orderCount; i++) {
                Order storage candidate = orders[batchId][i];
                if (!candidate.revealed || candidate.side != Side.SELL) continue;
                (uint256 volume,) = _volumeAtPrice(batchId, candidate.limit);
                if (volume > bestVolume) {
                    bestVolume = volume;
                    bestPrice = candidate.limit;
                }
            }
        }

        return (bestPrice, bestVolume);
    }

    function _volumeAtPrice(uint256 batchId, uint256 price) internal view returns (uint256 volume, uint256 sellVolume) {
        Batch storage batch = batches[batchId];
        uint256 buyVolume;
        sellVolume = 0;

        for (uint256 i = 0; i < batch.orderCount; i++) {
            Order storage order = orders[batchId][i];
            if (!order.revealed) continue;
            if (order.side == Side.BUY && order.limit >= price) {
                buyVolume += order.amount;
            } else if (order.side == Side.SELL && order.limit <= price) {
                sellVolume += order.amount;
            }
        }

        return (buyVolume < sellVolume ? buyVolume : sellVolume, sellVolume);
    }

    function cancelBatch(uint256 batchId) external batchExists(batchId) {
        Batch storage batch = batches[batchId];
        if (msg.sender != batch.operator) revert InvalidStatus();
        if (batch.status != BatchStatus.OPEN) revert BatchAlreadyFinal();

        batch.status = BatchStatus.CANCELLED;
        emit BatchCancelled(batchId);
    }

    function refundCancelledOrder(uint256 batchId, uint256 orderId) external batchExists(batchId) {
        Batch storage batch = batches[batchId];
        if (batch.status != BatchStatus.CANCELLED) revert InvalidStatus();

        Order storage order = orders[batchId][orderId];
        if (order.bidder != msg.sender) revert InvalidStatus();
        if (order.refunded) revert InvalidStatus();

        uint256 refund = order.escrow;
        order.escrow = 0;
        order.refunded = true;
        (bool sent,) = order.bidder.call{value: refund}("");
        if (!sent) revert TransferFailed();
        emit EscrowRefunded(batchId, orderId, order.bidder, refund);
    }

    function _provenPqcPublicKey(address account) internal view returns (bytes memory pubkey) {
        (bool ok, bytes memory ret) =
            PQC_KEY_STATUS.staticcall(abi.encodeWithSignature("pqcKeyStatus(address)", account));
        if (!ok || ret.length < 96) revert PqcInactive();

        bool registered;
        uint8 algorithmId;
        bool possessionProven;
        (registered, algorithmId, pubkey, possessionProven) = abi.decode(ret, (bool, uint8, bytes, bool));

        if (!registered || algorithmId != 1 || pubkey.length == 0) revert PqcKeyNotProven();
        if (!possessionProven) revert PqcKeyNotProven();
    }

    function _pqcVerify(bytes memory pubkey, bytes memory signature, bytes memory message)
        internal
        view
        returns (bool valid)
    {
        (bool ok, bytes memory ret) = PQC_VERIFY.staticcall(
            abi.encodeWithSignature("pqcVerify(bytes,bytes,bytes)", pubkey, signature, message)
        );
        if (!ok || ret.length != 32) revert PqcInactive();
        valid = abi.decode(ret, (bool));
    }

    receive() external payable {}
}
