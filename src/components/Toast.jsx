import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react'
import { useOrganizer } from '../context/OrganizerContext'

const TOAST_CONFIG = {
  success: {
    bg: 'bg-white border-[#BBF7D0]',
    iconColor: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
  warning: {
    bg: 'bg-white border-[#FDE68A]',
    iconColor: 'text-[#B45309]',
    Icon: AlertTriangle,
  },
  danger: {
    bg: 'bg-white border-[#FECACA]',
    iconColor: 'text-[#B91C1C]',
    Icon: XCircle,
  },
}

export default function Toast() {
  const { toast, dismissToast } = useOrganizer()
  if (!toast) return null

  const cfg = TOAST_CONFIG[toast.variant] || TOAST_CONFIG.success
  const Icon = cfg.Icon

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm w-[calc(100%-2.5rem)]">
      <div
        className={`flex items-start gap-3 px-4 py-3.5 rounded-xl border ${cfg.bg} shadow-sm`}
        role="status"
      >
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
        <p className="text-[13px] font-medium text-[#0F2C3D] flex-1 leading-snug">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={dismissToast}
          className="text-[#94A3B8] hover:text-[#475569] cursor-pointer"
          aria-label="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
