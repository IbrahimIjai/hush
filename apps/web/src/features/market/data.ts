export type DepthLevel = {
  price: string
  size: string
  total: string
  depth: number
}

export type RecentTrade = {
  price: string
  amount: string
  time: string
  side: "buy" | "sell"
}

export const marketStats = {
  price: "$0.8740",
  change: "+2.46%",
  high: "$0.8970",
  low: "$0.8420",
  volume: "$168.6K",
  closesIn: "04:32",
}

export const asks: DepthLevel[] = [
  { price: "0.8762", size: "12,500", total: "43,200", depth: 100 },
  { price: "0.8758", size: "8,400", total: "30,700", depth: 82 },
  { price: "0.8751", size: "6,300", total: "22,300", depth: 68 },
  { price: "0.8746", size: "11,800", total: "16,000", depth: 49 },
  { price: "0.8742", size: "4,200", total: "4,200", depth: 24 },
]

export const bids: DepthLevel[] = [
  { price: "0.8739", size: "9,600", total: "9,600", depth: 33 },
  { price: "0.8735", size: "14,200", total: "23,800", depth: 56 },
  { price: "0.8732", size: "6,100", total: "29,900", depth: 69 },
  { price: "0.8728", size: "18,400", total: "48,300", depth: 87 },
  { price: "0.8724", size: "7,800", total: "56,100", depth: 100 },
]

export const recentTrades: RecentTrade[] = [
  { price: "0.8739", amount: "1,240", time: "12:04:32", side: "buy" },
  { price: "0.8737", amount: "860", time: "12:04:18", side: "sell" },
  { price: "0.8741", amount: "3,500", time: "12:03:54", side: "buy" },
  { price: "0.8738", amount: "920", time: "12:03:27", side: "sell" },
  { price: "0.8736", amount: "2,100", time: "12:03:06", side: "sell" },
]
