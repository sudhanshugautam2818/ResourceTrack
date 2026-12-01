import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { createAssetQrPayload } from '../utils/assetQr.js'

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

export default function AssetQrDialog({ asset, onClose }) {
  const [qrImage, setQrImage] = useState('')
  const [error, setError] = useState('')
  const payload = useMemo(() => createAssetQrPayload(asset.id), [asset.id])

  useEffect(() => {
    let active = true
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'Q',
      margin: 2,
      width: 320,
      color: { dark: '#182b4b', light: '#ffffff' },
    }).then((dataUrl) => {
      if (active) setQrImage(dataUrl)
    }).catch(() => {
      if (active) setError('The QR code could not be generated. Please try again.')
    })
    return () => { active = false }
  }, [payload])

  function printQr() {
    if (!qrImage) return
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setError('Allow pop-ups for this local site to print the QR code.')
      return
    }
    printWindow.opener = null
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>ResourceTrack asset QR</title><style>body{font:16px Arial,sans-serif;color:#182b4b;text-align:center;padding:32px}img{width:320px;height:320px}.tag{font-size:13px;color:#52627b}@media print{body{padding:0}}</style></head><body><h1>${escapeHtml(asset.name)}</h1><p class="tag">Asset tag: ${escapeHtml(asset.assetTag)}</p><img src="${qrImage}" alt="Asset QR code"><p>ResourceTrack asset identifier</p><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close()}</script></body></html>`)
    printWindow.document.close()
  }

  const safeTag = asset.assetTag.replace(/[^a-zA-Z0-9_-]/g, '_')

  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="asset-dialog qr-dialog" role="dialog" aria-modal="true" aria-labelledby="asset-qr-title">
      <div className="dialog-heading"><div><span className="section-kicker">ASSET IDENTIFICATION</span><h2 id="asset-qr-title">Asset QR code</h2><p>{asset.name} · {asset.assetTag}</p></div><button type="button" className="dialog-close" onClick={onClose} aria-label="Close QR code dialog">×</button></div>
      {error && <div className="api-error" role="alert">{error}</div>}
      <div className="qr-preview" aria-live="polite">{qrImage ? <img src={qrImage} alt={`Unique QR code for asset ${asset.assetTag}`} /> : <div className="loading-panel" role="status"><span className="loading-spinner"/><strong>Generating QR code…</strong></div>}</div>
      <p className="qr-privacy-note">This code contains only the asset's unique ID. It does not contain asset details, passwords, tokens, or database credentials.</p>
      <div className="dialog-actions qr-actions"><button type="button" className="button-secondary" onClick={printQr} disabled={!qrImage}>Print</button><a className={`button-primary${qrImage ? '' : ' button-disabled'}`} href={qrImage || undefined} download={`ResourceTrack-${safeTag}-QR.png`} aria-disabled={!qrImage}>Download PNG</a></div>
    </section>
  </div>
}
