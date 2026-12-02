import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { asks, bids, type DepthLevel } from "@/features/market/data"

function DepthRow({ level, side }: { level: DepthLevel; side: "ask" | "bid" }) {
  return (
    <div className={`depth-row depth-row-${side}`} role="row">
      <span className="depth-fill" style={{ width: `${level.depth}%` }} />
      <span className="depth-price">{level.price}</span>
      <span>{level.size}</span>
      <span>{level.total}</span>
    </div>
  )
}

export function OrderBook() {
  return (
    <Card className="market-panel order-book-panel">
      <CardHeader className="market-panel-header">
        <CardTitle>Order book</CardTitle>
        <span className="book-market">QOR / USDC</span>
      </CardHeader>
      <CardContent>
        <div className="depth-column-labels" role="row">
          <span>Price <small>(USDC)</small></span>
          <span>Size <small>(QOR)</small></span>
          <span>Total <small>(QOR)</small></span>
        </div>
        <div className="depth-rows" role="table" aria-label="Ask orders">
          {asks.map((level) => (
            <DepthRow key={level.price} level={level} side="ask" />
          ))}
        </div>
        <div className="book-mid-price">
          <strong>0.8740</strong>
          <span>Indicative mid price</span>
        </div>
        <div className="depth-rows" role="table" aria-label="Bid orders">
          {bids.map((level) => (
            <DepthRow key={level.price} level={level} side="bid" />
          ))}
        </div>
        <div className="book-spread">
          <span>Spread</span>
          <strong>0.0003</strong>
          <span>0.034%</span>
        </div>
      </CardContent>
    </Card>
  )
}
