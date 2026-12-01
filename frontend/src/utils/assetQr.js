export function createAssetQrPayload(assetId) {
  return JSON.stringify({ type: 'resourcetrack.asset', id: assetId })
}
