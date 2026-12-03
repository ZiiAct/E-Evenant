// Deterministic minimal SVG QR-code visual derived from ticketCode
export default function TicketQrGraphic({ code = 'EVN-2026-A7K9Q2', size = 148 }) {
  const grid = 21
  let seed = 0
  for (let i = 0; i < code.length; i += 1) {
    seed = (seed * 31 + code.charCodeAt(i)) % 999983
  }

  const isFinder = (r, c) => {
    const inTopLeft = r < 7 && c < 7
    const inTopRight = r < 7 && c >= grid - 7
    const inBottomLeft = r >= grid - 7 && c < 7
    return inTopLeft || inTopRight || inBottomLeft
  }

  const isFinderDark = (r, c) => {
    const checkBox = (lr, lc) => {
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true
      return false
    }
    if (r < 7 && c < 7) return checkBox(r, c)
    if (r < 7 && c >= grid - 7) return checkBox(r, c - (grid - 7))
    if (r >= grid - 7 && c < 7) return checkBox(r - (grid - 7), c)
    return false
  }

  const cells = []
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      let dark
      if (isFinder(r, c)) {
        dark = isFinderDark(r, c)
      } else if (
        (r === 7 && (c < 8 || c >= grid - 8)) ||
        (c === 7 && (r < 8 || r >= grid - 8)) ||
        (r === grid - 8 && c < 8) ||
        (c === grid - 8 && r < 8)
      ) {
        dark = false
      } else {
        const hash = Math.abs(Math.sin(seed + r * 37 + c * 17) * 10000)
        dark = hash - Math.floor(hash) > 0.48
      }
      if (dark) {
        cells.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} />)
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-1 -1 ${grid + 2} ${grid + 2}`}
      className="bg-white rounded-lg border border-[#E2E8F0] p-1"
      aria-label={`QR Code untuk ${code}`}
    >
      <g fill="#0F2C3D">{cells}</g>
    </svg>
  )
}
