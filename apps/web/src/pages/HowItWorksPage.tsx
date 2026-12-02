import { ArrowRight, FileKey2, Layers3, Scale, ShieldCheck } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

const steps = [
  {
    number: "01",
    title: "Seal your order",
    description:
      "The browser encrypts your order with QoreSeal using ML-KEM-1024. The batch purpose and bidder address are bound into the envelope.",
    icon: FileKey2,
    detail: "Only ciphertext and a hiding commitment are submitted.",
  },
  {
    number: "02",
    title: "Wait for the batch",
    description:
      "Orders stay sealed while the batch is open. The operator cannot inspect order details or change the committed clearing parameters.",
    icon: Layers3,
    detail: "The price curve is committed before the reveal phase.",
  },
  {
    number: "03",
    title: "Reveal with proof",
    description:
      "After the deadline, each revealed order must match its commitment and carry an ML-DSA-87 signature from a proven registered key.",
    icon: ShieldCheck,
    detail: "The QoreChain PQC precompiles verify keys and signatures.",
  },
  {
    number: "04",
    title: "Settle at one price",
    description:
      "The contract calculates a uniform clearing price and executes matched trades atomically, returning unused escrow.",
    icon: Scale,
    detail: "All eligible matched orders use the same clearing price.",
  },
]

export function HowItWorksPage() {
  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Protocol"
        title="How it works"
        description="A sealed-order flow that keeps trading intent private until a fair, verifiable batch settlement."
      />

      <div className="flow-list">
        {steps.map((step, index) => {
          const Icon = step.icon
          return (
            <Card className="flow-card" key={step.number}>
              <CardHeader className="flow-card-header">
                <span className="flow-number">{step.number}</span>
                <span className="flow-icon"><Icon aria-hidden="true" /></span>
                <CardTitle>{step.title}</CardTitle>
                {index < steps.length - 1 && <ArrowRight className="flow-arrow" aria-hidden="true" />}
              </CardHeader>
              <CardContent>
                <p>{step.description}</p>
                <Separator />
                <span className="flow-detail">{step.detail}</span>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
