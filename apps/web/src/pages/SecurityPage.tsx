import { AlertTriangle, Check, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const protections = [
  {
    title: "Sealed order confidentiality",
    description: "Order plaintext is encrypted client-side with QoreSeal before it is sent on-chain.",
    icon: LockKeyhole,
  },
  {
    title: "Post-quantum key requirement",
    description: "Settlement requires a registered ML-DSA-87 key with proof of possession.",
    icon: KeyRound,
  },
  {
    title: "Committed operator parameters",
    description: "The operator signs the curve commitment before accepting sealed orders.",
    icon: ShieldCheck,
  },
]

export function SecurityPage() {
  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Protocol safeguards"
        title="Security by design"
        description="Private Batch combines client-side sealing with on-chain verification. Review the current network scope and security boundaries."
        action={<Badge variant="outline" className="network-badge">Diana testnet</Badge>}
      />

      <Alert className="network-alert">
        <AlertTriangle aria-hidden="true" />
        <AlertTitle>Testnet deployment only</AlertTitle>
        <AlertDescription>
          PQC precompiles are required for settlement. The current contract is intended for QoreChain Diana (EVM chain ID 9800), not mainnet.
        </AlertDescription>
      </Alert>

      <div className="security-grid">
        {protections.map((protection) => {
          const Icon = protection.icon
          return (
            <Card className="security-card" key={protection.title}>
              <CardHeader>
                <span className="security-icon"><Icon aria-hidden="true" /></span>
                <CardTitle>{protection.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{protection.description}</p>
                <span className="verified-label"><Check aria-hidden="true" /> Enforced on-chain</span>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="precompile-card">
        <CardHeader>
          <CardTitle>QoreChain verification precompiles</CardTitle>
        </CardHeader>
        <CardContent className="precompile-list">
          <div>
            <span><code>0x…0A01</code> PQC Verify</span>
            <Badge variant="outline">ML-DSA-87</Badge>
          </div>
          <div>
            <span><code>0x…0A02</code> PQC Key Status</span>
            <Badge variant="outline">Proof of possession</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
