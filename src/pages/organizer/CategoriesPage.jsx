import { useMemo, useState } from 'react'
import { Search, Pencil, Trash2, Plus, AlertTriangle, X } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import KpiStrip from '../../components/KpiStrip'
import StatusBadge from '../../components/StatusBadge'
import { useOrganizer } from '../../context/OrganizerContext'

export default function CategoriesPage() {
  const {
    categories,
    events,
    createCategory,
    updateCategory,
    deleteCategory,
  } = useOrganizer()

  const [searchQuery, setSearchQuery] = useState('')
  const [formMode, setFormMode] = useState('create') // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({ name: '', description: '' })
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)

  const categoryRows = useMemo(() => {
    return categories.map((cat) => {
      const eventCount = events.filter(
        (ev) => ev.categoryId === cat.categoryId
      ).length
      return { ...cat, eventCount }
    })
  }, [categories, events])

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return categoryRows
    return categoryRows.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q)
    )
  }, [categoryRows, searchQuery])

  const kpiItems = useMemo(() => {
    const mostActive = [...categoryRows].sort(
      (a, b) => b.eventCount - a.eventCount
    )[0]
    const usedCategoryCount = categoryRows.filter((c) => c.eventCount > 0).length

    return [
      {
        label: 'Total Kategori',
        value: String(categories.length),
        helper: `${usedCategoryCount} kategori aktif dipakai event`,
      },
      {
        label: 'Kategori Teraktif',
        value: mostActive ? mostActive.name : '-',
        helper: mostActive
          ? `${mostActive.eventCount} event terdaftar`
          : 'Belum ada event',
      },
      {
        label: 'Total Event Terkategori',
        value: String(events.length),
        helper: '100% terklasifikasi rapi',
      },
    ]
  }, [categoryRows, categories.length, events.length])

  const startCreate = () => {
    setFormMode('create')
    setEditingId(null)
    setFormData({ name: '', description: '' })
    setFormError('')
    setIsFormModalOpen(true)
  }

  const startEdit = (cat) => {
    setFormMode('edit')
    setEditingId(cat.categoryId)
    setFormData({ name: cat.name, description: cat.description })
    setFormError('')
    setIsFormModalOpen(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmedName = formData.name.trim()
    if (!trimmedName) {
      setFormError('Nama kategori wajib diisi.')
      return
    }
    if (!formData.description.trim()) {
      setFormError('Deskripsi kategori wajib diisi.')
      return
    }
    const isDuplicate = categories.some(
      (c) =>
        c.name.toLowerCase() === trimmedName.toLowerCase() &&
        c.categoryId !== editingId
    )
    if (isDuplicate) {
      setFormError(`Kategori "${trimmedName}" sudah tersedia.`)
      return
    }

    setFormError('')
    if (formMode === 'create') {
      createCategory(formData)
      setFormData({ name: '', description: '' })
      setIsFormModalOpen(false)
    } else if (editingId) {
      updateCategory(editingId, formData)
      setFormMode('create')
      setEditingId(null)
      setFormData({ name: '', description: '' })
      setIsFormModalOpen(false)
    }
  }

  const handleRequestDelete = (cat) => {
    if (cat.eventCount > 0) {
      deleteCategory(cat.categoryId)
      return
    }
    setDeleteTarget(cat)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    const deleted = deleteCategory(deleteTarget.categoryId)
    if (deleted && editingId === deleteTarget.categoryId) {
      setFormMode('create')
      setEditingId(null)
      setFormData({ name: '', description: '' })
    }
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Kategori Event"
        subtitle="Kelola klasifikasi topik seminar, workshop, dan kompetisi agar katalog acara tetap terstruktur."
        actions={
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori</span>
          </button>
        }
      />

      <KpiStrip items={kpiItems} />

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama atau deskripsi kategori..."
          className="w-full bg-white border border-[#E2E8F0] rounded-lg pl-10 pr-4 py-2.5 text-[13.5px] text-[#0F2C3D] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F3B52]"
        />
      </div>

      {/* Categories Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
                <th className="py-3.5 px-6">Nama Kategori</th>
                <th className="py-3.5 px-4">Deskripsi</th>
                <th className="py-3.5 px-4 text-center whitespace-nowrap">
                  Jumlah Event
                </th>
                <th className="py-3.5 px-6 text-right whitespace-nowrap">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {filteredCategories.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 px-6 text-center text-[#64748B]"
                  >
                    Tidak ada kategori yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredCategories.map((cat) => {
                  const isEditing =
                    formMode === 'edit' && editingId === cat.categoryId
                  return (
                    <tr
                      key={cat.categoryId}
                      className={`transition-colors ${
                        isEditing ? 'bg-[#F8FAFC]' : 'hover:bg-[#FAFBFD]'
                      }`}
                    >
                      <td className="py-4 px-6 font-semibold text-[#0F2C3D] whitespace-nowrap">
                        {cat.name}
                      </td>
                      <td className="py-4 px-4 text-[#475569] max-w-md leading-relaxed">
                        {cat.description}
                      </td>
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <StatusBadge
                          variant={cat.eventCount > 0 ? 'success' : 'neutral'}
                        >
                          {cat.eventCount} Event
                        </StatusBadge>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDelete(cat)}
                            title={
                              cat.eventCount > 0
                                ? `Tidak dapat dihapus — masih dipakai ${cat.eventCount} event`
                                : 'Hapus kategori'
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium rounded-lg border transition-colors cursor-pointer ${
                              cat.eventCount > 0
                                ? 'text-[#94A3B8] bg-[#F8FAFC] border-[#E2E8F0]'
                                : 'text-[#B91C1C] bg-white border-[#FECACA] hover:bg-[#FEF2F2]'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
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
            Menampilkan {filteredCategories.length} dari {categories.length}{' '}
            kategori
          </span>
          <span>Kategori yang masih dipakai event dilindungi dari penghapusan</span>
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      {isFormModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <section className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-7">
            <div className="pb-5 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-bold text-[#0F2C3D]">
                  {formMode === 'create'
                    ? 'Tambah Kategori Baru'
                    : `Edit Kategori: ${formData.name || ''}`}
                </h2>
                <p className="text-[12.5px] text-[#64748B] mt-1">
                  Kategori baru akan langsung tersedia pada form pembuatan dan filter event.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2C3D] hover:bg-[#F1F5F9] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
              Nama Kategori
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Contoh: Bootcamp, Talkshow, Konferensi"
              className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
              Deskripsi Kategori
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
              placeholder="Jelaskan jenis acara dan cakupan topik yang termasuk dalam kategori ini..."
              className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52] resize-y"
            />
          </div>

          {formError && (
            <div className="px-4 py-3 rounded-lg bg-[#FEE2E2] text-[#B91C1C] text-[13px] font-medium">
              {formError}
            </div>
          )}

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setFormMode('create')
                setEditingId(null)
                setFormData({ name: '', description: '' })
                setFormError('')
                setIsFormModalOpen(false)
              }}
              className="px-5 py-2.5 text-[13px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] cursor-pointer"
            >
              {formMode === 'create' ? 'Simpan Kategori' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
          </section>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-[#0F2C3D]">
                  Hapus Kategori?
                </h3>
                <p className="text-[13.5px] text-[#475569] mt-1 leading-relaxed">
                  Kategori <span className="font-semibold text-[#0F2C3D]">{deleteTarget.name}</span> belum digunakan oleh event mana pun dan akan dihapus permanen.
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
                onClick={confirmDelete}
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
