import { lazy, Suspense, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { PageLoader, CenteredSpinner, ProtectedRoute } from './components/shared'

const AuthPage = lazy(() => import('./pages/AuthPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const RoomsPage = lazy(() => import('./pages/RoomsPage'))
const RoomDetailPage = lazy(() => import('./pages/RoomDetailPage'))
const ViewerPage = lazy(() => import('./pages/ViewerPage'))
const SharePage = lazy(() => import('./pages/SharePage'))
const ReportsPage = lazy(() => import('./pages/ReportsPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const AuditPage = lazy(() => import('./pages/AuditPage'))
const IntegrationsPage = lazy(() => import('./pages/IntegrationsPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

export default function App() {
  const [booting, setBooting] = useState(true)

  return (
    <>
      {booting && <PageLoader onDone={() => setBooting(false)} />}
      <Suspense fallback={<CenteredSpinner minHeight="100vh" />}>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route path="/share/:token" element={<SharePage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/rooms" element={<RoomsPage />} />
            <Route path="/rooms/:roomId" element={<RoomDetailPage />} />
            <Route path="/rooms/:roomId/view/:itemId" element={<ViewerPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
