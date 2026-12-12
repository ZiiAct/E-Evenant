import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Menu, ExternalLink, LogOut } from 'lucide-react'
import Sidebar from '../components/Sidebar'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { useOrganizer } from '../context/OrganizerContext'

export default function OrganizerLayout() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [modalAction, setModalAction] = useState(null) // 'portal' | 'logout' | null
  const { showToast, currentUser } = useOrganizer()

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#334155]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onPortalClick={() => setModalAction('portal')}
        onLogoutClick={() => setModalAction('logout')}
      />

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0F3B52] text-white lg:hidden border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 rounded-lg text-[#9FB4C1] hover:text-white hover:bg-white/10"
            aria-label="Buka navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <span className="text-[16px] font-bold tracking-tight">E-Evenant</span>
            <span className="ml-2 text-[11px] text-[#9FB4C1] font-medium">
              Organizer
            </span>
          </div>
        </div>
        <span className="text-[12px] text-[#9FB4C1] truncate max-w-[140px]">
          {currentUser.fullName}
        </span>
      </header>

      {/* Main Canvas */}
      <div className="lg:pl-[236px] min-h-screen flex flex-col">
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10 py-7 lg:py-9">
          <Outlet />
        </main>
      </div>

      {/* Interactive Modal for Portal Peserta / Keluar */}
      {modalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] text-[#0F3B52] flex items-center justify-center shrink-0">
                {modalAction === 'portal' ? (
                  <ExternalLink className="w-5 h-5" />
                ) : (
                  <LogOut className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-[#0F2C3D]">
                  {modalAction === 'portal'
                    ? 'Beralih ke Portal Peserta'
                    : 'Keluar dari Panel Organizer'}
                </h2>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  {modalAction === 'portal'
                    ? 'Buka katalog event publik E-Evenant di Portal Peserta.'
                    : `Sesi aktif sebagai ${currentUser.fullName} (${currentUser.jobTitle || 'Event Lead'}).`}
                </p>
              </div>
            </div>

            <p className="mt-4 text-[13.5px] text-[#475569] leading-relaxed">
              {modalAction === 'portal'
                ? 'Buka katalog event publik E-Evenant di Portal Peserta.'
                : 'Apakah Anda yakin ingin mengakhiri sesi organizer saat ini?'}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalAction(null)}
                className="px-4 py-2 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = modalAction
                  setModalAction(null)
                  if (action === 'portal') {
                    navigate('/')
                    return
                  }
                  await logout()
                  showToast('Anda telah keluar dari Panel Organizer.')
                  navigate('/login')
                }}
                className="px-4 py-2 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] cursor-pointer"
              >
                {modalAction === 'portal' ? 'Buka Portal Peserta' : 'Konfirmasi Keluar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast />
    </div>
  )
}
