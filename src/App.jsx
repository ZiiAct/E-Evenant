import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { OrganizerProvider } from './context/OrganizerContext'
import ProtectedRoute from './components/ProtectedRoute'
import OrganizerLayout from './layouts/OrganizerLayout'
import DashboardPage from './pages/organizer/DashboardPage'
import EventsPage from './pages/organizer/EventsPage'
import CategoriesPage from './pages/organizer/CategoriesPage'
import ParticipantsPage from './pages/organizer/ParticipantsPage'
import CheckinPage from './pages/organizer/CheckinPage'
import ReportsPage from './pages/organizer/ReportsPage'
import SettingsPage from './pages/organizer/SettingsPage'
import UserLayout from './layouts/UserLayout'
import HomePage from './pages/user/HomePage'
import WishlistPage from './pages/user/WishlistPage'
import EventDetailPage from './pages/user/EventDetailPage'
import TicketsPage from './pages/user/TicketsPage'
import ProfilePage from './pages/user/ProfilePage'
import LoginPage from './pages/user/LoginPage'
import RegisterPage from './pages/user/RegisterPage'

function RootRoute() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#103a52] text-sm font-medium">
        Memeriksa sesi...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role === 'organizer') {
    return <Navigate to="/organizer/dashboard" replace />
  }

  return <UserLayout />
}

export default function App() {
  return (
    <AuthProvider>
      <OrganizerProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<RootRoute />}>
              <Route index element={<HomePage />} />
            </Route>
            <Route element={<UserLayout />}>
              <Route path="/event/:id" element={<EventDetailPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/tiket" element={<TicketsPage />} />
              <Route path="/profil" element={<ProfilePage />} />
            </Route>
            <Route
              path="/organizer"
              element={
                <ProtectedRoute allowedRoles={['organizer']}>
                  <OrganizerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/organizer/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="participants" element={<ParticipantsPage />} />
              <Route path="checkin" element={<CheckinPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </OrganizerProvider>
    </AuthProvider>
  )
}