import { Link, useOutletContext } from 'react-router-dom'
import { useOrganizer } from '../../context/OrganizerContext'
import EventCard from './EventCard'

export default function WishlistPage() {
  const { wishlist } = useOutletContext()
  const { events } = useOrganizer()
  const saved = events.filter((e) => wishlist.includes(e.eventId))
  return (
    <>
      <h1>Wishlist</h1>
      {!saved.length && (
        <p>
          Belum ada event tersimpan. Tekan ♡ pada event di{' '}
          <Link to="/" className="underline">
            Beranda
          </Link>
          .
        </p>
      )}
      <div className="cards">
        {saved.map((e) => (
          <EventCard key={e.eventId} event={e} />
        ))}
      </div>
    </>
  )
}
