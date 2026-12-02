import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { BatchCard } from "@/components/BatchCard"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { batches } from "@/features/batches/data"

export function BatchesPage() {
  const [filter, setFilter] = useState("all")
  const visibleBatches =
    filter === "all" ? batches : batches.filter((batch) => batch.status === filter)

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Auction explorer"
        title="Batches"
        description="Browse sealed auctions and follow each batch through reveal and settlement."
        action={
          <Button asChild>
            <Link to={`/batches/${batches[0].id}`}>
              Enter live batch
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <div className="page-toolbar">
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="all">All batches</TabsTrigger>
            <TabsTrigger value="open">Open</TabsTrigger>
            <TabsTrigger value="settling">Revealing</TabsTrigger>
            <TabsTrigger value="settled">Settled</TabsTrigger>
          </TabsList>
        </Tabs>
        <span className="demo-label">Preview data</span>
      </div>

      <div className="batch-grid">
        {visibleBatches.map((batch) => (
          <BatchCard key={batch.id} batch={batch} />
        ))}
      </div>
    </div>
  )
}
