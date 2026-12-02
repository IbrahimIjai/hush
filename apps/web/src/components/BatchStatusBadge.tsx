import { Badge } from "@/components/ui/badge"
import type { BatchStatus } from "@/features/batches/types"

const statusLabels: Record<BatchStatus, string> = {
  open: "Open",
  settling: "Revealing",
  settled: "Settled",
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  return (
    <Badge variant="outline" className={`batch-status batch-status-${status}`}>
      <span />
      {statusLabels[status]}
    </Badge>
  )
}
