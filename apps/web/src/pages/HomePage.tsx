import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react"
import { Link } from "react-router-dom"
import { batches } from "@/features/batches/data"
import { BatchStatusBadge } from "@/components/BatchStatusBadge"

export function HomePage() {
  const currentBatch = batches[0]

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="live-pill">
            <span className="live-dot" />
            Batch #{currentBatch.id} is live
          </div>

          <h1>
            Trade privately.
            <span>Settle fairly.</span>
          </h1>

          <p className="hero-text">
            Sealed orders meet transparent settlement. Use post-quantum
            encryption to keep every trade hidden until the batch closes.
          </p>

          <div className="hero-actions">
            <Link className="primary-button" to="/batches">
              Explore batches
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="text-button" to="/how-it-works">
              View protocol
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>

          <div className="trust-row">
            <div className="trust-item">
              <ShieldCheck aria-hidden="true" />
              <span>
                <strong>QoreSeal</strong>
                ML-KEM-1024
              </span>
            </div>
            <div className="trust-divider" />
            <div className="trust-item">
              <Clock3 aria-hidden="true" />
              <span>
                <strong>Batch close</strong>
                {currentBatch.closesIn} remaining
              </span>
            </div>
          </div>
        </div>

        <div className="auction-stage">
          <div className="orb orb-one" />
          <div className="orb orb-two" />

          <div className="auction-card">
            <div className="auction-header">
              <div>
                <p>Current batch</p>
                <h2>#{currentBatch.id}</h2>
              </div>
              <BatchStatusBadge status={currentBatch.status} />
            </div>

            <div className="countdown">
              <div>
                <strong>{currentBatch.closesIn.split(":")[0]}</strong>
                <span>MIN</span>
              </div>
              <b>:</b>
              <div>
                <strong>{currentBatch.closesIn.split(":")[1]}</strong>
                <span>SEC</span>
              </div>
            </div>

            <div className="batch-details">
              <div>
                <span>Sealed orders</span>
                <strong>{currentBatch.orderCount}</strong>
              </div>
              <div>
                <span>Indicative volume</span>
                <strong>{currentBatch.volume}</strong>
              </div>
            </div>

            <div className="privacy-meter">
              <div className="privacy-meter-label">
                <span>Batch privacy</span>
                <strong>Encrypted</strong>
              </div>
              <div className="meter-track">
                <span />
              </div>
            </div>
          </div>

          <div className="floating-card floating-left">
            <span className="floating-icon">
              <LockKeyhole aria-hidden="true" />
            </span>
            <span>
              <small>Order status</small>
              <strong>Sealed</strong>
            </span>
          </div>

          <div className="floating-card floating-right">
            <span className="floating-icon shield-icon">
              <ShieldCheck aria-hidden="true" />
            </span>
            <span>
              <small>Key proof</small>
              <strong>Verified</strong>
            </span>
          </div>
        </div>
      </section>

      <section className="protocol-strip">
        <div>
          <span>01</span>
          <strong>Seal</strong>
          <p>Your order is encrypted in your browser.</p>
        </div>
        <div>
          <span>02</span>
          <strong>Batch</strong>
          <p>Orders remain hidden until the deadline.</p>
        </div>
        <div>
          <span>03</span>
          <strong>Settle</strong>
          <p>A fair clearing price settles every match.</p>
        </div>
      </section>
    </>
  )
}
