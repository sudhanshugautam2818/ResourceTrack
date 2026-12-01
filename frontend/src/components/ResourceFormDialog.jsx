import { useState } from 'react'

const today = new Date().toISOString().slice(0, 10)

const definitions = {
  Inventory: [
    { name: 'sku', label: 'SKU', required: true, maxLength: 40 },
    { name: 'name', label: 'Item name', required: true, maxLength: 120 },
    { name: 'quantityOnHand', label: 'Quantity on hand', type: 'number', min: 0, required: true },
    { name: 'reorderLevel', label: 'Reorder level', type: 'number', min: 0, required: true },
    { name: 'unit', label: 'Unit', maxLength: 40 },
  ],
  Departments: [
    { name: 'name', label: 'Department name', required: true, maxLength: 80 },
    { name: 'code', label: 'Department code', required: true, maxLength: 20 },
    { name: 'location', label: 'Location', maxLength: 120 },
  ],
  Requests: [
    { name: 'requestNumber', label: 'Request number', required: true, maxLength: 40 },
    { name: 'itemName', label: 'Item name', required: true, maxLength: 120 },
    { name: 'requestedBy', label: 'Requested by', required: true, maxLength: 80 },
    { name: 'quantity', label: 'Quantity', type: 'number', min: 1, required: true },
    { name: 'justification', label: 'Justification', type: 'textarea', maxLength: 500 },
    { name: 'status', label: 'Status', type: 'select', required: true, options: [['PENDING', 'Pending'], ['APPROVED', 'Approved'], ['REJECTED', 'Rejected']] },
    { name: 'requestedOn', label: 'Requested on', type: 'date', required: true, max: today },
  ],
  Maintenance: [
    { name: 'ticketNumber', label: 'Ticket number', required: true, maxLength: 40 },
    { name: 'assetId', label: 'Asset', type: 'select', required: true, options: [] },
    { name: 'issue', label: 'Issue description', type: 'textarea', required: true, maxLength: 500 },
    { name: 'reportedBy', label: 'Reported by', required: true, maxLength: 80 },
    { name: 'status', label: 'Status', type: 'select', required: true, options: [['OPEN', 'Open'], ['IN_PROGRESS', 'In progress'], ['COMPLETED', 'Completed']] },
    { name: 'reportedOn', label: 'Reported on', type: 'date', required: true, max: today },
    { name: 'completedOn', label: 'Completed on', type: 'date', max: today },
  ],
}

function defaultsFor(module, assets) {
  if (module === 'Inventory') return { sku: '', name: '', quantityOnHand: 0, reorderLevel: 0, unit: '' }
  if (module === 'Departments') return { name: '', code: '', location: '' }
  if (module === 'Requests') return { requestNumber: '', itemName: '', requestedBy: '', quantity: 1, justification: '', status: 'PENDING', requestedOn: today }
  return { ticketNumber: '', assetId: assets[0]?.id || '', issue: '', reportedBy: '', status: 'OPEN', reportedOn: today, completedOn: '' }
}

export default function ResourceFormDialog({ module, record, assets, submitting, onClose, onSubmit }) {
  const [form, setForm] = useState(() => record
    ? Object.fromEntries(definitions[module].map((field) => [field.name, record[field.name] ?? '']))
    : defaultsFor(module, assets))
  const fields = definitions[module].map((field) => field.name === 'assetId'
    ? { ...field, options: assets.map((asset) => [asset.id, `${asset.assetTag} · ${asset.name}`]) }
    : field)

  function update(event) {
    const { name, value, type } = event.target
    setForm((current) => ({ ...current, [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value }))
  }

  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) onClose() }}>
    <section className="asset-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title">
      <div className="dialog-heading"><div><span className="section-kicker">{module.toUpperCase()} MANAGEMENT</span><h2 id="resource-dialog-title">{record ? `Edit ${module.toLowerCase().replace(/s$/, '')}` : `Add ${module.toLowerCase().replace(/s$/, '')}`}</h2><p>Enter the record details below.</p></div><button type="button" className="dialog-close" onClick={onClose} disabled={submitting} aria-label="Close dialog">×</button></div>
      <form className="asset-form" onSubmit={(event) => { event.preventDefault(); onSubmit({ ...form, ...(module === 'Maintenance' ? { completedOn: form.completedOn || null } : {}) }) }}>
        {fields.map((field) => <label key={field.name}>{field.label}
          {field.type === 'textarea' ? <textarea name={field.name} value={form[field.name] ?? ''} onChange={update} maxLength={field.maxLength} required={field.required} rows={3} />
            : field.type === 'select' ? <select name={field.name} value={form[field.name] ?? ''} onChange={update} required={field.required}><option value="">Choose…</option>{field.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              : <input name={field.name} type={field.type || 'text'} value={form[field.name] ?? ''} onChange={update} required={field.required} maxLength={field.maxLength} min={field.min} max={field.max} />}
        </label>)}
        <div className="dialog-actions"><button type="button" className="button-secondary" onClick={onClose} disabled={submitting}>Cancel</button><button type="submit" className="button-primary" disabled={submitting}>{submitting ? 'Saving…' : record ? 'Save changes' : 'Create record'}</button></div>
      </form>
    </section>
  </div>
}
