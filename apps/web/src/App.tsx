import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { AppLayout } from "@/layouts/AppLayout"
import { BatchDetailPage } from "@/pages/BatchDetailPage"
import { BatchesPage } from "@/pages/BatchesPage"
import { HowItWorksPage } from "@/pages/HowItWorksPage"
import { MyOrdersPage } from "@/pages/MyOrdersPage"
import { SecurityPage } from "@/pages/SecurityPage"
import { TradingPage } from "@/pages/TradingPage"
import { LiveAuction } from "@/pages/LiveAuction"
import { RecentTradesPage } from "@/pages/RecentTradesPage"

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<LiveAuction />} />
          <Route path="trades" element={<RecentTradesPage />} />
          <Route path="preview" element={<TradingPage />} />
          <Route path="batches" element={<BatchesPage />} />
          <Route path="batches/:batchId" element={<BatchDetailPage />} />
          <Route path="orders" element={<MyOrdersPage />} />
          <Route path="how-it-works" element={<HowItWorksPage />} />
          <Route path="security" element={<SecurityPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
