import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  Printer,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

export default function CheckinPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    events,
    users,
    registrations,
    checkins,
    scanLogs,
    currentUser,
    verifyTicket,
    showToast,
  } = useOrganizer()

  const paramEventId = searchParams.get('eventId')
  const selectedEventId =
    paramEventId && events.some((e) => e.eventId === paramEventId)
      ? paramEventId
      : events[0]?.eventId || 'evt-01'
  const [manualCode, setManualCode] = useState('EVN-2026-B2M4X8')

  const [validationResult, setValidationResult] = useState(() => {
    const firstReg = registrations.find(
      (r) => r.ticketCode === 'EVN-2026-A7K9Q2'
    )
    const firstUser = users.find((u) => u.userId === firstReg?.userId)
    const firstChk = checkins.find(
      (c) => c.registrationId === firstReg?.registrationId
    )
    return {
      outcome: 'SUCCESS',
      message: 'Silakan izinkan peserta masuk ke Main Hall',
      ticketCode: firstReg?.ticketCode || 'EVN-2026-A7K9Q2',
      participant: firstUser || {
        fullName: 'Ahmad Rizky Pratama',
        email: 'ahmad.rizky@email.com',
      },
      registration: firstReg || { tierBadge: 'TIER VIP' },
      checkedAt: firstChk?.checkedInAt || '2026-03-28T08:42:00+07:00',
      officerName: firstChk?.officerName || currentUser.fullName,
    }
  })

  const selectedEvent = useMemo(
    () => events.find((e) => e.eventId === selectedEventId) || events[0],
    [events, selectedEventId]
  )

  const recentLogs = useMemo(() => {
    const eventLogs = scanLogs.filter((log) => log.eventId === selectedEventId)
    return (eventLogs.length > 0 ? eventLogs : scanLogs).slice(0, 5)
  }, [scanLogs, selectedEventId])

  // Find one unchecked valid code & one already-checked code for quick test pills
  const sampleCodes = useMemo(() => {
    const checkedIds = new Set(checkins.map((c) => c.registrationId))
    const eventRegs = registrations.filter(
      (r) => r.eventId === selectedEventId && r.status === 'confirmed'
    )
    const fresh = eventRegs.find((r) => !checkedIds.has(r.registrationId))
    const used = eventRegs.find((r) => checkedIds.has(r.registrationId))
    return {
      freshCode: fresh?.ticketCode || '',
      usedCode: used?.ticketCode || '',
      invalidCode: 'EVN-2026-INVALID',
    }
  }, [registrations, checkins, selectedEventId])

  const handleVerify = (e, overrideCode) => {
    if (e) e.preventDefault()
    const codeToCheck = overrideCode !== undefined ? overrideCode : manualCode
    const result = verifyTicket(codeToCheck, selectedEventId)
    setValidationResult(result)
  }

  const handlePrintBadge = () => {
    if (!validationResult?.participant) return
    showToast(
      `Badge peserta untuk ${validationResult.participant.fullName} (${validationResult.ticketCode}) dikirim ke antrean cetak.`
    )
  }

  const bannerConfig = {
    SUCCESS: {
      container: 'bg-[#E6F4EA] text-[#15803D]',
      label: 'CHECK-IN BERHASIL',
      Icon: CheckCircle2,
      footerTextClass: 'text-[#2D6B82]',
    },
    DUPLICATE: {
      container: 'bg-[#FEF3C7] text-[#B45309]',
      label: 'TIKET SUDAH DIPAKAI',
      Icon: AlertTriangle,
      footerTextClass: 'text-[#B45309]',
    },
    INVALID: {
      container: 'bg-[#FEE2E2] text-[#B91C1C]',
      label: 'KODE TIDAK VALID',
      Icon: XCircle,
      footerTextClass: 'text-[#B91C1C]',
    },
  }

  const activeBanner =
    bannerConfig[validationResult.outcome] || bannerConfig.SUCCESS
  const BannerIcon = activeBanner.Icon

  return (
    <div className="space-y-6">
      <PageHeader
        title="Check-in Scanner & Validasi Tiket"
        subtitle="Verifikasi kehadiran peserta secara cepat dan akurat"
      />

      {/* Active Event Selector Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex-1 max-w-2xl">
          <div className="text-[11.5px] font-medium text-[#64748B] mb-1">
            Event Aktif
          </div>
          <div className="relative">
            <select
              value={selectedEventId}
              onChange={(e) =>
                setSearchParams({ eventId: e.target.value }, { replace: true })
              }
              className="w-full appearance-none bg-transparent pr-8 py-1 text-[15px] font-semibold text-[#0F2C3D] focus:outline-none cursor-pointer"
            >
              {events.map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.title} ({formatDateLong(ev.startAt)})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#475569] absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {selectedEvent && (
          <div className="md:text-right border-t md:border-t-0 md:border-l border-[#E2E8F0] pt-3 md:pt-0 md:pl-6 shrink-0">
            <div className="text-[12.5px] font-medium text-[#475569] tabular-nums">
              Kapasitas: {selectedEvent.quota} Kursi
            </div>
            <div className="text-[12px] text-[#64748B] mt-0.5">
              {selectedEvent.venueShort || selectedEvent.location}
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Scanner & Validation Result */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: QR Scanner Area */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-[15.5px] font-bold text-[#0F2C3D]">
              Area Pemindai QR
            </h2>
            <StatusBadge variant="success" size="sm">
              KAMERA AKTIF
            </StatusBadge>
          </div>

          {/* Dark Viewfinder */}
          <div
            onClick={() => {
              if (sampleCodes.freshCode) {
                setManualCode(sampleCodes.freshCode)
                handleVerify(null, sampleCodes.freshCode)
              }
            }}
            title="Klik viewfinder untuk simulasi scan QR cepat"
            className="bg-[#0B2838] rounded-xl h-[230px] sm:h-[260px] flex items-center justify-center relative overflow-hidden cursor-pointer group"
          >
            <div className="w-40 h-40 sm:w-44 sm:h-44 border border-[#7FA3B5]/70 rounded-md relative flex items-center justify-center group-hover:border-white/80 transition-colors">
              <div className="w-full h-[1.5px] bg-[#38BDF8]/50 absolute top-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <span className="absolute bottom-3 right-3 text-[11px] text-[#9FB4C1]/80 bg-black/25 px-2.5 py-1 rounded-md">
              Klik untuk simulasi scan
            </span>
          </div>

          <p className="text-center text-[12.5px] text-[#64748B] mt-3.5">
            Posisikan kode QR tiket di tengah area pemindai.
          </p>

          {/* Manual Input Form */}
          <form onSubmit={handleVerify} className="mt-6">
            <label className="block text-[12.5px] font-medium text-[#334155] mb-2">
              Input Kode Tiket Manual
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="EVN-2026-XXXXXX"
                className="flex-1 bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] font-mono text-[#0F2C3D] uppercase focus:outline-none focus:border-[#0F3B52]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors shrink-0 cursor-pointer"
              >
                Verifikasi Tiket
              </button>
            </div>
          </form>

          {/* Subtle quick test helpers for evaluating all 3 validation states */}
          <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex flex-wrap items-center gap-2 text-[11.5px] text-[#64748B]">
            <span>Simulasi cepat:</span>
            {sampleCodes.freshCode && (
              <button
                type="button"
                onClick={() => {
                  setManualCode(sampleCodes.freshCode)
                  handleVerify(null, sampleCodes.freshCode)
                }}
                className="px-2 py-0.5 rounded bg-[#E6F4EA] text-[#15803D] font-medium hover:opacity-85 cursor-pointer"
              >
                {sampleCodes.freshCode} (Valid)
              </button>
            )}
            {sampleCodes.usedCode && (
              <button
                type="button"
                onClick={() => {
                  setManualCode(sampleCodes.usedCode)
                  handleVerify(null, sampleCodes.usedCode)
                }}
                className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] font-medium hover:opacity-85 cursor-pointer"
              >
                {sampleCodes.usedCode} (Duplikat)
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setManualCode(sampleCodes.invalidCode)
                handleVerify(null, sampleCodes.invalidCode)
              }}
              className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#B91C1C] font-medium hover:opacity-85 cursor-pointer"
            >
              {sampleCodes.invalidCode} (Invalid)
            </button>
          </div>
        </div>

        {/* Right: Validation Result */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <h2 className="text-[15.5px] font-bold text-[#0F2C3D] mb-4">
            Hasil Validasi Check-in
          </h2>

          {/* Status Banner */}
          <div
            className={`flex items-center gap-2.5 px-4 py-3.5 rounded-lg font-bold text-[13px] tracking-wide ${activeBanner.container}`}
          >
            <BannerIcon className="w-5 h-5 shrink-0" />
            <span>{activeBanner.label}</span>
          </div>

          {/* Participant Detail */}
          <div className="mt-6 flex-1 flex flex-col">
            <div>
              <div className="text-[12px] text-[#64748B]">Nama Peserta</div>
              <div className="text-[22px] font-bold text-[#0F2C3D] mt-1 leading-tight">
                {validationResult.participant?.fullName || 'Tidak Ditemukan'}
              </div>
              <div className="text-[13.5px] text-[#64748B] mt-1">
                {validationResult.participant?.email ||
                  'Kode tiket tidak terdaftar pada event aktif.'}
              </div>

              {validationResult.registration?.tierBadge && (
                <div className="mt-3">
                  <StatusBadge variant="neutral" size="sm">
                    {validationResult.registration.tierBadge}
                  </StatusBadge>
                </div>
              )}
            </div>

            <div className="my-5 border-t border-[#E2E8F0]" />

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[12px] text-[#64748B]">Kode Tiket</div>
                <div className="text-[14px] font-semibold text-[#0F2C3D] font-mono mt-1">
                  {validationResult.ticketCode || '-'}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#64748B]">Waktu Check-in</div>
                <div className="text-[14px] font-semibold text-[#0F2C3D] tabular-nums mt-1">
                  {validationResult.checkedAt
                    ? formatTimeWib(validationResult.checkedAt)
                    : '-'}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-[12px] text-[#64748B]">Petugas:</div>
              <div className="text-[13.5px] font-semibold text-[#0F2C3D] mt-0.5">
                {validationResult.officerName || currentUser.fullName}
              </div>
            </div>

            {/* Footer Action */}
            <div className="mt-auto pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p
                className={`text-[12.5px] font-medium ${activeBanner.footerTextClass}`}
              >
                {validationResult.message}
              </p>
              <button
                type="button"
                disabled={validationResult.outcome === 'INVALID'}
                onClick={handlePrintBadge}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Badge</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Latest 5 Check-in Logs */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-[#E2E8F0]">
          <h2 className="text-[15.5px] font-bold text-[#0F2C3D]">
            Log Masuk 5 Peserta Terakhir
          </h2>
          <button
            type="button"
            onClick={() =>
              navigate(`/organizer/participants?eventId=${selectedEventId}`)
            }
            className="text-[13px] font-medium text-[#0F3B52] hover:underline cursor-pointer"
          >
            Lihat Semua
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
                <th className="py-3 px-6">Waktu</th>
                <th className="py-3 px-4">Kode Tiket</th>
                <th className="py-3 px-4">Nama Peserta</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {recentLogs.map((log) => (
                <tr key={log.logId} className="hover:bg-[#FAFBFD]">
                  <td className="py-3.5 px-6 text-[#64748B] tabular-nums whitespace-nowrap">
                    {log.time}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[13px] text-[#334155] whitespace-nowrap">
                    {log.ticketCode}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#0F2C3D]">
                    {log.participantName}
                  </td>
                  <td className="py-3.5 px-6 text-right whitespace-nowrap">
                    <StatusBadge
                      variant={
                        log.status === 'BERHASIL' ? 'success' : 'warning'
                      }
                      className="min-w-[118px]"
                    >
                      {log.status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
