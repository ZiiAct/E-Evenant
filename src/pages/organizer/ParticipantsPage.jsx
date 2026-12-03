import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  ChevronDown,
  Ticket,
  UserPlus,
  CheckCircle2,
  XCircle,
  X,
  RotateCcw,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import KpiStrip from '../../components/KpiStrip'
import StatusBadge from '../../components/StatusBadge'
import TicketQrGraphic from '../../components/TicketQrGraphic'
import { useOrganizer } from '../../context/OrganizerContext'
import {
  downloadCsv,
  formatDateLong,
  formatDateShort,
  formatTimeWib,
} from '../../utils/helpers'

export default function ParticipantsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    events,
    users,
    registrations,
    checkins,
    addParticipantRegistration,
    cancelRegistration,
    restoreRegistration,
    manualCheckinByRegistrationId,
    showToast,
  } = useOrganizer()

  const [searchQuery, setSearchQuery] = useState('')
  const paramEvent = searchParams.get('eventId')
  const eventFilter =
    paramEvent && events.some((e) => e.eventId === paramEvent)
      ? paramEvent
      : 'all'
  const [regStatusFilter, setRegStatusFilter] = useState('all')
  const [checkinFilter, setCheckinFilter] = useState('all')

  const [selectedTicketId, setSelectedTicketId] = useState(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [addForm, setAddForm] = useState({
    fullName: '',
    email: '',
    eventId: events[0]?.eventId || 'evt-01',
    tier: 'Reguler Attendee',
  })
  const [addError, setAddError] = useState('')

  const userMap = useMemo(() => {
    const map = new Map()
    users.forEach((u) => map.set(u.userId, u))
    return map
  }, [users])

  const eventMap = useMemo(() => {
    const map = new Map()
    events.forEach((e) => map.set(e.eventId, e))
    return map
  }, [events])

  const checkinMap = useMemo(() => {
    const map = new Map()
    checkins.forEach((c) => map.set(c.registrationId, c))
    return map
  }, [checkins])

  const enrichedRows = useMemo(() => {
    return registrations.map((reg) => {
      const user = userMap.get(reg.userId)
      const ev = eventMap.get(reg.eventId)
      const checkin = checkinMap.get(reg.registrationId)
      return {
        ...reg,
        fullName: user?.fullName || 'Peserta',
        email: user?.email || '-',
        eventTitle: ev?.title || '-',
        eventDate: ev?.startAt || '',
        eventLocation: ev?.location || '-',
        checkin: checkin || null,
        isCheckedIn: Boolean(checkin),
      }
    })
  }, [registrations, userMap, eventMap, checkinMap])

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return enrichedRows.filter((row) => {
      const matchesSearch =
        !q ||
        row.fullName.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.ticketCode.toLowerCase().includes(q)
      const matchesEvent =
        eventFilter === 'all' || row.eventId === eventFilter
      const matchesRegStatus =
        regStatusFilter === 'all' || row.status === regStatusFilter
      const matchesCheckin =
        checkinFilter === 'all' ||
        (checkinFilter === 'checked_in' && row.isCheckedIn) ||
        (checkinFilter === 'not_checked_in' && !row.isCheckedIn)
      return (
        matchesSearch && matchesEvent && matchesRegStatus && matchesCheckin
      )
    })
  }, [enrichedRows, searchQuery, eventFilter, regStatusFilter, checkinFilter])

  const kpiItems = useMemo(() => {
    const scope =
      eventFilter === 'all'
        ? enrichedRows
        : enrichedRows.filter((r) => r.eventId === eventFilter)
    const confirmed = scope.filter((r) => r.status === 'confirmed').length
    const checked = scope.filter((r) => r.isCheckedIn).length
    const cancelled = scope.filter((r) => r.status === 'cancelled').length

    return [
      {
        label: 'Total Pendaftar',
        value: String(scope.length),
        helper:
          eventFilter === 'all' ? 'Seluruh event terdaftar' : 'Pada event terpilih',
      },
      {
        label: 'Terkonfirmasi',
        value: String(confirmed),
        helper: 'Tiket aktif & valid',
      },
      {
        label: 'Sudah Check-in',
        value: String(checked),
        valueClassName: 'text-[#15803D]',
        helper:
          confirmed > 0
            ? `${((checked / confirmed) * 100).toFixed(1)}% dari terkonfirmasi`
            : '0% kehadiran',
      },
      {
        label: 'Dibatalkan',
        value: String(cancelled),
        helper: 'Tiket nonaktif',
      },
    ]
  }, [enrichedRows, eventFilter])

  const selectedTicket = useMemo(
    () =>
      enrichedRows.find((r) => r.registrationId === selectedTicketId) || null,
    [enrichedRows, selectedTicketId]
  )

  const handleExportCsv = () => {
    const headers = [
      'Nama Peserta',
      'Email',
      'Event',
      'Kode Tiket',
      'Tanggal Daftar',
      'Status Pendaftaran',
      'Status Kehadiran',
    ]
    const rows = filteredRows.map((r) => [
      r.fullName,
      r.email,
      r.eventTitle,
      r.ticketCode,
      formatDateShort(r.registeredAt),
      r.status === 'confirmed' ? 'Terkonfirmasi' : 'Dibatalkan',
      r.isCheckedIn ? 'Sudah Hadir' : 'Belum Hadir',
    ])
    downloadCsv('daftar-peserta-eevenant.csv', headers, rows)
    showToast('Data peserta berhasil diekspor ke file CSV.')
  }

  const handleAddSubmit = (e) => {
    e.preventDefault()
    if (!addForm.fullName.trim()) {
      setAddError('Nama lengkap peserta wajib diisi.')
      return
    }
    if (!addForm.email.trim() || !addForm.email.includes('@')) {
      setAddError('Masukkan alamat email yang valid.')
      return
    }
    setAddError('')
    addParticipantRegistration(addForm)
    setAddForm({
      fullName: '',
      email: '',
      eventId: eventFilter !== 'all' ? eventFilter : events[0]?.eventId || 'evt-01',
      tier: 'Reguler Attendee',
    })
    setIsAddModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Peserta & Tiket"
        subtitle="Pantau seluruh pendaftar, verifikasi tiket unik, dan kelola kehadiran peserta secara langsung."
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
              onClick={() => {
                setAddForm((prev) => ({
                  ...prev,
                  eventId:
                    eventFilter !== 'all'
                      ? eventFilter
                      : events[0]?.eventId || 'evt-01',
                }))
                setAddError('')
                setIsAddModalOpen(true)
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Peserta</span>
            </button>
          </>
        }
      />

      <KpiStrip items={kpiItems} />

      {/* Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-4">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, email, atau kode tiket..."
            className="w-full bg-white border border-[#E2E8F0] rounded-lg pl-10 pr-4 py-2.5 text-[13.5px] text-[#0F2C3D] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F3B52]"
          />
        </div>

        <div className="relative md:col-span-4">
          <select
            value={eventFilter}
            onChange={(e) => {
              const val = e.target.value
              if (val === 'all') {
                setSearchParams({}, { replace: true })
              } else {
                setSearchParams({ eventId: val }, { replace: true })
              }
            }}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
          >
            <option value="all">Semua Event</option>
            {events.map((ev) => (
              <option key={ev.eventId} value={ev.eventId}>
                {ev.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative md:col-span-2">
          <select
            value={regStatusFilter}
            onChange={(e) => setRegStatusFilter(e.target.value)}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="confirmed">Terkonfirmasi</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative md:col-span-2">
          <select
            value={checkinFilter}
            onChange={(e) => setCheckinFilter(e.target.value)}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
          >
            <option value="all">Semua Kehadiran</option>
            <option value="checked_in">Sudah Hadir</option>
            <option value="not_checked_in">Belum Hadir</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Participants Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
                <th className="py-3.5 px-6">Peserta</th>
                <th className="py-3.5 px-4">Event</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Kode Tiket</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Tanggal Daftar</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Pendaftaran</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Kehadiran</th>
                <th className="py-3.5 px-6 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-6 text-center text-[#64748B]"
                  >
                    Tidak ada peserta yang cocok dengan filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.registrationId} className="hover:bg-[#FAFBFD]">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-[#0F2C3D]">
                        {row.fullName}
                      </div>
                      <div className="text-[12px] text-[#64748B] mt-0.5">
                        {row.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="text-[#334155] font-medium truncate">
                        {row.eventTitle}
                      </div>
                      <div className="text-[11.5px] text-[#64748B] mt-0.5">
                        {row.tier}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12.5px] text-[#334155] whitespace-nowrap">
                      {row.ticketCode}
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] tabular-nums whitespace-nowrap">
                      {formatDateShort(row.registeredAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        variant={
                          row.status === 'confirmed' ? 'success' : 'neutral'
                        }
                        size="sm"
                      >
                        {row.status === 'confirmed'
                          ? 'Terkonfirmasi'
                          : 'Dibatalkan'}
                      </StatusBadge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {row.status === 'cancelled' ? (
                        <StatusBadge variant="neutral" size="sm">
                          Tidak Berlaku
                        </StatusBadge>
                      ) : row.isCheckedIn ? (
                        <StatusBadge variant="success" size="sm">
                          Sudah Hadir
                        </StatusBadge>
                      ) : (
                        <StatusBadge variant="warning" size="sm">
                          Belum Hadir
                        </StatusBadge>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTicketId(row.registrationId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          <Ticket className="w-3.5 h-3.5" />
                          <span>Detail Tiket</span>
                        </button>

                        {row.status === 'confirmed' && !row.isCheckedIn && (
                          <button
                            type="button"
                            onClick={() =>
                              manualCheckinByRegistrationId(row.registrationId)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] cursor-pointer"
                            title="Check-in Manual"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Check-in</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-[12.5px] text-[#64748B]">
          <span>
            Menampilkan {filteredRows.length} dari {enrichedRows.length} tiket
            peserta
          </span>
          <span>Klik Detail Tiket untuk QR & tindakan manual</span>
        </div>
      </div>

      {/* Ticket Detail Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-[#0F2C3D]">
                  Detail Tiket Peserta
                </h3>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Kode unik terverifikasi sistem E-Evenant
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicketId(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2C3D] hover:bg-[#F1F5F9] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* QR + Code Block */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <TicketQrGraphic code={selectedTicket.ticketCode} size={132} />
                <div className="text-center sm:text-left min-w-0 flex-1">
                  <StatusBadge variant="neutral" size="sm">
                    {selectedTicket.tierBadge || 'REGULER'}
                  </StatusBadge>
                  <div className="mt-2 text-[17px] font-bold text-[#0F2C3D]">
                    {selectedTicket.fullName}
                  </div>
                  <div className="text-[13px] text-[#64748B] truncate">
                    {selectedTicket.email}
                  </div>
                  <div className="mt-3 text-[11.5px] text-[#64748B]">
                    Kode Tiket
                  </div>
                  <div className="font-mono text-[15px] font-bold text-[#0F3B52]">
                    {selectedTicket.ticketCode}
                  </div>
                </div>
              </div>

              {/* Event & Status Details */}
              <div className="grid grid-cols-2 gap-4 text-[13px]">
                <div className="col-span-2">
                  <div className="text-[11.5px] text-[#64748B]">Acara</div>
                  <div className="font-semibold text-[#0F2C3D] mt-0.5">
                    {selectedTicket.eventTitle}
                  </div>
                  <div className="text-[12px] text-[#64748B]">
                    {formatDateLong(selectedTicket.eventDate)} ·{' '}
                    {selectedTicket.eventLocation}
                  </div>
                </div>

                <div>
                  <div className="text-[11.5px] text-[#64748B]">
                    Status Pendaftaran
                  </div>
                  <div className="mt-1">
                    <StatusBadge
                      variant={
                        selectedTicket.status === 'confirmed'
                          ? 'success'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {selectedTicket.status === 'confirmed'
                        ? 'Terkonfirmasi'
                        : 'Dibatalkan'}
                    </StatusBadge>
                  </div>
                </div>

                <div>
                  <div className="text-[11.5px] text-[#64748B]">
                    Status Check-in
                  </div>
                  <div className="mt-1">
                    {selectedTicket.isCheckedIn ? (
                      <StatusBadge variant="success" size="sm">
                        Hadir ({formatTimeWib(selectedTicket.checkin.checkedInAt)})
                      </StatusBadge>
                    ) : (
                      <StatusBadge variant="warning" size="sm">
                        Belum Check-in
                      </StatusBadge>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
              <div>
                {selectedTicket.status === 'confirmed' ? (
                  <button
                    type="button"
                    onClick={() =>
                      cancelRegistration(selectedTicket.registrationId)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Batalkan Tiket</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      restoreRegistration(selectedTicket.registrationId)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Aktifkan Kembali</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {selectedTicket.status === 'confirmed' &&
                  !selectedTicket.isCheckedIn && (
                    <button
                      type="button"
                      onClick={() =>
                        manualCheckinByRegistrationId(
                          selectedTicket.registrationId
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Check-in Manual</span>
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => setSelectedTicketId(null)}
                  className="px-4 py-2 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Participant Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#0F2C3D]">
                Tambah Peserta Manual
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2C3D] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={addForm.fullName}
                  onChange={(e) =>
                    setAddForm((prev) => ({
                      ...prev,
                      fullName: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Ardiansyah Putra"
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="nama@instansi.co.id"
                  className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                  Pilih Event
                </label>
                <div className="relative">
                  <select
                    value={addForm.eventId}
                    onChange={(e) =>
                      setAddForm((prev) => ({
                        ...prev,
                        eventId: e.target.value,
                      }))
                    }
                    className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
                  >
                    {events.map((ev) => (
                      <option key={ev.eventId} value={ev.eventId}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                  Kategori Tiket
                </label>
                <div className="relative">
                  <select
                    value={addForm.tier}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, tier: e.target.value }))
                    }
                    className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
                  >
                    <option value="Reguler Attendee">Reguler Attendee</option>
                    <option value="Profesional (Full Access)">
                      Profesional (Full Access)
                    </option>
                    <option value="Akademisi / Mahasiswa">
                      Akademisi / Mahasiswa
                    </option>
                    <option value="VIP Speaker / Delegate">
                      VIP Speaker / Delegate
                    </option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {addError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] text-[12.5px] font-medium">
                  {addError}
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] cursor-pointer"
                >
                  Terbitkan Tiket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
