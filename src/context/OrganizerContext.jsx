import { createContext, useContext, useMemo, useState, useCallback } from 'react'
import {
  initialUsers,
  initialCategories,
  initialEvents,
  initialRegistrations,
  initialCheckins,
  initialScanLogs,
  initialPreferences,
} from '../data/mockData'
import { formatTimeShort, generateTicketCode } from '../utils/helpers'
import { useAuth } from './AuthContext'

const OrganizerContext = createContext(null)

export function OrganizerProvider({ children }) {
  const { user: authUser } = useAuth()
  const [users, setUsers] = useState(initialUsers)
  const [profileOverrides, setProfileOverrides] = useState({})
  const [categories, setCategories] = useState(initialCategories)
  const [events, setEvents] = useState(initialEvents)
  const [registrations, setRegistrations] = useState(initialRegistrations)
  const [checkins, setCheckins] = useState(initialCheckins)
  const [scanLogs, setScanLogs] = useState(initialScanLogs)
  const [preferences, setPreferences] = useState(initialPreferences)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, variant = 'success') => {
    setToast({ id: Date.now(), message, variant })
    window.clearTimeout(window.__eevenantToastTimer)
    window.__eevenantToastTimer = window.setTimeout(() => {
      setToast(null)
    }, 3400)
  }, [])

  const dismissToast = useCallback(() => {
    setToast(null)
  }, [])

  const currentUser = useMemo(() => {
    const baseUser = authUser
      ? {
          userId: String(authUser.id),
          username: authUser.username,
          fullName: authUser.fullName,
          email: authUser.email,
          role: authUser.role,
          jobTitle: authUser.jobTitle || 'Event Lead',
          profilePicture: authUser.profilePictureUrl || '',
        }
      : users.find((u) => u.role === 'organizer') ||
        users[0] || {
          userId: '',
          username: '',
          fullName: '',
          email: '',
          role: 'participant',
          jobTitle: '',
          profilePicture: '',
        }

    const override = baseUser.userId ? profileOverrides[baseUser.userId] : null
    return override ? { ...baseUser, ...override } : baseUser
  }, [authUser, users, profileOverrides])

  const getEventStats = useCallback(
    (eventId) => {
      const ev = events.find((e) => e.eventId === eventId)
      if (!ev) {
        return {
          confirmedCount: 0,
          cancelledCount: 0,
          checkedInCount: 0,
          notAttendedCount: 0,
          occupancyRate: 0,
          attendanceRate: 0,
          isFull: false,
        }
      }
      const eventRegs = registrations.filter((r) => r.eventId === eventId)
      const confirmedRegs = eventRegs.filter((r) => r.status === 'confirmed')
      const cancelledRegs = eventRegs.filter((r) => r.status === 'cancelled')
      const checkedInRegIds = new Set(checkins.map((c) => c.registrationId))
      const liveCheckins = confirmedRegs.filter((r) =>
        checkedInRegIds.has(r.registrationId)
      ).length

      const confirmedCount = Math.min(
        ev.quota,
        (ev.baseConfirmedOffset || 0) + confirmedRegs.length
      )
      const cancelledCount = (ev.baseCancelledOffset || 0) + cancelledRegs.length
      const checkedInCount = Math.min(
        confirmedCount,
        (ev.baseCheckinOffset || 0) + liveCheckins
      )
      const notAttendedCount = Math.max(0, confirmedCount - checkedInCount)
      const occupancyRate =
        ev.quota > 0 ? Math.min(100, (confirmedCount / ev.quota) * 100) : 0
      const attendanceRate =
        confirmedCount > 0 ? (checkedInCount / confirmedCount) * 100 : 0

      return {
        confirmedCount,
        cancelledCount,
        checkedInCount,
        notAttendedCount,
        occupancyRate,
        attendanceRate,
        isFull: confirmedCount >= ev.quota && ev.quota > 0,
      }
    },
    [events, registrations, checkins]
  )

  // --- EVENT CRUD ---
  const createEvent = useCallback(
    (payload) => {
      const newEvent = {
        eventId: `evt-${Date.now()}`,
        categoryId: payload.categoryId,
        title: payload.title.trim(),
        description: payload.description.trim(),
        posterUrl: payload.posterUrl || '',
        startAt: `${payload.date}T${payload.time || '09:00'}:00+07:00`,
        endAt: `${payload.date}T16:00:00+07:00`,
        location: payload.location.trim(),
        venueShort: payload.location.split(',')[0].trim(),
        quota: Number(payload.quota),
        status: payload.status || 'published',
        gateReady: Boolean(payload.gateReady),
        unitLabel: payload.unitLabel || 'Peserta',
        baseConfirmedOffset: 0,
        baseCheckinOffset: 0,
        baseCancelledOffset: 0,
        arrivalBuckets: [
          { range: '08:00 - 08:30', label: 'Gate Awal', count: 0 },
          { range: '08:30 - 09:00', label: 'Puncak Kedatangan', count: 0 },
          { range: '09:00 - 09:30', label: 'Sesi Reguler', count: 0 },
        ],
      }
      setEvents((prev) => [newEvent, ...prev])
      showToast(`Event "${newEvent.title}" berhasil dibuat.`)
      return newEvent
    },
    [showToast]
  )

  const updateEvent = useCallback(
    (eventId, payload) => {
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.eventId !== eventId) return ev
          return {
            ...ev,
            title: payload.title.trim(),
            categoryId: payload.categoryId,
            quota: Number(payload.quota),
            startAt: `${payload.date}T${payload.time || '09:00'}:00+07:00`,
            location: payload.location.trim(),
            venueShort: payload.location.split(',')[0].trim(),
            description: payload.description.trim(),
            status: payload.status || ev.status,
          }
        })
      )
      showToast(`Perubahan pada "${payload.title.trim()}" berhasil disimpan.`)
    },
    [showToast]
  )

  const deleteEvent = useCallback(
    (eventId) => {
      const target = events.find((ev) => ev.eventId === eventId)
      if (!target) return false

      const registrationIds = new Set(
        registrations
          .filter((registration) => registration.eventId === eventId)
          .map((registration) => registration.registrationId)
      )

      setEvents((prev) => prev.filter((ev) => ev.eventId !== eventId))
      setRegistrations((prev) =>
        prev.filter((registration) => registration.eventId !== eventId)
      )
      setCheckins((prev) =>
        prev.filter((checkin) => !registrationIds.has(checkin.registrationId))
      )
      setScanLogs((prev) => prev.filter((log) => log.eventId !== eventId))
      showToast(`Event "${target.title}" berhasil dihapus.`)
      return true
    },
    [events, registrations, showToast]
  )

  // --- CATEGORY CRUD ---
  const createCategory = useCallback(
    (payload) => {
      const newCategory = {
        categoryId: `cat-${Date.now()}`,
        name: payload.name.trim(),
        description: payload.description.trim(),
      }
      setCategories((prev) => [...prev, newCategory])
      showToast(`Kategori "${newCategory.name}" berhasil ditambahkan.`)
      return newCategory
    },
    [showToast]
  )

  const updateCategory = useCallback(
    (categoryId, payload) => {
      setCategories((prev) =>
        prev.map((cat) =>
          cat.categoryId === categoryId
            ? {
              ...cat,
              name: payload.name.trim(),
              description: payload.description.trim(),
            }
            : cat
        )
      )
      showToast(`Kategori "${payload.name.trim()}" berhasil diperbarui.`)
    },
    [showToast]
  )

  const deleteCategory = useCallback(
    (categoryId) => {
      const inUseCount = events.filter((e) => e.categoryId === categoryId).length
      if (inUseCount > 0) {
        showToast(
          `Kategori tidak dapat dihapus karena masih digunakan oleh ${inUseCount} event.`,
          'warning'
        )
        return false
      }
      const target = categories.find((c) => c.categoryId === categoryId)
      setCategories((prev) => prev.filter((c) => c.categoryId !== categoryId))
      showToast(`Kategori "${target?.name || ''}" berhasil dihapus.`)
      return true
    },
    [events, categories, showToast]
  )

  // --- PARTICIPANT / REGISTRATION MUTATIONS ---
  const addParticipantRegistration = useCallback(
    ({ fullName, email, eventId, tier = 'Reguler Attendee' }) => {
      const trimmedEmail = email.trim().toLowerCase()
      let existingUser = users.find(
        (u) => u.email.toLowerCase() === trimmedEmail
      )
      let userId = existingUser?.userId

      if (!existingUser) {
        userId = `usr-p-${Date.now()}`
        const username = trimmedEmail.split('@')[0] || `user${Date.now()}`
        const newUser = {
          userId,
          username,
          fullName: fullName.trim(),
          email: trimmedEmail,
          role: 'participant',
          profilePicture: '',
        }
        setUsers((prev) => [...prev, newUser])
      }

      const ticketCode = generateTicketCode(eventId, userId)
      const newReg = {
        registrationId: `reg-${Date.now()}`,
        eventId,
        userId,
        ticketCode,
        tier,
        tierBadge: tier.toLowerCase().includes('vip') ? 'TIER VIP' : 'REGULER',
        status: 'confirmed',
        registeredAt: new Date().toISOString(),
      }
      setRegistrations((prev) => [newReg, ...prev])
      showToast(`Peserta ${fullName.trim()} terdaftar dengan kode ${ticketCode}.`)
      return newReg
    },
    [users, showToast]
  )

  const cancelRegistration = useCallback(
    (registrationId) => {
      setRegistrations((prev) =>
        prev.map((r) =>
          r.registrationId === registrationId ? { ...r, status: 'cancelled' } : r
        )
      )
      showToast('Status pendaftaran peserta diubah menjadi Dibatalkan.', 'warning')
    },
    [showToast]
  )

  const restoreRegistration = useCallback(
    (registrationId) => {
      setRegistrations((prev) =>
        prev.map((r) =>
          r.registrationId === registrationId ? { ...r, status: 'confirmed' } : r
        )
      )
      showToast('Pendaftaran peserta diaktifkan kembali.')
    },
    [showToast]
  )

  // --- CHECK-IN VERIFICATION ---
  const verifyTicket = useCallback(
    (rawCode, activeEventId) => {
      const code = rawCode.trim().toUpperCase()
      const nowIso = new Date().toISOString()
      const nowTime = formatTimeShort(nowIso)

      if (!code) {
        return {
          outcome: 'INVALID',
          message: 'Masukkan kode tiket terlebih dahulu.',
          ticketCode: '',
        }
      }

      const reg = registrations.find(
        (r) => r.ticketCode.toUpperCase() === code
      )

      if (!reg) {
        return {
          outcome: 'INVALID',
          message: 'Kode tiket tidak ditemukan dalam sistem E-Evenant.',
          ticketCode: code,
          checkedAt: nowIso,
          officerName: currentUser.fullName,
        }
      }

      const participant = users.find((u) => u.userId === reg.userId)
      const event = events.find((e) => e.eventId === reg.eventId)

      if (activeEventId && reg.eventId !== activeEventId) {
        return {
          outcome: 'INVALID',
          message: `Tiket ini terdaftar untuk "${event?.title || 'event lain'}", bukan event yang sedang dipilih.`,
          ticketCode: reg.ticketCode,
          participant,
          registration: reg,
          event,
          checkedAt: nowIso,
          officerName: currentUser.fullName,
        }
      }

      if (reg.status === 'cancelled') {
        return {
          outcome: 'INVALID',
          message: 'Tiket ini telah dibatalkan dan tidak berlaku untuk masuk venue.',
          ticketCode: reg.ticketCode,
          participant,
          registration: reg,
          event,
          checkedAt: nowIso,
          officerName: currentUser.fullName,
        }
      }

      const existingCheckin = checkins.find(
        (c) => c.registrationId === reg.registrationId
      )

      if (existingCheckin) {
        const duplicateLog = {
          logId: `log-${Date.now()}`,
          eventId: reg.eventId,
          time: nowTime,
          ticketCode: reg.ticketCode,
          participantName: participant?.fullName || 'Peserta',
          status: 'SUDAH DIPAKAI',
        }
        setScanLogs((prev) => [duplicateLog, ...prev])
        return {
          outcome: 'DUPLICATE',
          message: `Tiket sudah digunakan check-in pada ${formatTimeShort(existingCheckin.checkedInAt)} WIB. Pencegahan check-in ganda aktif.`,
          ticketCode: reg.ticketCode,
          participant,
          registration: reg,
          event,
          checkedAt: existingCheckin.checkedInAt,
          officerName: existingCheckin.officerName,
        }
      }

      // Record valid new check-in
      const newCheckin = {
        checkinId: `chk-${Date.now()}`,
        registrationId: reg.registrationId,
        checkedInAt: nowIso,
        officerName: currentUser.fullName,
      }
      setCheckins((prev) => [newCheckin, ...prev])

      const successLog = {
        logId: `log-${Date.now()}`,
        eventId: reg.eventId,
        time: nowTime,
        ticketCode: reg.ticketCode,
        participantName: participant?.fullName || 'Peserta',
        status: 'BERHASIL',
      }
      setScanLogs((prev) => [successLog, ...prev])

      return {
        outcome: 'SUCCESS',
        message: 'Silakan izinkan peserta masuk ke Main Hall',
        ticketCode: reg.ticketCode,
        participant,
        registration: reg,
        event,
        checkedAt: nowIso,
        officerName: currentUser.fullName,
      }
    },
    [registrations, users, events, checkins, currentUser]
  )

  const manualCheckinByRegistrationId = useCallback(
    (registrationId) => {
      const reg = registrations.find((r) => r.registrationId === registrationId)
      if (!reg) return null
      const result = verifyTicket(reg.ticketCode, reg.eventId)
      if (result.outcome === 'SUCCESS') {
        showToast(
          `Check-in manual berhasil untuk ${result.participant?.fullName || reg.ticketCode}.`
        )
      } else if (result.outcome === 'DUPLICATE') {
        showToast('Peserta ini sudah melakukan check-in sebelumnya.', 'warning')
      } else {
        showToast(result.message, 'danger')
      }
      return result
    },
    [registrations, verifyTicket, showToast]
  )

  // --- PROFILE & SETTINGS ---
  const updateOrganizerProfile = useCallback(
    (payload) => {
      const nextFields = {
        fullName: payload.fullName.trim(),
        username: payload.username.trim(),
        email: payload.email.trim(),
        jobTitle: payload.jobTitle?.trim() || currentUser.jobTitle,
        profilePicture:
          payload.profilePicture !== undefined
            ? payload.profilePicture
            : currentUser.profilePicture,
      }
      setProfileOverrides((prev) => ({
        ...prev,
        [currentUser.userId]: nextFields,
      }))
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === currentUser.userId ? { ...u, ...nextFields } : u
        )
      )
      showToast('Profil penyelenggara berhasil diperbarui.')
    },
    [
      currentUser.userId,
      currentUser.jobTitle,
      currentUser.profilePicture,
      showToast,
    ]
  )

  const updatePreferences = useCallback(
    (nextPrefs) => {
      setPreferences(nextPrefs)
      showToast('Preferensi check-in & notifikasi disimpan.')
    },
    [showToast]
  )

  const value = useMemo(
    () => ({
      currentUser,
      users,
      categories,
      events,
      registrations,
      checkins,
      scanLogs,
      preferences,
      toast,
      showToast,
      dismissToast,
      getEventStats,
      createEvent,
      updateEvent,
      deleteEvent,
      createCategory,
      updateCategory,
      deleteCategory,
      addParticipantRegistration,
      cancelRegistration,
      restoreRegistration,
      verifyTicket,
      manualCheckinByRegistrationId,
      updateOrganizerProfile,
      updatePreferences,
    }),
    [
      currentUser,
      users,
      categories,
      events,
      registrations,
      checkins,
      scanLogs,
      preferences,
      toast,
      showToast,
      dismissToast,
      getEventStats,
      createEvent,
      updateEvent,
      deleteEvent,
      createCategory,
      updateCategory,
      deleteCategory,
      addParticipantRegistration,
      cancelRegistration,
      restoreRegistration,
      verifyTicket,
      manualCheckinByRegistrationId,
      updateOrganizerProfile,
      updatePreferences,
    ]
  )

  return (
    <OrganizerContext.Provider value={value}>
      {children}
    </OrganizerContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOrganizer() {
  const ctx = useContext(OrganizerContext)
  if (!ctx) {
    throw new Error('useOrganizer must be used within OrganizerProvider')
  }
  return ctx
}
