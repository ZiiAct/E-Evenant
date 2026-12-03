import { useRef, useState } from 'react'
import { Upload, Trash2, Eye, EyeOff, ShieldCheck, Bell, User } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { useOrganizer } from '../../context/OrganizerContext'
import { getInitials } from '../../utils/helpers'

function ToggleRow({ title, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div>
        <div className="text-[13.5px] font-semibold text-[#0F2C3D]">
          {title}
        </div>
        <div className="text-[12.5px] text-[#64748B] mt-0.5 leading-relaxed">
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-[#0F3B52]' : 'bg-[#CBD5E1]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform mt-0.5 ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const {
    currentUser,
    preferences,
    updateOrganizerProfile,
    updatePreferences,
    showToast,
  } = useOrganizer()

  const fileInputRef = useRef(null)

  // Profile state
  const [profileForm, setProfileForm] = useState({
    fullName: currentUser.fullName,
    username: currentUser.username,
    email: currentUser.email,
    jobTitle: currentUser.jobTitle || 'Event Lead',
    profilePicture: currentUser.profilePicture || '',
  })
  const [profileError, setProfileError] = useState('')

  // Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPasswords, setShowPasswords] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  // Preferences state
  const [prefForm, setPrefForm] = useState(preferences)

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setProfileError('File harus berupa gambar (JPG, PNG, atau WebP).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setProfileForm((prev) => ({
        ...prev,
        profilePicture: String(reader.result || ''),
      }))
      setProfileError('')
    }
    reader.readAsDataURL(file)
  }

  const handleProfileSubmit = (e) => {
    e.preventDefault()
    if (!profileForm.fullName.trim()) {
      setProfileError('Nama lengkap wajib diisi.')
      return
    }
    if (!profileForm.username.trim()) {
      setProfileError('Username wajib diisi.')
      return
    }
    if (!profileForm.email.trim() || !profileForm.email.includes('@')) {
      setProfileError('Masukkan alamat email yang valid.')
      return
    }
    setProfileError('')
    updateOrganizerProfile(profileForm)
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    if (!passwordForm.currentPassword) {
      setPasswordError('Masukkan kata sandi saat ini terlebih dahulu.')
      return
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('Kata sandi baru minimal terdiri dari 8 karakter.')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak cocok.')
      return
    }
    setPasswordError('')
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
    showToast('Kata sandi akun berhasil diperbarui.')
  }

  const handlePreferencesSubmit = (e) => {
    e.preventDefault()
    updatePreferences(prefForm)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Pengaturan Akun & Organizer"
        subtitle="Kelola profil penyelenggara, keamanan akses, dan preferensi operasional check-in."
      />

      {/* Section 1: Profil Penyelenggara */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7">
        <div className="flex items-center gap-3 pb-5 border-b border-[#E2E8F0]">
          <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#0F3B52] flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[16px] font-bold text-[#0F2C3D]">
              Profil Penyelenggara
            </h2>
            <p className="text-[12.5px] text-[#64748B]">
              Identitas ini ditampilkan pada sidebar dan dicatat sebagai petugas pada log check-in.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
          {/* Avatar Upload Row */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {profileForm.profilePicture ? (
              <img
                src={profileForm.profilePicture}
                alt={profileForm.fullName}
                className="w-16 h-16 rounded-full object-cover border border-[#E2E8F0] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#0F3B52] text-white text-lg font-bold flex items-center justify-center shrink-0">
                {getInitials(profileForm.fullName)}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium text-[#0F3B52] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Foto</span>
                </button>
                {profileForm.profilePicture && (
                  <button
                    type="button"
                    onClick={() =>
                      setProfileForm((prev) => ({
                        ...prev,
                        profilePicture: '',
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
              <p className="text-[11.5px] text-[#64748B] mt-1.5">
                Format JPG atau PNG, disarankan rasio 1:1 (maks. 2MB).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    fullName: e.target.value,
                  }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Username
              </label>
              <input
                type="text"
                value={profileForm.username}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    username: e.target.value,
                  }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Alamat Email
              </label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Peran / Jabatan
              </label>
              <input
                type="text"
                value={profileForm.jobTitle}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    jobTitle: e.target.value,
                  }))
                }
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>
          </div>

          {profileError && (
            <div className="px-4 py-3 rounded-lg bg-[#FEE2E2] text-[#B91C1C] text-[13px] font-medium">
              {profileError}
            </div>
          )}

          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
            >
              Simpan Profil
            </button>
          </div>
        </form>
      </section>

      {/* Section 2: Keamanan Akun */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#0F3B52] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#0F2C3D]">
                Keamanan Akun
              </h2>
              <p className="text-[12.5px] text-[#64748B]">
                Perbarui kata sandi secara berkala untuk menjaga akses panel penyelenggara.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#64748B] hover:text-[#0F2C3D] cursor-pointer"
          >
            {showPasswords ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Sembunyikan</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>Tampilkan</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
              Kata Sandi Saat Ini
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  currentPassword: e.target.value,
                }))
              }
              placeholder="Masukkan kata sandi saat ini"
              className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Kata Sandi Baru
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    newPassword: e.target.value,
                  }))
                }
                placeholder="Minimal 8 karakter"
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1.5">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
                placeholder="Ulangi kata sandi baru"
                className="w-full bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 text-[13.5px] text-[#0F2C3D] focus:outline-none focus:border-[#0F3B52]"
              />
            </div>
          </div>

          {passwordError && (
            <div className="px-4 py-3 rounded-lg bg-[#FEE2E2] text-[#B91C1C] text-[13px] font-medium">
              {passwordError}
            </div>
          )}

          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
            >
              Perbarui Kata Sandi
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Preferensi Check-in & Notifikasi */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-7">
        <div className="flex items-center gap-3 pb-5 border-b border-[#E2E8F0]">
          <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#0F3B52] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[16px] font-bold text-[#0F2C3D]">
              Preferensi Check-in & Notifikasi
            </h2>
            <p className="text-[12.5px] text-[#64748B]">
              Atur perilaku validasi gate scanner dan pemberitahuan kapasitas event.
            </p>
          </div>
        </div>

        <form onSubmit={handlePreferencesSubmit} className="mt-5">
          <div className="divide-y divide-[#E2E8F0]">
            <ToggleRow
              title="Pencegahan Check-in Ganda Ketat"
              description="Otomatis menolak pemindaian ulang tiket yang sudah tercatat masuk ke venue."
              checked={prefForm.strictDuplicateCheck}
              onChange={(val) =>
                setPrefForm((prev) => ({ ...prev, strictDuplicateCheck: val }))
              }
            />
            <ToggleRow
              title="Suara Konfirmasi Scanner"
              description="Aktifkan sinyal audio singkat saat verifikasi tiket berhasil atau gagal."
              checked={prefForm.soundConfirmation}
              onChange={(val) =>
                setPrefForm((prev) => ({ ...prev, soundConfirmation: val }))
              }
            />
            <ToggleRow
              title="Cetak Badge Otomatis"
              description="Langsung mengirim perintah cetak badge peserta setelah tiket tervalidasi."
              checked={prefForm.autoPrintBadge}
              onChange={(val) =>
                setPrefForm((prev) => ({ ...prev, autoPrintBadge: val }))
              }
            />
            <ToggleRow
              title="Peringatan Kuota Penuh"
              description="Tampilkan notifikasi otomatis saat pendaftar event mencapai 90% dan 100% kuota."
              checked={prefForm.quotaWarningAlert}
              onChange={(val) =>
                setPrefForm((prev) => ({ ...prev, quotaWarningAlert: val }))
              }
            />
            <ToggleRow
              title="Ringkasan Laporan Harian via Email"
              description="Kirim rekapitulasi pendaftaran dan kehadiran ke email organizer setiap akhir hari."
              checked={prefForm.dailySummaryEmail}
              onChange={(val) =>
                setPrefForm((prev) => ({ ...prev, dailySummaryEmail: val }))
              }
            />
          </div>

          <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-[13px] font-medium text-white bg-[#0F3B52] rounded-lg hover:bg-[#0B2D40] transition-colors cursor-pointer"
            >
              Simpan Preferensi
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
