import { useState } from "react"
import { ArrowUp, ChevronDown, Info, LockKeyhole } from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { OrderBook } from "@/components/market/OrderBook"
import { RecentTrades } from "@/components/market/RecentTrades"
import { marketStats } from "@/features/market/data"

export function TradingPage() {
  const [side, setSide] = useState("buy")
  const [orderType, setOrderType] = useState("limit")

  return (
    <div className="trading-page">
      <section className="market-overview">
        <div className="market-pair-row">
          <div className="market-pair">
            <div className="pair-symbol">
              <span className="pair-token pair-token-base">Q</span>
              <span className="pair-token pair-token-quote">U</span>
            </div>
            <div>
              <div className="pair-title">
                <h1>QOR / USDC</h1>
                <ChevronDown aria-hidden="true" />
              </div>
              <p>QoreChain Diana · Frequent batch auction</p>
            </div>
          </div>
          <div className="market-badges">
            <Badge variant="outline" className="preview-badge">Preview market data</Badge>
            <Badge variant="outline" className="auction-badge">
              <span />
              Batch #024 open
            </Badge>
          </div>
        </div>

        <div className="market-stats">
          <div className="market-last-price">
            <span>Indicative price</span>
            <strong>{marketStats.price}</strong>
            <em>Price is indicative until batch settlement</em>
          </div>
          <div>
            <span>24h change</span>
            <strong className="positive-value">{marketStats.change}</strong>
          </div>
          <div>
            <span>24h high</span>
            <strong>{marketStats.high}</strong>
          </div>
          <div>
            <span>24h low</span>
            <strong>{marketStats.low}</strong>
          </div>
          <div>
            <span>24h volume</span>
            <strong>{marketStats.volume}</strong>
          </div>
          <div className="batch-countdown-stat">
            <span>Batch closes in</span>
            <strong>{marketStats.closesIn}</strong>
          </div>
        </div>
      </section>

      <div className="market-notice">
        <Info aria-hidden="true" />
        <span>Illustrative market snapshot. Live order data and wallet trading are not connected yet.</span>
      </div>

      <section className="trading-workspace">
        <div className="market-data-column">
          <OrderBook />
          <RecentTrades />
        </div>

        <Card className="order-entry-card">
          <CardHeader className="order-entry-header">
            <div>
              <CardTitle>Place order</CardTitle>
              <p>Order details remain sealed until the batch closes.</p>
            </div>
            <LockKeyhole aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <Tabs value={side} onValueChange={setSide}>
              <TabsList className="order-side-tabs">
                <TabsTrigger value="buy">Buy QOR</TabsTrigger>
                <TabsTrigger value="sell">Sell QOR</TabsTrigger>
              </TabsList>
            </Tabs>

            <Tabs value={orderType} onValueChange={setOrderType}>
              <TabsList className="order-type-tabs">
                <TabsTrigger value="limit">Limit</TabsTrigger>
                <TabsTrigger value="market">Market</TabsTrigger>
              </TabsList>
            </Tabs>

            <form className="trading-form">
              {orderType === "limit" && (
                <div className="form-field">
                  <Label htmlFor="trade-limit-price">Limit price</Label>
                  <div className="trade-input-wrap">
                    <Input id="trade-limit-price" inputMode="decimal" placeholder="0.0000" />
                    <span>USDC</span>
                  </div>
                </div>
              )}
              <div className="form-field">
                <Label htmlFor="trade-amount">Amount</Label>
                <div className="trade-input-wrap">
                  <Input id="trade-amount" inputMode="decimal" placeholder="0.00" />
                  <span>QOR</span>
                </div>
              </div>
              <div className="form-field">
                <Label htmlFor="trade-total">Total</Label>
                <div className="trade-input-wrap">
                  <Input id="trade-total" placeholder="0.00" readOnly />
                  <span>USDC</span>
                </div>
              </div>
              <div className="available-balance">
                <span>Available</span>
                <span>Wallet not connected</span>
              </div>
              <Button
                className={`trade-submit trade-submit-${side}`}
                type="button"
                disabled
              >
                Connect wallet to {side}
              </Button>
            </form>

            <div className="sealed-order-note">
              <LockKeyhole aria-hidden="true" />
              <span>Encrypted locally with QoreSeal</span>
              <Badge variant="outline">ML-KEM-1024</Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="market-bottom">
        <div className="order-book-footer">
          <span>
            <ArrowUp aria-hidden="true" />
            Bids and asks are hidden on-chain until reveal.
          </span>
          <span>Indicative depth · Preview</span>
        </div>
        <div className="market-footer-links">
          <Button variant="link" asChild>
            <Link to="/how-it-works">How sealed trading works</Link>
          </Button>
          <Button variant="link" asChild>
            <Link to="/security">Security details</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
