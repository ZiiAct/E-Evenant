import { NavLink } from 'react-router-dom'
import {
  BarChart2,
  CalendarCheck,
  Layers,
  Users,
  QrCode,
  FileText,
  Settings,
  ExternalLink,
  LogOut,
  X,
} from 'lucide-react'
import { useOrganizer } from '../context/OrganizerContext'
import { getInitials } from '../utils/helpers'

const MAIN_NAV = [
  { label: 'Dashboard', to: '/organizer/dashboard', icon: BarChart2 },
  { label: 'Kelola Event', to: '/organizer/events', icon: CalendarCheck },
  { label: 'Kelola Kategori', to: '/organizer/categories', icon: Layers },
  { label: 'Peserta Event', to: '/organizer/participants', icon: Users },
  { label: 'Check-in Scanner', to: '/organizer/checkin', icon: QrCode },
  { label: 'Laporan', to: '/organizer/reports', icon: FileText },
]

export default function Sidebar({ isOpen, onClose, onPortalClick, onLogoutClick }) {
  const { currentUser } = useOrganizer()

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] transition-colors ${
      isActive
        ? 'bg-[#1E4E68] text-white font-medium'
        : 'text-[#9FB4C1] hover:text-white hover:bg-white/[0.06] font-normal'
    }`

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[236px] bg-[#0F3B52] text-white flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="px-6 pt-7 pb-6 flex items-start justify-between">
          <div>
            <div className="text-[20px] font-bold tracking-tight text-white leading-tight font-[var(--font-heading)]">
              E-Evenant
            </div>
            <div className="text-[12px] text-[#9FB4C1] mt-1 font-normal">
              Organizer
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#9FB4C1] hover:text-white hover:bg-white/10"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="px-3.5 space-y-1 flex-1 overflow-y-auto" aria-label="Menu Utama">
          {MAIN_NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={navLinkClass}
              >
                <Icon className="w-[17px] h-[17px] shrink-0 stroke-[1.9]" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom Navigation */}
        <div className="px-3.5 pt-4 pb-5 mt-auto">
          <div className="space-y-1">
            <NavLink
              to="/organizer/settings"
              onClick={onClose}
              className={navLinkClass}
            >
              <Settings className="w-[17px] h-[17px] shrink-0 stroke-[1.9]" />
              <span>Pengaturan</span>
            </NavLink>

            <button
              type="button"
              onClick={() => {
                onClose?.()
                onPortalClick?.()
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] text-[#9FB4C1] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <ExternalLink className="w-[17px] h-[17px] shrink-0 stroke-[1.9]" />
              <span>Portal Peserta</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose?.()
                onLogoutClick?.()
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] text-[#9FB4C1] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <LogOut className="w-[17px] h-[17px] shrink-0 stroke-[1.9]" />
              <span>Keluar</span>
            </button>
          </div>

          {/* Profile Footer */}
          <div className="mt-5 pt-4 px-2 border-t border-white/12 flex items-center gap-3">
            {currentUser.profilePicture ? (
              <img
                src={currentUser.profilePicture}
                alt={currentUser.fullName}
                className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#1E4E68] text-white text-xs font-semibold flex items-center justify-center border border-white/15 shrink-0">
                {getInitials(currentUser.fullName)}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-white truncate leading-snug">
                {currentUser.fullName}
              </div>
              <div className="text-[11.5px] text-[#9FB4C1] truncate">
                {currentUser.jobTitle || 'Event Lead'}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
