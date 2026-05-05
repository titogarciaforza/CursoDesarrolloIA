import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth.store'
import { RootLayout } from './components/layout/RootLayout'
import { AuthGuard, AdminGuard } from './components/layout/AuthGuard'
import { ErrorBoundary } from './components/shared/ErrorBoundary'
import LoginPage from './pages/LoginPage'
import TicketsPage from './pages/TicketsPage'
import TicketFormPage from './pages/TicketFormPage'
import TicketDetailPage from './pages/TicketDetailPage'
import DashboardPage from './pages/DashboardPage'
import AdminUsersPage from './pages/AdminUsersPage'

import RegisterPage from './pages/RegisterPage'

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate)

  useEffect(() => { hydrate() }, [hydrate])

  return (
    <ErrorBoundary>
      <Routes>
        {/* Public */}
        <Route path='/login'    element={<LoginPage />} />
        <Route path='/register' element={<RegisterPage />} />

        {/* Protected */}
        <Route element={<AuthGuard />}>
          <Route element={<RootLayout />}>
            <Route index element={<Navigate to='/tickets' replace />} />
            <Route path='/tickets'     element={<TicketsPage />} />
            <Route path='/tickets/new' element={<TicketFormPage />} />
            <Route path='/tickets/:id' element={<TicketDetailPage />} />
            <Route path='/dashboard'   element={<DashboardPage />} />

            {/* Admin-only */}
            <Route element={<AdminGuard />}>
              <Route path='/admin/users' element={<AdminUsersPage />} />
            </Route>
          </Route>
        </Route>

        <Route path='*' element={<Navigate to='/tickets' replace />} />
      </Routes>
    </ErrorBoundary>
  )
}
