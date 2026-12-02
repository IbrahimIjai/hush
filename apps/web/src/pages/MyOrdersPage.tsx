import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { userOrders } from "@/features/batches/data"

export function MyOrdersPage() {
  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Your activity"
        title="My orders"
        description="Track sealed orders and see their settlement status without exposing order details."
        action={
          <Button asChild variant="outline">
            <Link to="/batches">Browse batches</Link>
          </Button>
        }
      />

      <Card className="orders-card">
        <CardContent className="orders-table-wrap">
          <div className="table-caption">
            <div>
              <strong>Recent orders</strong>
              <span>Preview data</span>
            </div>
            <span>{userOrders.length} orders</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Side</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {userOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="order-id">{order.id}</TableCell>
                  <TableCell>{order.pair} · #{order.batchId}</TableCell>
                  <TableCell>
                    <span className={`side-label side-${order.side.toLowerCase()}`}>
                      {order.side}
                    </span>
                  </TableCell>
                  <TableCell>{order.amount}</TableCell>
                  <TableCell>
                    {order.status === "Sealed" ? (
                      <span className="order-status sealed">Sealed</span>
                    ) : (
                      <span className={`order-status ${order.status.toLowerCase()}`}>
                        {order.status}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{order.submittedAt}</TableCell>
                  <TableCell>
                    <Button asChild variant="ghost" size="icon-sm">
                      <Link to={`/batches/${order.batchId}`} aria-label={`View batch ${order.batchId}`}>
                        <ArrowUpRight aria-hidden="true" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
