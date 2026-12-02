import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { getAddress, parseAbiItem, parseEventLogs, type Address, type Hex } from "viem"
import { reader } from "@hush/seal/live"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const event = parseAbiItem("event BatchSettled(uint256 indexed batchId, uint128 price, uint256 volume)")
const pageSize = 500n
type Trade = { id: bigint; price: bigint; lots: bigint; block: bigint; hash: Hex }
type Deployment = { address: Address; block: bigint; recordedClearing?: Hex }

export function RecentTradesPage() {
  const [trades, setTrades] = useState<Trade[]>([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState("")
  const [more, setMore] = useState(false)
  const [head, setHead] = useState<bigint>()
  const deployment = useRef<Deployment | undefined>(undefined)
  const oldest = useRef<bigint | undefined>(undefined)
  const newest = useRef<bigint | undefined>(undefined)
  const loading = useRef(false)
  const mounted = useRef(false)

  const load = useCallback(async (older = false) => {
    if (loading.current) return
    loading.current = true
    setBusy(true)
    try {
      if (!deployment.current) {
        const response = await fetch("/diana.json", { cache: "no-store" })
        if (!response.ok) throw new Error("Deployment details unavailable")
        const config = await response.json()
        const receipt = await reader.getTransactionReceipt({ hash: config.hash })
        const address = getAddress(config.address)
        if (receipt.status !== "success" || receipt.contractAddress?.toLowerCase() !== address.toLowerCase())
          throw new Error("Deployment receipt mismatch")
        deployment.current = { address, block: receipt.blockNumber, recordedClearing: config.recordedClearing }
      }
      const { address, block, recordedClearing } = deployment.current
      const tip = await reader.getBlockNumber({ cacheTime: 0 })
      const end = older && oldest.current !== undefined ? oldest.current - 1n : tip
      let start = newest.current !== undefined && !older ? newest.current + 1n : end - pageSize + 1n
      if (start < block) start = block
      const found: Trade[] = []
      // Keep the recorded auction discoverable after it ages out of the recent block range.
      if (newest.current === undefined && recordedClearing) {
        const receipt = await reader.getTransactionReceipt({ hash: recordedClearing })
        if (receipt.status === "success" && receipt.blockNumber < start) {
          const logs = parseEventLogs({ abi: [event], logs: receipt.logs.filter(log => getAddress(log.address) === address) })
          for (const log of logs) {
            const { batchId, price, volume } = log.args
            if (volume > 0n) found.push({ id: batchId, price, lots: volume, block: receipt.blockNumber, hash: receipt.transactionHash })
          }
        }
      }
      for (let cursor = start; cursor <= end; cursor += pageSize) {
        const stop = cursor + pageSize - 1n
        const logs = await reader.getLogs({ address, event, strict: true, fromBlock: cursor, toBlock: stop < end ? stop : end })
        for (const log of logs) {
          const { batchId, price, volume } = log.args
          if (volume > 0n) found.push({ id: batchId, price, lots: volume, block: log.blockNumber, hash: log.transactionHash })
        }
      }
      if (!mounted.current) return
      setTrades(previous => {
        const unique = new Map(previous.map(row => [row.id, row]))
        for (const row of found) unique.set(row.id, row)
        return [...unique.values()].sort((a, b) => a.block === b.block ? Number(b.id - a.id) : Number(b.block - a.block))
      })
      if (oldest.current === undefined || older) oldest.current = start
      if (!older) newest.current = tip
      setMore(oldest.current > block)
      setHead(tip)
      setError("")
    } catch {
      if (mounted.current) setError("Couldn’t read Diana’s trade history. Refresh to retry.")
    } finally {
      loading.current = false
      if (mounted.current) setBusy(false)
    }
  }, [])
  useEffect(() => {
    mounted.current = true
    void load()
    const timer = setInterval(() => void load(), 12000)
    return () => { mounted.current = false; clearInterval(timer) }
  }, [load])

  return <div className="page-container">
    <PageHeader eyebrow="Diana testnet" title="Recent trades"
      description="Confirmed auction fills, grouped by batch. Quantity counts each matched demo lot once."
      action={<Button variant="outline" disabled={busy} onClick={() => void load()}>Refresh</Button>} />
    <Card><CardContent className="live-controls">
      {error && <p role="alert">{error}</p>}
      {head !== undefined && <small>Checked through block {head.toLocaleString()}</small>}
      <Table><TableHeader><TableRow>
        {["Batch", "Clearing price", "Matched lots", "Block", "Receipt"].map(title => <TableHead key={title}>{title}</TableHead>)}
      </TableRow></TableHeader><TableBody>
        {trades.map(row => <TableRow key={row.hash}>
          <TableCell><Link to={"/?batch=" + row.id}>#{String(row.id)}</Link></TableCell>
          <TableCell>{row.price.toLocaleString()} ticks</TableCell><TableCell>{row.lots.toLocaleString()}</TableCell>
          <TableCell>{row.block.toLocaleString()}</TableCell><TableCell><a href={"https://explore.qore.network/tx/" + row.hash} target="_blank" rel="noreferrer">View transaction ↗</a></TableCell>
        </TableRow>)}
      </TableBody></Table>
      {busy && <p role="status">Reading clearing receipts…</p>}
      {!busy && !error && !trades.length && <p>No matched lots in the blocks checked.</p>}
      {more && <Button variant="outline" disabled={busy} onClick={() => void load(true)}>Load older blocks</Button>}
    </CardContent></Card>
  </div>
}
