import { Outlet } from "react-router-dom"
import { AppHeader } from "@/components/AppHeader"

export function AppLayout() {
  return (
    <div className="site-shell dark">
      <AppHeader />
      <main>
        <Outlet />
      </main>
      <footer className="app-footer">
        <span>Hush</span>
        <span>Private batch auctions on QoreChain Diana</span>
      </footer>
    </div>
  )
}
