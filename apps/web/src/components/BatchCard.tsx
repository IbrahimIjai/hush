import { ArrowRight, Clock3, Layers3 } from "lucide-react"
import { Link } from "react-router-dom"
import { BatchStatusBadge } from "@/components/BatchStatusBadge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Batch } from "@/features/batches/types"

export function BatchCard({ batch }: { batch: Batch }) {
  return (
    <Card className="batch-card">
      <CardHeader className="batch-card-header">
        <div>
          <p className="card-kicker">Batch #{batch.id}</p>
          <CardTitle>{batch.pair}</CardTitle>
        </div>
        <BatchStatusBadge status={batch.status} />
      </CardHeader>
      <CardContent className="batch-card-content">
        <div className="batch-card-stat">
          <span>
            <Clock3 aria-hidden="true" />
            {batch.status === "open" ? "Closes in" : "Stage"}
          </span>
          <strong>{batch.closesIn}</strong>
        </div>
        <div className="batch-card-stat">
          <span>
            <Layers3 aria-hidden="true" />
            Sealed orders
          </span>
          <strong>{batch.orderCount}</strong>
        </div>
        <div className="batch-card-stat">
          <span>Indicative volume</span>
          <strong>{batch.volume}</strong>
        </div>
        <div className="batch-card-stat">
          <span>Limit range</span>
          <strong>{batch.priceRange}</strong>
        </div>
      </CardContent>
      <CardFooter className="batch-card-footer">
        <span>Opens {batch.opensAt}</span>
        <Button asChild size="sm" variant="ghost">
          <Link to={`/batches/${batch.id}`}>
            View batch
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
