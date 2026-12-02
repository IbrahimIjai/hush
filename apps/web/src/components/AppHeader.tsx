import { useState } from "react"
import { ArrowUpRight, Menu } from "lucide-react"
import { Link, NavLink } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

const navigation = [
  { label: "Trade", to: "/", end: true },
  { label: "Batches", to: "/batches" },
  { label: "My orders", to: "/orders" },
  { label: "How it works", to: "/how-it-works" },
  { label: "Security", to: "/security" },
]

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      {navigation.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) => (isActive ? "active" : undefined)}
        >
          {item.label}
        </NavLink>
      ))}
    </>
  )
}

export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="nav">
      <Link className="brand" to="/" aria-label="Hush home">
        <span className="brand-mark" aria-hidden="true">
          <img src="/hush-logo.svg" alt="" />
        </span>
        <span>Hush</span>
      </Link>

      <nav className="nav-links" aria-label="Primary navigation">
        <NavigationLinks />
      </nav>

      <div className="nav-actions">
        <Button className="connect-button" variant="outline" disabled>
          Connect wallet
          <ArrowUpRight aria-hidden="true" />
        </Button>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button className="mobile-menu" variant="outline" size="icon" aria-label="Open navigation">
              <Menu aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Hush</SheetTitle>
            </SheetHeader>
            <nav className="mobile-nav-links" aria-label="Mobile navigation">
              <NavigationLinks onNavigate={() => setMenuOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
