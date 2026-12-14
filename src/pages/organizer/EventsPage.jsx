import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  Pencil,
  Eye,
  ChevronDown,
  Trash2,
  QrCode,
  X,
  AlertTriangle,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import KpiStrip from '../../components/KpiStrip'
import StatusBadge from '../../components/StatusBadge'
import { useOrganizer } from '../../context/OrganizerContext'
import {
  extractDateInput,
  extractTimeInput,
  formatDateShort,
  formatNumberID,
} from '../../utils/helpers'

const EMPTY_FORM = {
  title: '',
  categoryId: 'cat-01',
  quota: 100,
  date: '2026-06-15',
  time: '09:00',
  location: '',
  description: '',
  status: 'published',
}

function getEventBadge(ev, stats) {
  if (ev.status === 'closed') {
    return { label: 'SELESAI', variant: 'neutral' }
  }
  if (ev.status === 'cancelled') {
    return { label: 'DIBATALKAN', variant: 'danger' }
  }
  if (ev.status === 'draft') {
    return { label: 'DRAFT', variant: 'neutral' }
  }
  if (stats.isFull) {
    return { label: 'KUOTA PENUH', variant: 'warning' }
  }
  return { label: 'AKTIF', variant: 'success' }
}

export default function EventsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    events,
    categories,
    getEventStats,
    createEvent,
    updateEvent,
    deleteEvent,
  } = useOrganizer()

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const initialModeParam = searchParams.get('mode')
  const initialEditParam = searchParams.get('edit')
  const initialTargetEvent =
    events.find((e) => e.eventId === initialEditParam) ||
    events.find((e) => e.eventId === 'evt-02') ||
    events[0]

  const [formMode, setFormMode] = useState(
    initialModeParam === 'create' ? 'create' : 'edit'
  ) // 'edit' | 'create'
  const [editingEventId, setEditingEventId] = useState(
    initialModeParam === 'create' ? null : initialTargetEvent?.eventId || null
  )
  const [formData, setFormData] = useState(() => {
    if (initialModeParam === 'create' || !initialTargetEvent) {
      return {
        ...EMPTY_FORM,
        categoryId: categories[0]?.categoryId || 'cat-01',
      }
    }
    return {
      title: initialTargetEvent.title,
      categoryId: initialTargetEvent.categoryId,
      quota: initialTargetEvent.quota,
      date: extractDateInput(initialTargetEvent.startAt),
      time: extractTimeInput(initialTargetEvent.startAt),
      location: initialTargetEvent.location,
      description: initialTargetEvent.description,
      status: initialTargetEvent.status,
    }
  })
  const [formError, setFormError] = useState('')
  const [isFormModalOpen, setIsFormModalOpen] = useState(
    initialModeParam === 'create' || Boolean(initialEditParam)
  )
  const [deleteTarget, setDeleteTarget] = useState(null)

  const loadEventToForm = (ev) => {
    if (!ev) return
    setFormMode('edit')
    setEditingEventId(ev.eventId)
    setFormData({
      title: ev.title,
      categoryId: ev.categoryId,
      quota: ev.quota,
      date: extractDateInput(ev.startAt),
      time: extractTimeInput(ev.startAt),
      location: ev.location,
      description: ev.description,
      status: ev.status,
    })
    setFormError('')
    setIsFormModalOpen(true)
  }

  const startCreateMode = () => {
    setFormMode('create')
    setEditingEventId(null)
    setFormData({
      ...EMPTY_FORM,
      categoryId: categories[0]?.categoryId || 'cat-01',
    })
    setFormError('')
    setIsFormModalOpen(true)
  }

  // Scroll to form when navigated with ?mode=create or ?edit=evt-xx
  useEffect(() => {
    const modeParam = searchParams.get('mode')
    const editParam = searchParams.get('edit')
    if (modeParam === 'create' || editParam) {
      setSearchParams({}, { replace: true })
    }
    return undefined
  }, [searchParams, setSearchParams])

  const kpiItems = useMemo(() => {
    const activeEvents = events.filter((e) => e.status === 'published')
    let totalConfirmed = 0
    let totalQuota = 0
    let fullCount = 0

    events.forEach((ev) => {
      const stats = getEventStats(ev.eventId)
      totalConfirmed += stats.confirmedCount
      totalQuota += ev.quota
      if (ev.status === 'published' && stats.isFull) {
        fullCount += 1
      }
    })

    const occupancy = totalQuota > 0 ? (totalConfirmed / totalQuota) * 100 : 0
    const occupancyLabel =
      occupancy >= 75 ? 'Tinggi' : occupancy >= 45 ? 'Sedang' : 'Rendah'

    return [
      {
        label: 'Total Event Aktif',
        value: String(activeEvents.length),
        helper: `dari ${events.length} terdaftar`,
      },
      {
        label: 'Akumulasi Peserta',
        value: formatNumberID(totalConfirmed),
        helper: `/ ${formatNumberID(totalQuota)} Kuota Total`,
      },
      {
        label: 'Tingkat Okupansi',
        value: `${occupancy.toFixed(1)}%`,
        helper: occupancyLabel,
      },
      {
        label: 'Perlu Tindakan',
        value: String(fullCount),
        helper: 'Kuota Penuh',
      },
    ]
  }, [events, getEventStats])

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const stats = getEventStats(ev.eventId)
      const q = searchQuery.trim().toLowerCase()
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q)
      const matchesCategory =
        categoryFilter === 'all' || ev.categoryId === categoryFilter

      let matchesStatus = true
      if (statusFilter === 'active') {
        matchesStatus = ev.status === 'published' && !stats.isFull
      } else if (statusFilter === 'full') {
        matchesStatus = ev.status === 'published' && stats.isFull
      } else if (statusFilter === 'closed') {
        matchesStatus = ev.status === 'closed'
      } else if (statusFilter === 'draft') {
        matchesStatus = ev.status === 'draft'
      } else if (statusFilter === 'cancelled') {
        matchesStatus = ev.status === 'cancelled'
      }

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [events, searchQuery, categoryFilter, statusFilter, getEventStats])

  const editingEvent = useMemo(
    () => events.find((e) => e.eventId === editingEventId) || null,
    [events, editingEventId]
  )

  const minRegisteredCount = useMemo(() => {
    if (formMode !== 'edit' || !editingEvent) return 1
    return Math.max(1, getEventStats(editingEvent.eventId).confirmedCount)
  }, [formMode, editingEvent, getEventStats])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      setFormError('Nama event wajib diisi.')
      return
    }
    if (!formData.location.trim()) {
      setFormError('Lokasi atau platform acara wajib diisi.')
      return
    }
    const quotaNum = Number(formData.quota)
    if (Number.isNaN(quotaNum) || quotaNum < 1) {
      setFormError('Kuota peserta harus berupa angka minimal 1.')
      return
    }
    if (formMode === 'edit' && quotaNum < minRegisteredCount) {
      setFormError(
        `Kuota tidak boleh kurang dari ${minRegisteredCount} peserta yang sudah terdaftar.`
      )
      return
    }

    setFormError('')
    if (formMode === 'create') {
      createEvent(formData)
      setIsFormModalOpen(false)
    } else if (editingEventId) {
      updateEvent(editingEventId, formData)
      setIsFormModalOpen(false)
    }
  }

  const handleCancelForm = () => {
    setFormError('')
    setIsFormModalOpen(false)
  }

  const confirmDeleteEvent = () => {
    if (!deleteTarget) return
    const deleted = deleteEvent(deleteTarget.eventId)
    if (deleted) {
      setDeleteTarget(null)
      const fallback = events.find((ev) => ev.eventId !== deleteTarget.eventId)
      if (fallback) loadEventToForm(fallback)
      setIsFormModalOpen(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Event & Seminar"
        subtitle="Kelola jadwal publikasi, kuota pendaftaran, dan verifikasi tiket gate scanner secara realtime."
        actions={
          <button
            type="button"
            onClick={startCreateMode}
            className="px-4 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
          >
            Buat Event Baru
          </button>
        }
      />

      <KpiStrip items={kpiItems} />

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama event, lokasi, kota..."
            className="w-full bg-white border border-[#E2E8F0] rounded-lg pl-10 pr-4 py-2.5 text-[13.5px] text-[#0F2C3D] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F3B52]"
          />
        </div>

        <div className="relative sm:w-52">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.categoryId} value={cat.categoryId}>
                {cat.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative sm:w-48">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="full">Kuota Penuh</option>
            <option value="closed">Selesai</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
                <th className="py-3.5 px-6">Nama Event</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Tanggal</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Kuota</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-center">Status</th>
                <th className="py-3.5 px-6 whitespace-nowrap text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 px-6 text-center text-[#64748B]"
                  >
                    Tidak ada event yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => {
                  const stats = getEventStats(ev.eventId)
                  const badge = getEventBadge(ev, stats)
                  const isSelected =
                    formMode === 'edit' && editingEventId === ev.eventId
                  const unitSuffix = ev.unitLabel === 'Tim' ? ' Tim' : ''

                  return (
                    <tr
                      key={ev.eventId}
                      className={`transition-colors ${
                        isSelected ? 'bg-[#F8FAFC]' : 'hover:bg-[#FAFBFD]'
                      }`}
                    >
                      <td className="py-4 px-6 font-medium text-[#0F2C3D]">
                        <div>{ev.title}</div>
                        <div className="text-[12px] font-normal text-[#64748B] mt-0.5">
                          {ev.venueShort || ev.location}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-[#64748B] whitespace-nowrap tabular-nums">
                        {formatDateShort(ev.startAt)}
                      </td>
                      <td className="py-4 px-4 text-[#334155] font-medium whitespace-nowrap tabular-nums">
                        {stats.confirmedCount} / {ev.quota}
                        {unitSuffix}
                      </td>
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <StatusBadge variant={badge.variant} className="min-w-[104px]">
                          {badge.label}
                        </StatusBadge>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/organizer/checkin?eventId=${ev.eventId}`)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Check-in</span>
                          </button>
                          {ev.status === 'closed' ? (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/organizer/reports?eventId=${ev.eventId}`)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Lihat</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => loadEventToForm(ev)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-[12.5px] text-[#64748B]">
          <span>
            Menampilkan {filteredEvents.length === 0 ? 0 : 1}-
            {filteredEvents.length} dari {events.length} total event
          </span>
          <span className="font-medium text-[#475569]">
            {filteredEvents.length} Acara
          </span>
        </div>
      </div>

      {/* Create / Edit Event Modal */}
      {isFormModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <section className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 sm:p-7">
            <div className="pb-5 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-bold text-[#0F2C3D]">
                  {formMode === 'create'
                    ? 'Buat Event Baru'
                    : `Edit Event: ${editingEvent?.title || ''}`}
                </h2>
                <p className="text-[12.5px] text-[#64748B] mt-1">
                  Informasi acara
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelForm}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2C3D] hover:bg-[#F1F5F9] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Nama Event */}
          <div>
            <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
              Nama Event
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Contoh: Seminar Nasional Teknologi AI 2026"
              className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
            />
          </div>

          {/* 4-column Metadata Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Kategori Acara
              </label>
              <div className="relative">
                <select
                  value={formData.categoryId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      categoryId: e.target.value,
                    }))
                  }
                  className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat.categoryId} value={cat.categoryId}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Kuota Total Peserta
              </label>
              <input
                type="number"
                min={formMode === 'edit' ? minRegisteredCount : 1}
                value={formData.quota}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, quota: e.target.value }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] tabular-nums focus:outline-none focus:border-[#0F3B52]"
              />
              {formMode === 'edit' && (
                <p className="mt-1.5 text-[11.5px] text-[#64748B]">
                  Minimum {minRegisteredCount} peserta yang sudah terdaftar.
                </p>
              )}
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Tanggal Acara
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] tabular-nums focus:outline-none focus:border-[#0F3B52]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Waktu Mulai
              </label>
              <input
                type="time"
                value={formData.time}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, time: e.target.value }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] tabular-nums focus:outline-none focus:border-[#0F3B52]"
              />
            </div>
          </div>

          {/* Lokasi & Status */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-3">
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Lokasi / Platform
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="Contoh: Creative Hub Kuningan, Jl. H.R. Rasuna Said Kav. 8"
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Status Publikasi
              </label>
              <div className="relative">
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="w-full appearance-none bg-white border border-[#E2E8F0] rounded-lg pl-3.5 pr-9 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] cursor-pointer"
                >
                  <option value="published">Published (Aktif)</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Selesai (Closed)</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Deskripsi */}
          <div>
            <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
              Deskripsi Acara
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Tuliskan ringkasan materi, target audiens, atau agenda utama acara..."
              className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] resize-y"
            />
          </div>

          {formError && (
            <div className="px-4 py-3 rounded-lg bg-[#FEE2E2] text-[#B91C1C] text-[13px] font-medium">
              {formError}
            </div>
          )}

          {/* Form Footer Actions */}
          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
            {formMode === 'edit' && editingEvent ? (
              <button
                type="button"
                onClick={() => setDeleteTarget(editingEvent)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus Event</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCancelForm}
              className="px-5 py-2.5 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
            >
              {formMode === 'create' ? 'Simpan Event Baru' : 'Simpan Perubahan'}
            </button>
            </div>
          </div>
        </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E8E0] rounded-xl max-w-md w-full p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-[#0F2C3D]">
                  Hapus Event?
                </h3>
                <p className="text-[13.5px] text-[#475569] mt-1 leading-relaxed">
                  Event <span className="font-semibold text-[#0F2C3D]">{deleteTarget.title}</span> beserta data pendaftaran, check-in, dan log terkait akan dihapus permanen.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteEvent}
                className="px-4 py-2 text-[13px] font-medium text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
