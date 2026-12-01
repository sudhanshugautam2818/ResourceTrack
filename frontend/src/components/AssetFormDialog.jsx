import { useState } from 'react'

const emptyAsset = {
  assetTag: '',
  name: '',
  category: '',
  serialNumber: '',
  departmentId: '',
  purchaseDate: '',
  status: 'AVAILABLE',
}

export default function AssetFormDialog({ asset, departments, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState(() => asset ? {
      assetTag: asset.assetTag,
      name: asset.name,
      category: asset.category,
      serialNumber: asset.serialNumber || '',
      departmentId: asset.departmentId || '',
      purchaseDate: asset.purchaseDate || '',
      status: asset.status,
    } : emptyAsset)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function submit(event) {
    event.preventDefault()
    onSubmit({
      ...form,
      departmentId: form.departmentId || null,
      purchaseDate: form.purchaseDate || null,
    })
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
      <section className="asset-dialog" role="dialog" aria-modal="true" aria-labelledby="asset-dialog-title">
        <div className="dialog-heading">
          <div><span className="section-kicker">ASSET MANAGEMENT</span><h2 id="asset-dialog-title">{asset ? 'Edit asset' : 'Add an asset'}</h2><p>Enter the asset details below.</p></div>
          <button type="button" className="dialog-close" onClick={onClose} disabled={submitting} aria-label="Close dialog">×</button>
        </div>
        <form className="asset-form" onSubmit={submit}>
          <label>Asset tag<input name="assetTag" value={form.assetTag} onChange={updateField} maxLength="40" required placeholder="AST-2026-004" /></label>
          <label>Asset name<input name="name" value={form.name} onChange={updateField} maxLength="120" required placeholder="Laptop, monitor, chair…" /></label>
          <div className="form-row">
            <label>Category<input name="category" value={form.category} onChange={updateField} maxLength="60" required placeholder="Computer" /></label>
            <label>Serial number<input name="serialNumber" value={form.serialNumber} onChange={updateField} maxLength="80" placeholder="Optional" /></label>
          </div>
          <div className="form-row">
            <label>Department<select name="departmentId" value={form.departmentId} onChange={updateField}><option value="">No department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
            <label>Status<select name="status" value={form.status} onChange={updateField}><option value="AVAILABLE">Available</option><option value="ASSIGNED">Assigned</option><option value="MAINTENANCE">Maintenance</option><option value="RETIRED">Retired</option></select></label>
          </div>
          <label>Purchase date<input name="purchaseDate" type="date" value={form.purchaseDate} onChange={updateField} /></label>
          <div className="dialog-actions"><button type="button" className="button-secondary" onClick={onClose} disabled={submitting}>Cancel</button><button type="submit" className="button-primary" disabled={submitting}>{submitting ? 'Saving…' : asset ? 'Save changes' : 'Create asset'}</button></div>
        </form>
      </section>
    </div>
  )
}
