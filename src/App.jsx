import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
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

export default function App() {
  return (
    <AuthProvider>
      <OrganizerProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<UserLayout />}>
              <Route path="/" element={<HomePage />} />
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