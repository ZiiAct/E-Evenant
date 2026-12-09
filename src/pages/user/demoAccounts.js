export const DEMO_PARTICIPANTS = [
  {
    username: 'peserta1',
    email: 'peserta1@e-evenant.test',
    password: 'Peserta123!',
    fullName: 'Peserta Demo 1',
    note: 'EVN-2026-A7K9Q2 (sudah check-in)',
    ticketCodes: ['EVN-2026-A7K9Q2'],
  },
  {
    username: 'peserta2',
    email: 'peserta2@e-evenant.test',
    password: 'Peserta123!',
    fullName: 'Peserta Demo 2',
    note: 'EVN-2026-T4R9P1 (confirmed, siap check-in)',
    ticketCodes: ['EVN-2026-T4R9P1'],
  },
  {
    username: 'peserta3',
    email: 'peserta3@e-evenant.test',
    password: 'Peserta123!',
    fullName: 'Peserta Demo 3',
    note: 'EVN-2026-X1Y7W4 (cancelled)',
    ticketCodes: ['EVN-2026-X1Y7W4'],
  },
]

export function findDemoParticipant(identifier = '') {
  const key = identifier.trim().toLowerCase()
  if (!key) return undefined
  return DEMO_PARTICIPANTS.find(
    (account) => account.email === key || account.username === key
  )
}
