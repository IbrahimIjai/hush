import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { getAddress, isAddress, type Address, type Hex } from "viem"
import { batchState, bidder, createBatch, openOwn, orderState, reader, reveal, settle, submit, type Bidder } from "@hush/seal/live"
import type { OrderSide } from "@hush/seal"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/PageHeader"

type Row = Awaited<ReturnType<typeof orderState>>
type Snapshot = { batch: Awaited<ReturnType<typeof batchState>>; rows: Row[]; time: bigint }
const short = (s: string) => s.slice(0, 10) + "…" + s.slice(-6)
export function LiveAuction() {
 const [params, setParams] = useSearchParams()
 const id = /^\d{1,20}$/.test(params.get("batch") ?? "") ? BigInt(params.get("batch")!) : 0n
 const [contract, setContract] = useState<Address>()
 const [wallet, setWallet] = useState<Bidder>()
 const [role, setRole] = useState("")
 const [state, setState] = useState<Snapshot>()
 const [side, setSide] = useState<OrderSide>("BUY")
 const [amount, setAmount] = useState("5")
 const [limit, setLimit] = useState("12")
 const [busy, setBusy] = useState("")
 const [error, setError] = useState("")
 const [network, setNetwork] = useState("")
 const [receipts, setReceipts] = useState<{label: string; hash: Hex}[]>([])
 const [opened, setOpened] = useState("")
 const [version, setVersion] = useState(0)
 const lock = useRef(false)
 useEffect(() => { fetch("/diana.json", {cache:"no-store"}).then(r => r.json()).then(d => {
   if (!isAddress(d.address)) throw new Error()
   setContract(getAddress(d.address))
 }).catch(() => setNetwork("Waiting for deployment. Run bun run diana:setup from the project root.")) }, [])
 useEffect(() => {
   setState(undefined)
   setOpened("")
 }, [id, contract, wallet])
 useEffect(() => {
   if (!contract || !id) return
   let alive = true
   let timer: ReturnType<typeof setTimeout>
   async function refresh() {
     try {
       const batch = await batchState(contract!, id)
       if (!batch[0]) throw new Error("Batch does not exist on Diana.")
       const rows = await Promise.all(Array.from({length:Number(batch[2])}, (_, i) => orderState(contract!, id, BigInt(i))))
       const time = (await reader.getBlock()).timestamp
       if (alive) { setState({batch, rows, time}); setNetwork("") }
     } catch (e) { if (alive) setNetwork(e instanceof Error ? e.message.slice(0,200) : "Diana read failed") }
     if (alive) timer = setTimeout(refresh, 3000)
   }
   void refresh()
   return () => { alive = false; clearTimeout(timer) }
 }, [contract, id, version, wallet])
 const phase = !state ? "Awaiting batch" : state.batch[3] ? "Cleared" : state.time < state.batch[0] ? "Bidding" : state.time < state.batch[1] ? "Reveal" : "Ready to clear"
 async function run(label: string, fn: () => Promise<void>) {
   if (lock.current) return
   lock.current = true; setBusy(label); setError("")
   try { await fn(); setVersion(n => n + 1) }
   catch (e) { setError(e instanceof Error ? e.message.split("Request Arguments:")[0].slice(0,420) : "Action failed") }
   finally { lock.current = false; setBusy("") }
 }
 function record(label: string, hash: Hex) { setReceipts(prev => [{ label, hash }, ...prev]) }
 const ready = !!contract && !!wallet && !busy
 const deadline = state && (phase === "Bidding" ? state.batch[0] : phase === "Reveal" ? state.batch[1] : undefined)
 return <div className="page-container live-auction">
  <PageHeader eyebrow="QoreChain Diana · chain 9800" title="Sealed batch auction" description="Submit a private limit order, reveal it with your registered key, and clear the batch at one price. All quantities are demo lots." />
  <div className="live-layout"><Card><CardHeader><CardTitle>Bidder desk</CardTitle></CardHeader><CardContent className="live-controls">
   <label>Demo wallet <Input type="file" accept=".json" disabled={!!busy} onChange={e => {
     const file = e.target.files?.[0]; if (!file) return
     void run("Loading wallet", async () => {
       const data = JSON.parse(await file.text())
       if (data.kind !== "hush-diana-demo" || typeof data.mnemonic !== "string") throw new Error("Choose a Hush .wallet.json file from .hush-demo/")
       const user = bidder(data.mnemonic); setWallet(user); setRole(data.role); setOpened("")
       if (data.role === "seller") { setSide("SELL"); setAmount("3"); setLimit("10") }
       else { setSide("BUY"); setAmount("5"); setLimit("12") }
     })
   }}/></label>
   <small>{wallet ? role + " · " + wallet.address : "Load one disposable Diana wallet. Signing and decryption happen in this tab."}</small>
   <Button disabled={!ready} onClick={() => void run("Creating batch", async () => {
     const result = await createBatch(wallet!, contract!); record("Batch created", result.hash); setParams({batch:String(result.id)})
   })}>Create 90s bidding + 90s reveal batch</Button>
   <label>View batch <Input type="number" min="1" value={id ? String(id) : ""} placeholder="Batch ID" onChange={e => setParams(e.target.value ? {batch:e.target.value}: {})}/></label>
   <label>Order side <select value={side} onChange={e => setSide(e.target.value as OrderSide)}><option value="BUY">Buy</option><option value="SELL">Sell</option></select></label>
   <label>Quantity in lots <Input value={amount} onChange={e => setAmount(e.target.value)} /></label>
   <label>Limit in ticks <Input value={limit} onChange={e => setLimit(e.target.value)} /></label>
   <Button disabled={!ready || phase !== "Bidding" || !!network} onClick={() => void run("Sealing and submitting", async () => {
     const r = await submit(wallet!,contract!,id,side,BigInt(amount),BigInt(limit)); record("Sealed order", r.transactionHash)
   })}>Seal and submit</Button>
   {busy && <p role="status">{busy}…</p>}{error && <p role="alert">{error}</p>}
  </CardContent></Card>
  <div className="live-controls"><Card><CardHeader><CardTitle>{id ? "Batch #" + id : "Batch activity"}</CardTitle></CardHeader><CardContent className="live-controls">
   {contract && <small>Contract · {contract}</small>}
   {network && <p role="status">{network}</p>}
   {state && <><strong>{phase}{deadline ? " · " + (deadline - state.time) + "s remaining" : ""}</strong>
     <span>{state.batch[2].toString()} submitted · {state.rows.filter(r=>r[3]).length} revealed</span>
     {state.batch[3] && <strong>Clearing price {String(state.batch[4])} ticks · {String(state.batch[5])} lots matched</strong>}
     {state.batch[3] && <Link to="/trades">View recent trades ↗</Link>}
     {state.rows.map((r,i) => <div key={i} className="live-order">
       <strong>Order {i + 1} · {r[3] ? (r[4] === 0 ? "Buy" : "Sell") + " " + r[5] + " @ " + r[6] : "Sealed"}</strong>
       <small title={r[1]}>Commitment {short(r[1])} · {(r[2].length - 2)/2} encrypted bytes</small>
       {state.batch[3] && <span>{String(r[7])} lots filled</span>}
       {wallet?.address === getAddress(r[0]) && !r[3] && phase === "Reveal" && <div className="live-actions">
       <Button variant="outline" disabled={!!busy} onClick={() => void run("Opening envelope",async () => { const o = await openOwn(wallet,contract!,id,BigInt(i)); setOpened("Order " + (i+1) + " · " + o.side + " " + o.amount + " @ " + o.limit + " · commitment verified") })}>Open privately</Button>
       <Button disabled={!!busy} onClick={() => void run("Signing reveal",async () => record("Signed reveal",(await reveal(wallet,contract!,id,BigInt(i))).transactionHash))}>Sign reveal</Button></div>}
     </div>)}
     {opened && <p>{opened}</p>}
     {phase === "Ready to clear" && <Button disabled={!ready} onClick={() => void run("Clearing batch",async () => record("Batch cleared",(await settle(wallet!,contract!,id)).transactionHash))}>Clear batch</Button>}
   </>}
   {!id && <p>Create a batch or enter an existing ID to see its orders and deadlines.</p>}
  </CardContent></Card>
  {receipts.length > 0 && <Card><CardHeader><CardTitle>Confirmed transactions</CardTitle></CardHeader><CardContent className="live-controls">
  {receipts.map(r=><a key={r.hash} href={"https://explore.qore.network/tx/" + r.hash} target="_blank" rel="noreferrer">{r.label} · {short(r.hash)} ↗</a>)}
  </CardContent></Card>}</div></div>
 </div>
}
