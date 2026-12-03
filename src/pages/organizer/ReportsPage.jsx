import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, ChevronDown } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import KpiStrip from '../../components/KpiStrip'
import StatusBadge from '../../components/StatusBadge'
import { useOrganizer } from '../../context/OrganizerContext'
import { downloadCsv, formatNumberID } from '../../utils/helpers'

const PAGE_SIZE = 6

export default function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    events,
    users,
    registrations,
    checkins,
    getEventStats,
    showToast,
  } = useOrganizer()

  const paramEventId = searchParams.get('eventId')
  const selectedEventId =
    paramEventId && events.some((e) => e.eventId === paramEventId)
      ? paramEventId
      : events[0]?.eventId || 'evt-01'
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)

  const selectedEvent = useMemo(
    () => events.find((e) => e.eventId === selectedEventId) || events[0],
    [events, selectedEventId]
  )

  const stats = useMemo(
    () => getEventStats(selectedEvent?.eventId),
    [getEventStats, selectedEvent]
  )

  const checkinMap = useMemo(() => {
    const map = new Map()
    checkins.forEach((c) => map.set(c.registrationId, c))
    return map
  }, [checkins])

  const userMap = useMemo(() => {
    const map = new Map()
    users.forEach((u) => map.set(u.userId, u))
    return map
  }, [users])

  const eventParticipants = useMemo(() => {
    return registrations
      .filter((r) => r.eventId === selectedEvent?.eventId)
      .map((reg) => {
        const user = userMap.get(reg.userId)
        const checkin = checkinMap.get(reg.registrationId)
        let displayStatus
        let badgeVariant

        if (reg.status === 'cancelled') {
          displayStatus = 'Dibatalkan'
          badgeVariant = 'neutral'
        } else if (checkin) {
          displayStatus = 'Terkonfirmasi'
          badgeVariant = 'success'
        } else {
          displayStatus = 'Menunggu'
          badgeVariant = 'warning'
        }

        return {
          ...reg,
          fullName: user?.fullName || 'Peserta',
          email: user?.email || '-',
          checkedIn: Boolean(checkin),
          displayStatus,
          badgeVariant,
        }
      })
  }, [registrations, selectedEvent, userMap, checkinMap])

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return eventParticipants.filter((p) => {
      const matchesSearch =
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.ticketCode.toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'confirmed' && p.displayStatus === 'Terkonfirmasi') ||
        (statusFilter === 'pending' && p.displayStatus === 'Menunggu') ||
        (statusFilter === 'cancelled' && p.displayStatus === 'Dibatalkan')
      return matchesSearch && matchesStatus
    })
  }, [eventParticipants, searchQuery, statusFilter])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredParticipants.length / PAGE_SIZE)
  )
  const safePage = Math.min(currentPage, totalPages)
  const paginatedRows = filteredParticipants.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  const kpiItems = useMemo(() => {
    const notAttendedPlusCancel = stats.notAttendedCount + stats.cancelledCount
    return [
      {
        label: 'Kapasitas Kuota',
        value: formatNumberID(selectedEvent?.quota || 0),
        helper: `Batas maksimum venue ${selectedEvent?.venueShort || ''}`,
      },
      {
        label: 'Pendaftar Terkonfirmasi',
        value: formatNumberID(stats.confirmedCount),
        helper: `${stats.occupancyRate.toFixed(0)}% kuota terpenuhi`,
      },
      {
        label: 'Peserta Hadir (Check-in)',
        value: formatNumberID(stats.checkedInCount),
        valueClassName: 'text-[#15803D]',
        helper: `${stats.attendanceRate.toFixed(1)}% tingkat kehadiran`,
      },
      {
        label: 'Belum Hadir / Batal',
        value: formatNumberID(notAttendedPlusCancel),
        helper: `${stats.notAttendedCount} belum hadir, ${stats.cancelledCount} batal`,
      },
    ]
  }, [selectedEvent, stats])

  // Compute arrival distribution percentages
  const arrivalData = useMemo(() => {
    const buckets = selectedEvent?.arrivalBuckets || []
    const baseSum = buckets.reduce((acc, b) => acc + b.count, 0)
    const diff = Math.max(0, stats.checkedInCount - baseSum)
    const adjusted = buckets.map((b, idx) => ({
      ...b,
      count: idx === buckets.length - 1 ? b.count + diff : b.count,
    }))
    const total = adjusted.reduce((acc, b) => acc + b.count, 0)
    return {
      total,
      buckets: adjusted.map((b) => ({
        ...b,
        pct: total > 0 ? (b.count / total) * 100 : 0,
      })),
    }
  }, [selectedEvent, stats.checkedInCount])

  const handleExportCsv = () => {
    const headers = ['Nama Peserta', 'Email', 'Kode Tiket', 'Kategori', 'Status']
    const rows = filteredParticipants.map((p) => [
      p.fullName,
      p.email,
      p.ticketCode,
      p.tier,
      p.displayStatus,
    ])
    downloadCsv(
      `laporan-${selectedEvent?.eventId || 'event'}.csv`,
      headers,
      rows
    )
    showToast(
      `Laporan CSV untuk "${selectedEvent?.title || 'Event'}" berhasil diunduh.`
    )
  }

  const handleExportPdf = () => {
    showToast(
      `Dokumen PDF rekapitulasi "${selectedEvent?.title || 'Event'}" sedang disiapkan untuk dicetak.`
    )
    window.print()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan & Rekapitulasi Peserta Event"
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2.5 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-4 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
            >
              Ekspor PDF
            </button>
          </>
        }
      />

      {/* Event Selector Inline */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label
          htmlFor="report-event-select"
          className="text-[13.5px] font-medium text-[#475569] shrink-0"
        >
          Pilih Event:
        </label>
        <div className="relative w-full sm:w-[380px]">
          <select
            id="report-event-select"
            value={selectedEventId}
            onChange={(e) => {
              setSearchParams({ eventId: e.target.value }, { replace: true })
              setCurrentPage(1)
            }}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-4 pr-10 py-2.5 text-[13.5px] font-medium text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
          >
            {events.map((ev) => (
              <option key={ev.eventId} value={ev.eventId}>
                {ev.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* 4 KPI Strip */}
      <KpiStrip items={kpiItems} />

      {/* Arrival Distribution Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h2 className="text-[15.5px] font-bold text-[#0F2C3D]">
          Distribusi Kehadiran Berdasarkan Jam Kedatangan
        </h2>
        <p className="text-[12.5px] text-[#64748B] mt-1">
          Total {formatNumberID(arrivalData.total)} peserta tervalidasi
        </p>

        <div className="mt-6 space-y-5">
          {arrivalData.buckets.map((bucket) => (
            <div
              key={bucket.range}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
            >
              <div className="md:col-span-3">
                <div className="text-[13px] font-semibold text-[#0F2C3D] tabular-nums">
                  {bucket.range}
                </div>
                <div className="text-[11.5px] text-[#64748B]">
                  {bucket.label}
                </div>
              </div>

              <div className="md:col-span-6">
                <div className="w-full h-2.5 bg-[#EEF2F6] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#36758F] rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, bucket.pct)}%` }}
                  />
                </div>
              </div>

              <div className="md:col-span-3 md:text-right text-[13px] font-medium text-[#334155] tabular-nums">
                {bucket.count} Peserta ({bucket.pct.toFixed(1)}%)
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Participant Recap Table Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Cari nama, email, atau kode tiket..."
              className="w-full bg-white border border-[#E2E8F0] rounded-lg pl-10 pr-4 py-2 text-[13.5px] text-[#0F2C3D] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F3B52]"
            />
          </div>

          <div className="relative sm:w-44">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2 text-[13px] font-medium text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="confirmed">Terkonfirmasi</option>
              <option value="pending">Menunggu</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
                <th className="py-3.5 px-6">Nama</th>
                <th className="py-3.5 px-4">Kode Tiket</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 px-6 text-center text-[#64748B]"
                  >
                    Tidak ada peserta yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr key={row.registrationId} className="hover:bg-[#FAFBFD]">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-[#0F2C3D]">
                        {row.fullName}
                      </div>
                      <div className="text-[12px] text-[#64748B] mt-0.5">
                        {row.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[13px] text-[#334155] whitespace-nowrap">
                      {row.ticketCode}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      {row.tier}
                    </td>
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <StatusBadge
                        variant={row.badgeVariant}
                        className="min-w-[108px] justify-start"
                      >
                        {row.displayStatus}
                      </StatusBadge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-[12.5px] text-[#64748B]">
            Menampilkan {paginatedRows.length} dari {filteredParticipants.length}{' '}
            peserta tercatat ({formatNumberID(stats.confirmedCount)} total pendaftar event)
          </div>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer ${
                    safePage === page
                      ? 'bg-[#0F3B52] text-white'
                      : 'bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {page}
                </button>
              )
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
