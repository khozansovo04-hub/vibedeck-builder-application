'use client'

import { useState } from 'react'
import QRCode from 'qrcode'
import { Download, Printer } from 'lucide-react'

type ExportEventKitProps = {
  url: string
  onSavePdf?: () => void
  title?: string
}

export default function ExportEventKit({ url, onSavePdf, title = 'Export & Event Kit' }: ExportEventKitProps) {
  const [qrData, setQrData] = useState('')
  const [qrError, setQrError] = useState('')
  const [generating, setGenerating] = useState(false)

  const downloadQr = async () => {
    setGenerating(true)
    setQrError('')
    try {
      const absoluteUrl = new URL(url, window.location.origin).toString()
      const data = await QRCode.toDataURL(absoluteUrl, { width: 1200, margin: 2, errorCorrectionLevel: 'H', color: { dark: '#171614', light: '#ffffff' } })
      setQrData(data)
      const anchor = document.createElement('a')
      anchor.href = data
      anchor.download = 'vibedeck-event-qr.png'
      anchor.click()
    } catch {
      setQrError('We could not create the QR code. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  return <section className="export-kit" aria-labelledby="export-kit-title">
    <div className="export-kit-copy"><span className="eyebrow">TAKE YOUR INTRODUCTION ANYWHERE</span><h3 id="export-kit-title">{title}</h3><p>A polished, print-ready version and a crisp QR for your next event.</p></div>
    <div className="export-kit-actions"><button type="button" className="export-kit-button export-kit-secondary" onClick={() => void downloadQr()} disabled={generating || !url}>{generating ? 'Creating QR…' : <><Download size={14}/> Download QR PNG</>}</button><button type="button" className="export-kit-button export-kit-primary" onClick={onSavePdf ?? (() => window.print())}><Printer size={14}/> Export Luxury PDF</button></div>
    {!url && <p className="export-kit-hint">Publish your deck to enable its live QR code.</p>}
    {qrData && <div className="export-qr-preview"><img src={qrData} alt="QR code for this creator media kit"/><span>Scan to open this live deck</span></div>}
    {qrError && <p className="export-kit-error" role="alert">{qrError}</p>}
  </section>
}
