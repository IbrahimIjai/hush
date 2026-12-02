import { ArrowDown, ArrowUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { recentTrades } from "@/features/market/data"

export function RecentTrades() {
  return (
    <Card className="market-panel recent-trades-panel">
      <CardHeader className="market-panel-header">
        <CardTitle>Recent trades</CardTitle>
        <span className="book-market">Preview</span>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Price (USDC)</TableHead>
              <TableHead>Amount (QOR)</TableHead>
              <TableHead className="trade-time-heading">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentTrades.map((trade) => (
              <TableRow key={`${trade.time}-${trade.price}`}>
                <TableCell className={`trade-price trade-price-${trade.side}`}>
                  {trade.side === "buy" ? (
                    <ArrowUp aria-label="Buy" />
                  ) : (
                    <ArrowDown aria-label="Sell" />
                  )}
                  {trade.price}
                </TableCell>
                <TableCell>{trade.amount}</TableCell>
                <TableCell className="trade-time">{trade.time}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
