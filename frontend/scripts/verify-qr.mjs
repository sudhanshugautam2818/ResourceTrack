import assert from 'node:assert/strict'
import QRCode from 'qrcode'
import { createAssetQrPayload } from '../src/utils/assetQr.js'

const payloads = [
  createAssetQrPayload('asset-uuid-one'),
  createAssetQrPayload('asset-uuid-two'),
]

for (const payload of payloads) {
  const parsed = JSON.parse(payload)
  assert.deepEqual(Object.keys(parsed).sort(), ['id', 'type'])
  assert.equal(parsed.type, 'resourcetrack.asset')
  assert.doesNotMatch(payload, /password|token|secret|serial|owner|database/i)
  const png = await QRCode.toBuffer(payload, { type: 'png', errorCorrectionLevel: 'Q', width: 320, margin: 2 })
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
}

const images = await Promise.all(payloads.map((payload) => QRCode.toDataURL(payload)))
assert.notEqual(images[0], images[1], 'Different asset UUIDs must generate different QR images')
console.log('QR test passed: PNG output, unique asset codes, and minimal non-sensitive payload.')
