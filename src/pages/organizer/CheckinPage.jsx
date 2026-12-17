import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  Printer,
  QrCode,
  Camera,
  CameraOff,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { useOrganizer } from '../../context/OrganizerContext'
import { formatDateLong, formatTimeWib } from '../../utils/helpers'

function mapApiEvent(row) {
  return {
    eventId: String(row.id),
    title: row.title,
    startAt: row.start_at,
    endAt: row.end_at,
    location: row.location,
    venueShort: row.venue_short,
    quota: Number(row.quota || 0),
    status: row.status,
  }
}

export default function CheckinPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    events: contextEvents,
    registrations,
    checkins,
    scanLogs: contextScanLogs,
    currentUser,
    verifyTicket,
    showToast,
  } = useOrganizer()

  const [dbEvents, setDbEvents] = useState([])
  const [dbLogs, setDbLogs] = useState([])
  const [manualCode, setManualCode] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const videoRef = useRef(null)
  const lastScannedRef = useRef({ code: '', timestamp: 0 })

  const [validationResult, setValidationResult] = useState(() => ({
    outcome: 'IDLE',
    message: 'Siap memindai atau memvalidasi kode tiket peserta.',
    ticketCode: '-',
    participant: {
      fullName: 'Belum ada pemindaian',
      email: 'Masukkan atau pindai kode tiket untuk validasi.',
    },
    registration: null,
    checkedAt: null,
    officerName: currentUser.fullName || '-',
  }))

  // Fetch events from MySQL backend
  useEffect(() => {
    let active = true
    fetch('/api/events', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !Array.isArray(payload?.data)) return
        setDbEvents(payload.data.map(mapApiEvent))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const events = useMemo(() => {
    const seen = new Set()
    const merged = []
    for (const ev of [...dbEvents, ...contextEvents]) {
      if (!seen.has(ev.eventId)) {
        seen.add(ev.eventId)
        merged.push(ev)
      }
    }
    return merged
  }, [dbEvents, contextEvents])

  const paramEventId = searchParams.get('eventId')
  const selectedEventId =
    paramEventId && events.some((e) => e.eventId === paramEventId)
      ? paramEventId
      : events[0]?.eventId || ''

  const selectedEvent = useMemo(
    () => events.find((e) => e.eventId === selectedEventId) || events[0] || null,
    [events, selectedEventId]
  )

  const isNumericEventId = /^\d+$/.test(selectedEventId)

  // Fetch recent scan logs from MySQL backend when a DB event is selected
  useEffect(() => {
    let active = true
    if (!selectedEventId || !isNumericEventId) {
      return undefined
    }

    fetch(`/api/checkins/logs?eventId=${encodeURIComponent(selectedEventId)}&limit=5`, {
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !Array.isArray(payload?.data)) return
        setDbLogs(payload.data)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [selectedEventId, isNumericEventId])

  const recentLogs = useMemo(() => {
    if (isNumericEventId || !selectedEventId) {
      return dbLogs.slice(0, 5)
    }
    const eventLogs = contextScanLogs.filter((log) => log.eventId === selectedEventId)
    return (eventLogs.length > 0 ? eventLogs : contextScanLogs).slice(0, 5)
  }, [isNumericEventId, selectedEventId, dbLogs, contextScanLogs])

  // Optional quick test pills if local context registrations exist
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
    }
  }, [registrations, checkins, selectedEventId])

  const handleVerify = useCallback(
    async (e, overrideCode, method = 'manual') => {
      if (e) e.preventDefault()
      const code = (overrideCode ?? manualCode).trim().toUpperCase()

      if (!code) {
        showToast('Masukkan kode tiket terlebih dahulu.', 'warning')
        return
      }

      setIsVerifying(true)
      try {
        // Use local context only for client-only events (non-numeric IDs)
        if (selectedEventId && !isNumericEventId) {
          const result = verifyTicket(code, selectedEventId)
          setValidationResult(result)
          if (result.outcome === 'SUCCESS') {
            showToast(`Check-in berhasil: ${result.participant?.fullName || code}`)
          } else if (result.outcome === 'DUPLICATE') {
            showToast('Tiket sudah pernah digunakan check-in.', 'warning')
          } else {
            showToast(result.message, 'danger')
          }
          return
        }

        const res = await fetch('/api/checkins/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            ticketCode: code,
            eventId: selectedEventId ? Number(selectedEventId) : undefined,
            method,
          }),
        })
        const data = await res.json().catch(() => null)

        if (!res.ok || !data?.result) {
          showToast(
            data?.error || 'Gagal memvalidasi tiket ke server.',
            'danger'
          )
          return
        }

        setValidationResult(data.result)
        if (data.log) {
          setDbLogs((prev) => [data.log, ...prev].slice(0, 5))
        }

        if (data.result.outcome === 'SUCCESS') {
          showToast(
            `Check-in berhasil: ${data.result.participant?.fullName || code}`
          )
        } else if (data.result.outcome === 'DUPLICATE') {
          showToast('Tiket sudah pernah digunakan check-in.', 'warning')
        } else {
          showToast(data.result.message, 'danger')
        }
      } catch {
        showToast('Gagal terhubung ke server untuk validasi tiket.', 'danger')
      } finally {
        setIsVerifying(false)
      }
    },
    [manualCode, selectedEventId, isNumericEventId, verifyTicket, showToast]
  )

  // Manage real browser camera stream and QR code detection
  useEffect(() => {
    if (!cameraActive) return undefined

    let stream = null
    let scanTimer = null
    let cancelled = false

    async function startCamera() {
      setCameraError('')
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser tidak mendukung akses kamera. Gunakan input manual.')
        setCameraActive(false)
        return
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }

        if (!('BarcodeDetector' in window)) {
          setCameraError(
            'Pemindaian QR otomatis belum didukung di browser ini. Gunakan input kode tiket manual.'
          )
          return
        }

        const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
        scanTimer = window.setInterval(async () => {
          const videoEl = videoRef.current
          if (!videoEl || videoEl.readyState < 2) return

          try {
            const barcodes = await detector.detect(videoEl)
            if (barcodes.length === 0) return

            const rawValue = (barcodes[0].rawValue || '').trim().toUpperCase()
            if (!rawValue) return

            const now = Date.now()
            if (
              lastScannedRef.current.code === rawValue &&
              now - lastScannedRef.current.timestamp < 2500
            ) {
              return
            }

            lastScannedRef.current = { code: rawValue, timestamp: now }
            setManualCode(rawValue)
            handleVerify(null, rawValue, 'qr_scan')
          } catch {
            // Ignore transient frame decode errors
          }
        }, 350)
      } catch (err) {
        if (!cancelled) {
          const denied =
            err?.name === 'NotAllowedError' ||
            err?.name === 'PermissionDeniedError'
          setCameraError(
            denied
              ? 'Izin kamera ditolak. Izinkan akses kamera atau gunakan input manual.'
              : 'Kamera tidak tersedia pada perangkat ini. Gunakan input manual.'
          )
          setCameraActive(false)
        }
      }
    }

    startCamera()

    return () => {
      cancelled = true
      if (scanTimer) window.clearInterval(scanTimer)
      if (stream) {
        stream.getTracks().forEach((t) => t.stop())
      }
    }
  }, [cameraActive, handleVerify])

  const handlePrintBadge = () => {
    if (
      validationResult.outcome === 'IDLE' ||
      validationResult.outcome === 'INVALID'
    ) {
      return
    }
    showToast(
      `Badge untuk ${validationResult.participant?.fullName || 'Peserta'} dikirim ke antrean cetak.`
    )
  }

  const bannerConfig = {
    IDLE: {
      container: 'bg-[#F1F5F9] text-[#475569]',
      label: 'MENUNGGU PEMINDAIAN',
      Icon: QrCode,
      footerTextClass: 'text-[#64748B]',
    },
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
    bannerConfig[validationResult.outcome] || bannerConfig.IDLE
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
              disabled={events.length === 0}
              className="w-full appearance-none bg-transparent pr-8 py-1 text-[15px] font-semibold text-[#0F2C3D] focus:outline-none cursor-pointer disabled:text-[#64748B] disabled:cursor-not-allowed"
            >
              {events.length === 0 ? (
                <option value="">Semua Event (Validasi Langsung)</option>
              ) : (
                events.map((ev) => (
                  <option key={ev.eventId} value={ev.eventId}>
                    {ev.title} ({formatDateLong(ev.startAt)})
                  </option>
                ))
              )}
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
            <div className="flex items-center gap-2">
              <StatusBadge
                variant={cameraActive ? 'success' : 'neutral'}
                size="sm"
              >
                {cameraActive ? 'KAMERA AKTIF' : 'KAMERA NONAKTIF'}
              </StatusBadge>
              <button
                type="button"
                onClick={() => setCameraActive((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#CBD5E1] text-[12px] font-semibold text-[#0F3B52] hover:bg-[#F8FAFC] cursor-pointer"
              >
                {cameraActive ? (
                  <>
                    <CameraOff className="w-3.5 h-3.5" />
                    <span>Matikan</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" />
                    <span>Aktifkan Kamera</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Camera / Dark Viewfinder */}
          <div className="bg-[#0B2838] rounded-xl h-[230px] sm:h-[260px] flex items-center justify-center relative overflow-hidden">
            {cameraActive && (
              <video
                ref={videoRef}
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            <div className="w-40 h-40 sm:w-44 sm:h-44 border border-[#7FA3B5]/80 rounded-md relative flex items-center justify-center z-10 pointer-events-none">
              <div className="w-full h-[1.5px] bg-[#38BDF8]/70 absolute top-1/2 -translate-y-1/2 animate-pulse" />
            </div>

            {!cameraActive && (
              <button
                type="button"
                onClick={() => setCameraActive(true)}
                className="absolute bottom-3 right-3 z-10 text-[11px] text-[#E2ECF2] bg-black/45 hover:bg-black/65 px-3 py-1.5 rounded-md cursor-pointer transition-colors"
              >
                Klik untuk aktifkan kamera
              </button>
            )}
          </div>

          {cameraError ? (
            <p className="text-center text-[12px] font-medium text-[#B45309] mt-3">
              {cameraError}
            </p>
          ) : (
            <p className="text-center text-[12.5px] text-[#64748B] mt-3.5">
              {cameraActive
                ? 'Arahkan kode QR tiket ke tengah area pemindai.'
                : 'Aktifkan kamera untuk scan QR otomatis atau masukkan kode tiket di bawah.'}
            </p>
          )}

          {/* Manual Input Form */}
          <form onSubmit={(e) => handleVerify(e, undefined, 'manual')} className="mt-6">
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
                disabled={isVerifying}
                className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] disabled:opacity-60 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
              >
                {isVerifying ? 'Memverifikasi...' : 'Verifikasi Tiket'}
              </button>
            </div>
          </form>

          {(sampleCodes.freshCode || sampleCodes.usedCode) && (
            <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex flex-wrap items-center gap-2 text-[11.5px] text-[#64748B]">
              <span>Tiket cepat:</span>
              {sampleCodes.freshCode && (
                <button
                  type="button"
                  onClick={() => {
                    setManualCode(sampleCodes.freshCode)
                    handleVerify(null, sampleCodes.freshCode, 'manual')
                  }}
                  className="px-2 py-0.5 rounded bg-[#E6F4EA] text-[#15803D] font-medium hover:opacity-85 cursor-pointer"
                >
                  {sampleCodes.freshCode}
                </button>
              )}
              {sampleCodes.usedCode && (
                <button
                  type="button"
                  onClick={() => {
                    setManualCode(sampleCodes.usedCode)
                    handleVerify(null, sampleCodes.usedCode, 'manual')
                  }}
                  className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] font-medium hover:opacity-85 cursor-pointer"
                >
                  {sampleCodes.usedCode}
                </button>
              )}
            </div>
          )}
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
                {validationResult.officerName || currentUser.fullName || '-'}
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
                disabled={
                  validationResult.outcome === 'IDLE' ||
                  validationResult.outcome === 'INVALID'
                }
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
              navigate(
                selectedEventId
                  ? `/organizer/participants?eventId=${selectedEventId}`
                  : '/organizer/participants'
              )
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
              {recentLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 px-6 text-center text-[#64748B]"
                  >
                    Belum ada aktivitas check-in untuk event ini.
                  </td>
                </tr>
              ) : (
                recentLogs.map((log) => (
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
