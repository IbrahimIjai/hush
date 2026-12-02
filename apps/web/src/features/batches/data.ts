import type { Batch, UserOrder } from "./types"

export const batches: Batch[] = [
  {
    id: "024",
    pair: "QOR / USDC",
    status: "open",
    closesIn: "04:32",
    orderCount: 128,
    volume: "$84,200",
    priceRange: "$0.84 – $0.91",
    opensAt: "12:00 UTC",
  },
  {
    id: "023",
    pair: "QOR / USDC",
    status: "settling",
    closesIn: "Reveal period",
    orderCount: 96,
    volume: "$61,450",
    priceRange: "$0.82 – $0.89",
    opensAt: "11:30 UTC",
  },
  {
    id: "022",
    pair: "QOR / USDC",
    status: "settled",
    closesIn: "Complete",
    orderCount: 143,
    volume: "$92,180",
    priceRange: "$0.80 – $0.88",
    opensAt: "11:00 UTC",
  },
]

export const userOrders: UserOrder[] = [
  {
    id: "0x8c…1a4f",
    batchId: "024",
    pair: "QOR / USDC",
    side: "Buy",
    amount: "250 QOR",
    status: "Sealed",
    submittedAt: "12:04 UTC",
  },
  {
    id: "0x31…7be2",
    batchId: "023",
    pair: "QOR / USDC",
    side: "Sell",
    amount: "120 QOR",
    status: "Matched",
    submittedAt: "11:34 UTC",
  },
]
