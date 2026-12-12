import { useState } from 'react'
import { useOrganizer } from '../../context/OrganizerContext'
import EventCard from './EventCard'

export default function HomePage() {
  const { events, categories } = useOrganizer()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const shown = events.filter(
    (e) =>
      e.status === 'published' &&
      (!category || e.categoryId === category) &&
      `${e.title} ${e.location}`.toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <>
      <header className="hero">
        <h1>Cari acaramu, amankan kursimu.</h1>
        Seminar, workshop, dan kompetisi dalam satu tempat.
      </header>
      <div className="row">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari event atau lokasi" />
      </div>
      <div className="row">
        {[{ categoryId: '', name: 'Semua' }, ...categories].map((c) => (
          <button
            type="button"
            key={c.categoryId}
            className={`btn ${category === c.categoryId ? 'on' : ''}`}
            onClick={() => setCategory(c.categoryId)}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="cards">
        {shown.map((e) => <EventCard key={e.eventId} event={e} />)}
      </div>
      {!shown.length && <p>Tidak ada event yang cocok.</p>}
    </>
  )
}
