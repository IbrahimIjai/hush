import { useState } from "react"
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { BatchStatusBadge } from "@/components/BatchStatusBadge"
import { PageHeader } from "@/components/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { batches } from "@/features/batches/data"

export function BatchDetailPage() {
  const { batchId } = useParams()
  const batch = batches.find((item) => item.id === batchId)
  const [side, setSide] = useState("buy")

  if (!batch) {
    return (
      <div className="page-container">
        <PageHeader
          title="Batch not found"
          description="This batch is not available in the current preview."
          action={
            <Button asChild variant="outline">
              <Link to="/batches">
                <ArrowLeft aria-hidden="true" />
                Back to batches
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="page-container">
      <PageHeader
        eyebrow={`Batch #${batch.id}`}
        title={batch.pair}
        description="Place a sealed order. Its details remain private until the batch deadline."
        action={<BatchStatusBadge status={batch.status} />}
      />

      <div className="detail-grid">
        <Card className="order-form-card">
          <CardHeader>
            <CardTitle>Place an order</CardTitle>
            <CardDescription>Your order is sealed client-side before submission.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={side} onValueChange={setSide}>
              <TabsList className="order-side-tabs">
                <TabsTrigger value="buy">Buy QOR</TabsTrigger>
                <TabsTrigger value="sell">Sell QOR</TabsTrigger>
              </TabsList>
              <TabsContent value={side}>
                <form className="order-form">
                  <div className="form-field">
                    <Label htmlFor="order-amount">Amount</Label>
                    <div className="input-with-suffix">
                      <Input id="order-amount" inputMode="decimal" placeholder="0.00" />
                      <span>QOR</span>
                    </div>
                  </div>
                  <div className="form-field">
                    <Label htmlFor="limit-price">Limit price</Label>
                    <div className="input-with-suffix">
                      <Input id="limit-price" inputMode="decimal" placeholder="0.00" />
                      <span>USDC</span>
                    </div>
                  </div>
                  <Alert>
                    <LockKeyhole aria-hidden="true" />
                    <AlertTitle>Order details stay sealed</AlertTitle>
                    <AlertDescription>
                      The order is encrypted using QoreSeal and bound to this batch.
                    </AlertDescription>
                  </Alert>
                  <Button className="submit-order" type="button" disabled>
                    Connect wallet to continue
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="batch-summary-card">
          <CardHeader>
            <CardTitle>Batch overview</CardTitle>
            <CardDescription>Public metadata only. Individual orders are hidden.</CardDescription>
          </CardHeader>
          <CardContent className="summary-content">
            <div><span>Batch</span><strong>#{batch.id}</strong></div>
            <div><span>Orders</span><strong>{batch.orderCount}</strong></div>
            <div><span>Indicative volume</span><strong>{batch.volume}</strong></div>
            <div><span>Limit range</span><strong>{batch.priceRange}</strong></div>
            <Separator />
            <div className="summary-security">
              <ShieldCheck aria-hidden="true" />
              <span>Post-quantum key verification</span>
              <strong>Required</strong>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
