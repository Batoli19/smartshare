import { lazy, Suspense, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { PageLoader, CenteredSpinner, ProtectedRoute } from './components/shared'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const RoomsPage = lazy(() => import('./pages/RoomsPage'))
const RoomDetailPage = lazy(() => import('./pages/RoomDetailPage'))
const ViewerPage = lazy(() => import('./pages/ViewerPage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const AuditPage = lazy(() => import('./pages/AuditPage'))

export default function App() {
  const [booting, setBooting] = useState(true)

  return (
    <>
      {booting && <PageLoader onDone={() => setBooting(false)} />}
      <Suspense fallback={<CenteredSpinner />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/rooms" element={<RoomsPage />} />
            <Route path="/rooms/:roomId" element={<RoomDetailPage />} />
            <Route path="/rooms/:roomId/view/:itemId" element={<ViewerPage />} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/audit" element={<AuditPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
