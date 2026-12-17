import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/**
 * Render a real, scannable QR code image for a unique user-event ticket code.
 */
export default function TicketQrGraphic({ code = '', size = 148 }) {
  const [dataUrl, setDataUrl] = useState('')

  useEffect(() => {
    let active = true
    if (!code) {
      return undefined
    }

    QRCode.toDataURL(code, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F2C3D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url)
      })
      .catch(() => {
        if (active) setDataUrl('')
      })

    return () => {
      active = false
    }
  }, [code, size])

  if (!code || !dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-white rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[11px] text-[#64748B]"
        aria-label={`QR Code untuk ${code || 'tiket'}`}
      >
        Memuat QR...
      </div>
    )
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`QR Code tiket ${code}`}
      className="bg-white rounded-lg border border-[#E2E8F0] p-1 block"
    />
  )
}
