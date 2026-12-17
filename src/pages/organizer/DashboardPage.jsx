import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { QrCode } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import KpiStrip from '../../components/KpiStrip'
import StatusBadge from '../../components/StatusBadge'
import ProgressBar from '../../components/ProgressBar'
import { useOrganizer } from '../../context/OrganizerContext'
import { downloadCsv, formatDateLong, formatNumberID } from '../../utils/helpers'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { events, getEventStats, showToast } = useOrganizer()
  const [filterMode, setFilterMode] = useState('all') // 'all' | 'gate'

  const upcomingEvents = useMemo(
    () => events.filter((ev) => ev.status === 'published'),
    [events]
  )

  const gateReadyEvents = useMemo(
    () => upcomingEvents.filter((ev) => ev.gateReady),
    [upcomingEvents]
  )

  const displayedEvents =
    filterMode === 'gate' ? gateReadyEvents : upcomingEvents

  const kpiMetrics = useMemo(() => {
    const activeCount = upcomingEvents.length
    let totalConfirmed = 0
    let fullQuotaCount = 0
    let attendedNumerator = 0
    let attendedDenominator = 0

    events.forEach((ev) => {
      const stats = getEventStats(ev.eventId)
      totalConfirmed += stats.confirmedCount
      if (ev.status === 'published' && stats.isFull) {
        fullQuotaCount += 1
      }
      if (stats.checkedInCount > 0) {
        attendedNumerator += stats.checkedInCount
        attendedDenominator += stats.confirmedCount
      }
    })

    const avgAttendance =
      attendedDenominator > 0
        ? ((attendedNumerator / attendedDenominator) * 100).toFixed(1)
        : '0.0'

    return [
      { label: 'Event Aktif', value: `${activeCount} Event` },
      { label: 'Pendaftar', value: formatNumberID(totalConfirmed) },
      { label: 'Kehadiran', value: `${avgAttendance}%` },
      { label: 'Kuota Penuh', value: `${fullQuotaCount} Event` },
    ]
  }, [events, upcomingEvents, getEventStats])

  const handleDownloadSummary = () => {
    const headers = ['Nama Event', 'Tanggal', 'Lokasi', 'Terdaftar', 'Kuota', 'Status']
    const rows = upcomingEvents.map((ev) => {
      const stats = getEventStats(ev.eventId)
      return [
        ev.title,
        formatDateLong(ev.startAt),
        ev.location,
        stats.confirmedCount,
        ev.quota,
        stats.isFull ? 'Kuota Penuh' : 'Aktif',
      ]
    })
    downloadCsv('ringkasan-event-eevenant.csv', headers, rows)
    showToast('Ringkasan dashboard berhasil diunduh dalam format CSV.')
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Dashboard Ringkasan"
        subtitle="Pantau pendaftaran, kuota, dan kesiapan check-in acara Anda."
        actions={
          <>
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="px-4 py-2.5 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              Unduh Ringkasan
            </button>
          </>
        }
      />

      <KpiStrip items={kpiMetrics} />

      {/* Event Terdekat */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-[17px] font-bold text-[#0F2C3D]">
            Event Terdekat
          </h2>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-lg transition-colors cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-[#0F3B52] text-white'
                  : 'bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              Semua ({upcomingEvents.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('gate')}
              className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-lg transition-colors cursor-pointer ${
                filterMode === 'gate'
                  ? 'bg-[#0F3B52] text-white'
                  : 'bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              Siap Gate ({gateReadyEvents.length})
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          {/* Desktop Column Header */}
          <div className="hidden md:grid md:grid-cols-12 gap-4 px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
            <div className="col-span-5">Event</div>
            <div className="col-span-4">Kuota</div>
            <div className="col-span-3 text-right">Tindakan</div>
          </div>

          {displayedEvents.length === 0 ? (
            <div className="px-6 py-12 text-center text-[13.5px] text-[#64748B]">
              Tidak ada event pada filter ini.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {displayedEvents.map((ev) => {
                const stats = getEventStats(ev.eventId)
                const unit = ev.unitLabel || 'Peserta'

                return (
                  <div
                    key={ev.eventId}
                    className="px-6 py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-[#FAFBFD] transition-colors"
                  >
                    {/* Event Info */}
                    <div className="md:col-span-5 min-w-0">
                      <div className="text-[14.5px] font-semibold text-[#0F2C3D] leading-snug">
                        {ev.title}
                      </div>
                      <div className="text-[12.5px] text-[#64748B] mt-1">
                        {formatDateLong(ev.startAt)}
                      </div>
                      {ev.gateReady && (
                        <div className="mt-2.5">
                          <StatusBadge variant="success" size="sm">
                            Siap Check-in
                          </StatusBadge>
                        </div>
                      )}
                    </div>

                    {/* Quota Progress */}
                    <div className="md:col-span-4">
                      <div
                        className={`text-[13px] font-medium tabular-nums ${
                          stats.isFull ? 'text-[#C25E28]' : 'text-[#334155]'
                        }`}
                      >
                        {stats.confirmedCount} / {ev.quota}{' '}
                        {stats.isFull ? '(Penuh)' : unit}
                      </div>
                      <ProgressBar
                        value={stats.confirmedCount}
                        max={ev.quota}
                        isFull={stats.isFull}
                        className="mt-2.5 max-w-[260px]"
                      />
                    </div>

                    {/* Actions */}
                    <div className="md:col-span-3 flex flex-wrap md:justify-end gap-2">
                      {ev.gateReady ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/organizer/participants?eventId=${ev.eventId}`)
                            }
                            className="px-3.5 py-2 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                          >
                            Daftar Peserta
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/organizer/checkin?eventId=${ev.eventId}`)
                            }
                            className="px-3.5 py-2 text-[12.5px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <QrCode className="w-3.5 h-3.5" />
                              Check-in Scanner
                            </span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/organizer/reports?eventId=${ev.eventId}`)
                            }
                            className="px-3.5 py-2 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                          >
                            Detail
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/organizer/checkin?eventId=${ev.eventId}`)
                            }
                            className="px-3.5 py-2 text-[12.5px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <QrCode className="w-3.5 h-3.5" />
                              Check-in Scanner
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
