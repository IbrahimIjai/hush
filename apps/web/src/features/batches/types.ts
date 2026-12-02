export type BatchStatus = "open" | "settling" | "settled"

export type Batch = {
  id: string
  pair: string
  status: BatchStatus
  closesIn: string
  orderCount: number
  volume: string
  priceRange: string
  opensAt: string
}

export type OrderSide = "Buy" | "Sell"

export type UserOrder = {
  id: string
  batchId: string
  pair: string
  side: OrderSide
  amount: string
  status: "Sealed" | "Matched" | "Unmatched"
  submittedAt: string
}
