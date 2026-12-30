import { Navigate, Route, Routes } from 'react-router'
import { useSession } from './api/session'
import { Layout } from './components/Layout'
import { AuthPage } from './features/auth/AuthPage'
import { MessagesPage } from './features/messages/MessagesPage'
import { OrdersPage } from './features/orders/OrdersPage'
import { OverviewPage } from './features/overview/OverviewPage'
import { ReceiptPage } from './features/receipt/ReceiptPage'
import { StockPage } from './features/stock/StockPage'
import { UssdPage } from './features/ussd/UssdPage'

/** Signed-out visitors can only reach the login and register pages. */
export default function App() {
  const session = useSession()

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  const { seller } = session
  return (
    <Routes>
      <Route element={<Layout seller={seller} />}>
        <Route index element={<OverviewPage seller={seller} />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/ussd" element={<UssdPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      {/* Without the sidebar, so only the receipt is printed. */}
      <Route
        path="/orders/:orderId/receipt"
        element={<ReceiptPage seller={seller} />}
      />
    </Routes>
  )
}
