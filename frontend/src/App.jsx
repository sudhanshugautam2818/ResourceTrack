import { useCallback, useEffect, useMemo, useState } from 'react'
import AssetFormDialog from './components/AssetFormDialog.jsx'
import ResourceFormDialog from './components/ResourceFormDialog.jsx'
import LoginScreen from './components/LoginScreen.jsx'
import AssetQrDialog from './components/AssetQrDialog.jsx'
import { resourceTrackApi, setAccessToken } from './api/resourceTrackApi.js'

const navigation = [
  { label: 'Overview', icon: 'grid' },
  { label: 'Assets', icon: 'box' },
  { label: 'Inventory', icon: 'layers' },
  { label: 'Departments', icon: 'building' },
  { label: 'Requests', icon: 'clipboard' },
  { label: 'Maintenance', icon: 'wrench' },
]

const moduleConfig = {
  Inventory: { description: 'Supplies, quantities and reorder thresholds', fields: [['sku', 'SKU'], ['name', 'ITEM'], ['quantityOnHand', 'ON HAND'], ['reorderLevel', 'REORDER AT'], ['unit', 'UNIT']], filterKind: 'stock' },
  Departments: { description: 'Organization departments and locations', fields: [['name', 'DEPARTMENT'], ['code', 'CODE'], ['location', 'LOCATION']], filterKind: 'location' },
  Requests: { description: 'Purchase requests and their approval status', fields: [['requestNumber', 'REQUEST'], ['itemName', 'ITEM'], ['requestedBy', 'REQUESTED BY'], ['quantity', 'QTY'], ['status', 'STATUS'], ['requestedOn', 'REQUESTED']], statusOptions: ['PENDING', 'APPROVED', 'REJECTED'] },
  Maintenance: { description: 'Service records associated with tracked assets', fields: [['ticketNumber', 'TICKET'], ['assetId', 'ASSET'], ['issue', 'ISSUE'], ['reportedBy', 'REPORTED BY'], ['status', 'STATUS'], ['reportedOn', 'REPORTED']], statusOptions: ['OPEN', 'IN_PROGRESS', 'COMPLETED'] },
}

function Icon({ name, size = 18, ...props }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    box: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.3 7.6 7.7 4.5 7.7-4.5M12 21v-9"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/></>,
    clipboard: <><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5.5h6a1.5 1.5 0 0 0-1.5-1.5h-3A1.5 1.5 0 0 0 9 5.5ZM9 12h6m-6 4h6"/></>,
    wrench: <><path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 12l-3-3 3.7-2.7Z"/></>,
    chart: <><path d="M4 19V5m0 14h17"/><path d="m7 15 4-4 3 2 6-7"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19 15 .1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 1 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    filter: <><path d="M4 7h16M7 12h10m-7 5h4"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></>,
    trash: <><path d="M3 6h18m-2 0-.9 14H5.9L5 6m3 0V4h8v2m-7 4v6m4-6v6"/></>,
    qr: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zm6 0v2m-6 4h2m2-1v2m2-4v3"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.4-3"/></>,
    collapse: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m5-11 3 3-3 3"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>
}

function dateLabel(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
}

function statusLabel(value) {
  return value ? value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : 'Unknown'
}

function statusClass(value) {
  return (value || 'unknown').toLowerCase().replaceAll('_', '-')
}

function App() {
  const [auth, setAuth] = useState(null)
  const [active, setActive] = useState('Overview')
  const [resources, setResources] = useState({ assets: [], inventory: [], departments: [], requests: [], maintenance: [] })
  const [auditLogs, setAuditLogs] = useState([])
  const [auditLoading, setAuditLoading] = useState(false)
  const [auditError, setAuditError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [assetSort, setAssetSort] = useState('purchase-desc')
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingAsset, setEditingAsset] = useState(null)
  const [qrAsset, setQrAsset] = useState(null)
  const [recordDialog, setRecordDialog] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [moduleStatusFilter, setModuleStatusFilter] = useState('ALL')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)

  const showNotice = useCallback((message, type = 'success') => setNotice({ message, type }), [])

  const loadResources = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true)
    try {
      const [assets, inventory, departments, requests, maintenance] = await Promise.all([
        resourceTrackApi.assets.list(),
        resourceTrackApi.inventory.list(),
        resourceTrackApi.departments.list(),
        resourceTrackApi.requests.list(),
        resourceTrackApi.maintenance.list(),
      ])
      setResources({ assets, inventory, departments, requests, maintenance })
      setLoadError('')
    } catch (error) {
      setLoadError(error.message)
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [])

  const loadAuditLogs = useCallback(async () => {
    setAuditLoading(true)
    try { setAuditLogs(await resourceTrackApi.auditLogs.list()); setAuditError('') }
    catch (error) { setAuditError(error.message) }
    finally { setAuditLoading(false) }
  }, [])

  useEffect(() => {
    const expireSession = () => { setAccessToken(null); setAuth(null); showNotice('Your session expired. Please sign in again.', 'error') }
    window.addEventListener('resourcetrack:session-expired', expireSession)
    return () => window.removeEventListener('resourcetrack:session-expired', expireSession)
  }, [showNotice])
  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(null), 3600)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const { assets, inventory, departments, requests, maintenance } = resources
  const isAdmin = auth?.role === 'ADMIN'
  const departmentNames = useMemo(() => new Map(departments.map((department) => [department.id, department.name])), [departments])
  const assetNames = useMemo(() => new Map(assets.map((asset) => [asset.id, asset.name])), [assets])
  const assignedCount = assets.filter((asset) => asset.status === 'ASSIGNED').length
  const availableCount = assets.filter((asset) => asset.status === 'AVAILABLE').length
  const maintenanceAssetCount = assets.filter((asset) => asset.status === 'MAINTENANCE').length
  const pendingRequests = requests.filter((request) => request.status === 'PENDING').length
  const openMaintenanceCount = maintenance.filter((record) => record.status !== 'COMPLETED').length

  const filteredAssets = useMemo(() => assets
    .filter((asset) => statusFilter === 'ALL' || asset.status === statusFilter)
    .filter((asset) => `${asset.assetTag} ${asset.name} ${asset.category} ${asset.serialNumber || ''} ${departmentNames.get(asset.departmentId) || ''} ${asset.status}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => assetSort === 'name-asc' ? a.name.localeCompare(b.name) : assetSort === 'name-desc' ? b.name.localeCompare(a.name) : assetSort === 'status' ? a.status.localeCompare(b.status) : assetSort === 'purchase-asc' ? (a.purchaseDate || '').localeCompare(b.purchaseDate || '') : (b.purchaseDate || '').localeCompare(a.purchaseDate || '')),
  [assets, assetSort, departmentNames, query, statusFilter])

  const activeRows = useMemo(() => {
    let rows = []
    if (active === 'Inventory') rows = inventory
    if (active === 'Departments') rows = departments
    if (active === 'Requests') rows = requests
    if (active === 'Maintenance') rows = maintenance
    if (moduleConfig[active]?.statusOptions && moduleStatusFilter !== 'ALL') rows = rows.filter((row) => row.status === moduleStatusFilter)
    if (active === 'Inventory' && moduleStatusFilter === 'LOW_STOCK') rows = rows.filter((row) => row.quantityOnHand <= row.reorderLevel)
    if (active === 'Inventory' && moduleStatusFilter === 'IN_STOCK') rows = rows.filter((row) => row.quantityOnHand > row.reorderLevel)
    if (active === 'Departments' && moduleStatusFilter !== 'ALL') rows = rows.filter((row) => row.location === moduleStatusFilter)
    return rows.filter((item) => Object.values(item).join(' ').toLowerCase().includes(query.toLowerCase()))
  }, [active, departments, inventory, maintenance, moduleStatusFilter, query, requests])

  const moduleFilterOptions = useMemo(() => {
    if (active === 'Inventory') return [['LOW_STOCK', 'Low stock'], ['IN_STOCK', 'Above reorder level']]
    if (active === 'Departments') return [...new Set(departments.map((item) => item.location).filter(Boolean))].map((location) => [location, location])
    return moduleConfig[active]?.statusOptions?.map((status) => [status, statusLabel(status)]) || []
  }, [active, departments])

  async function saveAsset(payload) {
    setSaving(true)
    try {
      if (editingAsset) {
        await resourceTrackApi.assets.update(editingAsset.id, payload)
        showNotice('Asset updated successfully.')
      } else {
        await resourceTrackApi.assets.create(payload)
        showNotice('Asset added successfully.')
      }
      setDialogOpen(false)
      setEditingAsset(null)
      await loadResources(false)
    } catch (error) {
      showNotice(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAsset(asset) {
    setPendingDelete({ module: 'Assets', record: asset, label: `${asset.name} (${asset.assetTag})` })
  }

  async function saveModuleRecord(payload) {
    const module = recordDialog.module
    const api = resourceTrackApi[{ Inventory: 'inventory', Departments: 'departments', Requests: 'requests', Maintenance: 'maintenance' }[module]]
    setSaving(true)
    try {
      if (recordDialog.record) {
        await api.update(recordDialog.record.id, payload)
        showNotice(`${module} record updated successfully.`)
      } else {
        await api.create(payload)
        showNotice(`${module} record added successfully.`)
      }
      setRecordDialog(null)
      await loadResources(false)
    } catch (error) {
      showNotice(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    const { module, record } = pendingDelete
    const api = resourceTrackApi[{ Assets: 'assets', Inventory: 'inventory', Departments: 'departments', Requests: 'requests', Maintenance: 'maintenance' }[module]]
    setSaving(true)
    try {
      await api.remove(record.id)
      showNotice(`${module} record deleted successfully.`)
      await loadResources(false)
    } catch (error) {
      showNotice(error.message, 'error')
    } finally {
      setPendingDelete(null)
      setSaving(false)
    }
  }

  function openCreateDialog() {
    setEditingAsset(null)
    setDialogOpen(true)
  }

  function openEditDialog(asset) {
    setEditingAsset(asset)
    setDialogOpen(true)
  }

  async function signIn(credentials) {
    const session = await resourceTrackApi.auth.login(credentials)
    setAccessToken(session.accessToken)
    try {
      const currentUser = await resourceTrackApi.auth.me()
      setAuth(currentUser)
      if (currentUser.role === 'ADMIN') loadAuditLogs()
      setNotice(null)
      await loadResources()
    } catch (error) {
      setAccessToken(null)
      throw error
    }
  }

  async function signOut() {
    try { await resourceTrackApi.auth.logout() }
    catch { /* A timed-out or already-expired token is cleared locally either way. */ }
    setAccessToken(null)
    setAuth(null)
    setResources({ assets: [], inventory: [], departments: [], requests: [], maintenance: [] })
    setAuditLogs([])
    setAuditError('')
    setActive('Overview')
  }

  const metrics = [
    { label: 'Total assets', value: assets.length, note: 'Tracked in workspace', icon: 'box', style: 'navy' },
    { label: 'Assigned assets', value: assignedCount, note: `${assets.length ? Math.round(assignedCount / assets.length * 100) : 0}% of total`, icon: 'clipboard', style: 'blue' },
    { label: 'Available assets', value: availableCount, note: `${assets.length ? Math.round(availableCount / assets.length * 100) : 0}% of total`, icon: 'layers', style: 'green' },
    { label: 'Maintenance', value: maintenanceAssetCount, note: `${openMaintenanceCount} open work orders`, icon: 'wrench', style: 'amber' },
  ]

  const [today] = useState(() => new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase())

  if (!auth) return <LoginScreen onLogin={signIn} />

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      {menuOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand-row"><a className="brand" href="#overview" onClick={() => setActive('Overview')}>
          <span className="brand-mark"><Icon name="box" size={21} /></span>
          <span className="brand-name">resource<span>track</span></span>
        </a><button className="sidebar-collapse" onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}><Icon name="collapse" size={17}/></button><button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><Icon name="close" /></button></div>
        <div className="workspace-switcher"><span className="workspace-avatar">{auth.username.slice(0, 1).toUpperCase()}</span><span className="workspace-label"><strong>ResourceTrack</strong><small>{auth.role === 'ADMIN' ? 'Administrator workspace' : 'Workspace'}</small></span><span className="workspace-caret">⌄</span></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map((item) => <button key={item.label} className={`nav-item ${active === item.label ? 'nav-active' : ''}`} onClick={() => { setActive(item.label); setModuleStatusFilter('ALL'); setMenuOpen(false) }}><Icon name={item.icon} /><span>{item.label}</span>{item.label === 'Assets' && <span className="nav-badge">{assets.length}</span>}{item.label === 'Requests' && pendingRequests > 0 && <span className="nav-badge">{pendingRequests}</span>}</button>)}
        </nav>
        <p className="nav-caption nav-caption-spaced">INSIGHTS</p>
        <nav className="primary-nav" aria-label="Insights navigation">
          <button className={`nav-item ${active === 'Reports' ? 'nav-active' : ''}`} onClick={() => { setActive('Reports'); setMenuOpen(false) }}><Icon name="chart" /><span>Reports</span></button>
          {isAdmin && <button className={`nav-item ${active === 'Audit logs' ? 'nav-active' : ''}`} onClick={() => { setActive('Audit logs'); setMenuOpen(false); loadAuditLogs() }}><Icon name="shield" /><span>Audit logs</span></button>}
        </nav>
        <div className="sidebar-bottom"><button className={`nav-item ${active === 'Settings' ? 'nav-active' : ''}`} onClick={() => { setActive('Settings'); setMenuOpen(false) }} title="Settings"><Icon name="settings" /><span>Settings</span></button><div className="help-card"><span className="help-icon">✳</span><strong>Need a hand?</strong><p>Your inventory updates are connected to the workspace API.</p><button onClick={() => showNotice('Use the resource navigation to manage workspace records.')}>How it works <Icon name="arrow" size={13} /></button></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="topbar-title-group"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button><div className="topbar-title">{active === 'Overview' ? 'Dashboard' : active}</div><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{active}</strong></div></div><div className="topbar-actions"><label className="global-search"><Icon name="search" size={17} /><input aria-label="Search workspace" placeholder="Search this view..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌘ K</kbd></label><button className="icon-button refresh-button" aria-label="Refresh workspace data" title="Refresh workspace data" onClick={() => active === 'Audit logs' ? loadAuditLogs() : loadResources()}><Icon name="refresh" size={18} /></button><span className="topbar-divider" /><span className="topbar-avatar" aria-label={`Signed in as ${auth.username}`}>{auth.username.slice(0, 2).toUpperCase()}</span><span className="topbar-user"><strong>{auth.username}</strong><small>{auth.role === 'ADMIN' ? 'Administrator' : 'Employee'}</small></span><button className="topbar-signout" onClick={signOut}>Sign out</button></div></header>

        <div className="dashboard-content" id="overview">
          <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot" /> {today}</div><h1>{active === 'Overview' ? `Welcome back, ${auth.username}` : active}</h1><p>{active === 'Overview' ? 'Here’s what’s happening across your assets and inventory.' : moduleConfig[active]?.description || 'Explore your ResourceTrack workspace.'}</p></div>{['Overview', 'Assets'].includes(active) && isAdmin && <button className="button-primary" onClick={openCreateDialog}><Icon name="plus" size={18} /> Add asset</button>}{moduleConfig[active] && (isAdmin || ['Requests', 'Maintenance'].includes(active)) && <button className="button-primary" onClick={() => setRecordDialog({ module: active, record: null })}><Icon name="plus" size={18} /> Add {active === 'Requests' ? 'request' : active === 'Departments' ? 'department' : active === 'Maintenance' ? 'record' : 'item'}</button>}</section>

          {loadError && <div className="api-error" role="alert"><span><strong>Could not load workspace data.</strong> {loadError}</span><button className="button-secondary" onClick={() => loadResources()}>Try again</button></div>}

          {loading ? <section className="loading-panel" role="status"><span className="loading-spinner"/><strong>Loading workspace data…</strong><small>Connecting to the ResourceTrack API</small></section> : <>
            {active === 'Overview' && <>
              <section className="metrics-grid" aria-label="Live asset summary">
                {metrics.map((metric) => <article className="metric-card" key={metric.label}><div className="metric-top"><span className={`metric-icon ${metric.style}`}><Icon name={metric.icon} size={19} /></span><span className="metric-live-dot" aria-label="Live database data" title="Live database data"/></div><div className="metric-label">{metric.label}</div><div className="metric-bottom"><strong>{metric.value}</strong><span className="metric-note">{metric.note}</span></div></article>)}
              </section>
              <AnalyticsDashboard assets={assets} inventory={inventory} assigned={assignedCount} available={availableCount} maintenance={maintenanceAssetCount} />
              <RecentActivity logs={auditLogs} assets={assets} requests={requests} maintenance={maintenance} canSeeAudit={isAdmin} />
            </>}

            {(active === 'Overview' || active === 'Assets') && <AssetsTable assets={active === 'Overview' ? filteredAssets.slice(0, 5) : filteredAssets} allAssets={assets.length} departments={departmentNames} query={query} onQueryChange={setQuery} statusFilter={statusFilter} onStatusFilter={setStatusFilter} assetSort={assetSort} onAssetSort={setAssetSort} onAdd={openCreateDialog} onEdit={openEditDialog} onDelete={deleteAsset} onQr={setQrAsset} canManage={isAdmin} />}

            {moduleConfig[active] && <ResourceTable title={active} config={moduleConfig[active]} rows={activeRows} assetNames={assetNames} query={query} onQueryChange={setQuery} statusFilter={moduleStatusFilter} filterOptions={moduleFilterOptions} onStatusFilter={setModuleStatusFilter} canManage={isAdmin} onEdit={(record) => setRecordDialog({ module: active, record })} onDelete={(record) => setPendingDelete({ module: active, record, label: record.name || record.requestNumber || record.ticketNumber || record.sku })} />}
            {active === 'Reports' && <ReportsPanel assets={assets} inventory={inventory} requests={requests} maintenance={maintenance} />}
            {active === 'Audit logs' && isAdmin && <AuditLogTable logs={auditLogs.filter((log) => Object.values(log).join(' ').toLowerCase().includes(query.toLowerCase()))} loading={auditLoading} error={auditError} onRefresh={loadAuditLogs} />}
            {active === 'Settings' && <SettingsPanel username={auth.username} onNotice={showNotice} />}
          </>}

          <footer className="dashboard-footer"><span>© 2026 ResourceTrack</span><span><i className={loadError ? 'system-dot-error' : ''}/> {loadError ? 'API connection issue' : 'Connected to workspace API'}</span><a href="https://localhost" onClick={(event) => { event.preventDefault(); showNotice('Workspace data is served by your local Spring Boot API.') }}>Local workspace <Icon name="arrow" size={12}/></a></footer>
        </div>
      </main>
      {dialogOpen && <AssetFormDialog key={editingAsset?.id || 'new-asset'} asset={editingAsset} departments={departments} onClose={() => { setDialogOpen(false); setEditingAsset(null) }} onSubmit={saveAsset} submitting={saving} />}
      {qrAsset && <AssetQrDialog asset={qrAsset} onClose={() => setQrAsset(null)} />}
      {recordDialog && <ResourceFormDialog key={`${recordDialog.module}-${recordDialog.record?.id || 'new-record'}`} module={recordDialog.module} record={recordDialog.record} assets={assets} onClose={() => setRecordDialog(null)} onSubmit={saveModuleRecord} submitting={saving} />}
      {pendingDelete && <div className="dialog-backdrop" role="presentation"><section className="asset-dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title"><div className="dialog-heading"><div><span className="section-kicker">CONFIRM DELETE</span><h2 id="delete-dialog-title">Delete this record?</h2><p>{pendingDelete.label} will be permanently removed.</p></div></div><div className="dialog-actions"><button className="button-secondary" onClick={() => setPendingDelete(null)} disabled={saving}>Cancel</button><button className="button-danger" onClick={confirmDelete} disabled={saving}>{saving ? 'Deleting…' : 'Delete record'}</button></div></section></div>}
      {notice && <div className={`toast ${notice.type === 'error' ? 'toast-error' : ''}`} role="status"><span>{notice.type === 'error' ? '!' : '✓'}</span>{notice.message}<button onClick={() => setNotice(null)} aria-label="Dismiss notification"><Icon name="close" size={15}/></button></div>}
    </div>
  )
}

function AssetsTable({ assets, allAssets, departments, query, onQueryChange, statusFilter, onStatusFilter, assetSort, onAssetSort, onAdd, onEdit, onDelete, onQr, canManage }) {
  return <section className="assets-card"><div className="assets-heading"><div><span className="section-kicker">YOUR INVENTORY</span><h2>{canManage ? 'All assets' : 'Recent assets'} <span className="table-count">{allAssets}</span></h2></div>{canManage && <button className="button-secondary" onClick={onAdd}><Icon name="plus" size={14}/> Add asset</button>}</div><div className="table-toolbar"><label className="table-search"><Icon name="search" size={16}/><input placeholder="Search assets..." aria-label="Search assets" value={query} onChange={(event) => onQueryChange(event.target.value)} /></label><label className="filter-button"><Icon name="filter" size={16}/><select aria-label="Filter by asset status" value={statusFilter} onChange={(event) => onStatusFilter(event.target.value)}><option value="ALL">All statuses</option><option value="AVAILABLE">Available</option><option value="ASSIGNED">Assigned</option><option value="MAINTENANCE">Maintenance</option><option value="RETIRED">Retired</option></select></label><label className="filter-button sort-control"><span>Sort</span><select aria-label="Sort assets" value={assetSort} onChange={(event) => onAssetSort(event.target.value)}><option value="purchase-desc">Newest purchase</option><option value="purchase-asc">Oldest purchase</option><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option><option value="status">Status</option></select></label></div><div className="table-scroll"><table><thead><tr><th>ASSET</th><th>DEPARTMENT</th><th>PURCHASED</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{assets.length ? assets.map((asset) => <tr key={asset.id}><td><div className="asset-cell"><span className={`asset-thumb ${asset.status === 'AVAILABLE' ? 'mint' : asset.status === 'MAINTENANCE' ? 'peach' : 'blue'}`}><Icon name="box" size={19}/></span><span><strong>{asset.name}</strong><small>{asset.assetTag} <i>·</i> {asset.category}{asset.serialNumber ? ` · ${asset.serialNumber}` : ''}</small></span></div></td><td className="department-cell">{departments.get(asset.departmentId) || 'Unassigned'}</td><td>{dateLabel(asset.purchaseDate)}</td><td><span className={`status status-${statusClass(asset.status)}`}><i/>{statusLabel(asset.status)}</span></td><td><div className="asset-actions"><button className="row-action" aria-label={`View QR code for ${asset.name}`} title="View QR code" onClick={() => onQr(asset)}><Icon name="qr" size={15}/></button>{canManage && <><button className="row-action" aria-label={`Edit ${asset.name}`} onClick={() => onEdit(asset)}><Icon name="edit" size={15}/></button><button className="row-action row-delete" aria-label={`Delete ${asset.name}`} onClick={() => onDelete(asset)}><Icon name="trash" size={15}/></button></>}</div></td></tr>) : <tr><td colSpan="5" className="empty-state">{query ? `No assets match “${query}”. Try another search.` : 'No assets found for this status.'}</td></tr>}</tbody></table></div><div className="table-footer"><span>Showing <strong>{assets.length}</strong>{canManage ? <> of <strong>{allAssets}</strong></> : ' recent'} assets</span><span>Data is saved in PostgreSQL</span></div></section>
}

function ResourceTable({ title, config, rows, assetNames, query, onQueryChange, statusFilter, filterOptions, onStatusFilter, canManage, onEdit, onDelete }) {
  return <section className="assets-card resource-card"><div className="assets-heading"><div><span className="section-kicker">WORKSPACE RECORDS</span><h2>{title} <span className="table-count">{rows.length}</span></h2></div><span className="data-source-label"><i/> Live API data</span></div><div className="table-toolbar"><label className="table-search"><Icon name="search" size={16}/><input aria-label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}...`} value={query} onChange={(event) => onQueryChange(event.target.value)} /></label>{filterOptions.length > 0 && <label className="filter-button"><Icon name="filter" size={16}/><select aria-label={`Filter ${title}`} value={statusFilter} onChange={(event) => onStatusFilter(event.target.value)}><option value="ALL">All {title.toLowerCase()}</option>{filterOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}</div><div className="table-scroll"><table><thead><tr>{config.fields.map(([, label]) => <th key={label}>{label}</th>)}{canManage && <th>ACTIONS</th>}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr key={row.id}>{config.fields.map(([field]) => <td key={field}>{field === 'status' ? <span className={`status status-${statusClass(row[field])}`}><i/>{statusLabel(row[field])}</span> : field === 'assetId' ? (assetNames.get(row[field]) || 'Unknown asset') : field.endsWith('On') || field.endsWith('Date') ? dateLabel(row[field]) : row[field] ?? '—'}</td>)}{canManage && <td><div className="asset-actions"><button className="row-action" aria-label={`Edit ${title} record`} onClick={() => onEdit(row)}><Icon name="edit" size={15}/></button><button className="row-action row-delete" aria-label={`Delete ${title} record`} onClick={() => onDelete(row)}><Icon name="trash" size={15}/></button></div></td>}</tr>) : <tr><td colSpan={config.fields.length + (canManage ? 1 : 0)} className="empty-state">No {title.toLowerCase()} records match this search.</td></tr>}</tbody></table></div><div className="table-footer"><span>Showing <strong>{rows.length}</strong> records</span><span>Read from PostgreSQL API</span></div></section>
}

function AnalyticsDashboard({ assets, inventory, assigned, available, maintenance }) {
  const statusCounts = [
    { label: 'Assigned', count: assigned, color: '#15377c' },
    { label: 'Available', count: available, color: '#78a8ff' },
    { label: 'Maintenance', count: maintenance, color: '#e9ad61' },
    { label: 'Retired', count: assets.filter((asset) => asset.status === 'RETIRED').length, color: '#c7d0df' },
  ]
  const total = assets.length
  let offset = 0
  const segments = statusCounts.map((item) => {
    const start = offset
    offset += total ? item.count / total * 100 : 0
    return `${item.color} ${start}% ${offset}%`
  })
  const stockItems = [...inventory].sort((a, b) => Number(b.quantityOnHand || 0) - Number(a.quantityOnHand || 0)).slice(0, 5)
  const maxStock = Math.max(1, ...stockItems.map((item) => Number(item.quantityOnHand || 0)))
  const utilization = total ? Math.round(assigned / total * 100) : 0

  return <section className="analytics-grid" aria-label="Workspace analytics">
    <article className="analytics-card growth-card"><div className="analytics-card-heading"><div><span className="section-kicker">PURCHASE HISTORY</span><h2>Asset growth</h2></div><span className="chart-caption">Last 6 months</span></div><AssetGrowthChart assets={assets}/></article>
    <article className="analytics-card distribution-card"><div className="analytics-card-heading"><div><span className="section-kicker">CURRENT INVENTORY</span><h2>Asset distribution</h2></div><span className="chart-caption">{total} total</span></div><div className="distribution-body"><div className="distribution-donut" style={{ background: total ? `conic-gradient(${segments.join(', ')})` : '#e7edf5' }} title={statusCounts.map((item) => `${item.label}: ${item.count}`).join(' · ')}><div><strong>{total}</strong><small>assets</small></div></div><div className="distribution-legend">{statusCounts.map((item) => <div key={item.label} title={`${item.count} ${item.label.toLowerCase()} assets`}><i style={{ background: item.color }}/><span>{item.label}</span><strong>{item.count}</strong></div>)}</div></div></article>
    <article className="analytics-card inventory-chart-card"><div className="analytics-card-heading"><div><span className="section-kicker">STOCK LEVELS</span><h2>Inventory quantities</h2></div><span className="chart-caption">Top 5 items</span></div>{stockItems.length ? <div className="inventory-chart">{stockItems.map((item) => <div className="inventory-bar-row" key={item.id} title={`${item.name}: ${item.quantityOnHand} ${item.unit || 'units'} on hand; reorder at ${item.reorderLevel}`}><span>{item.name}</span><div className="inventory-bar-track"><i style={{ width: `${Number(item.quantityOnHand || 0) / maxStock * 100}%` }}/></div><strong>{item.quantityOnHand}</strong></div>)}</div> : <div className="analytics-empty">Inventory quantities will appear when items are added.</div>}</article>
    <article className="analytics-card utilization-chart-card"><div className="analytics-card-heading"><div><span className="section-kicker">ASSET ALLOCATION</span><h2>Asset utilization</h2></div><span className="chart-caption">{utilization}% assigned</span></div><div className="utilization-graphic"><div className="utilization-percent"><strong>{utilization}%</strong><span>of assets assigned</span></div><div className="utilization-track" role="img" aria-label={`${assigned} assigned, ${available} available, ${maintenance} in maintenance`} title={`${assigned} assigned · ${available} available · ${maintenance} in maintenance`}><i className="util-segment-assigned" style={{ width: `${total ? assigned / total * 100 : 0}%` }}/><i className="util-segment-available" style={{ width: `${total ? available / total * 100 : 0}%` }}/><i className="util-segment-maintenance" style={{ width: `${total ? maintenance / total * 100 : 0}%` }}/></div><div className="utilization-key">{statusCounts.slice(0, 3).map((item) => <span key={item.label}><i style={{ background: item.color }}/>{item.label} <strong>{item.count}</strong></span>)}</div></div></article>
  </section>
}

function AssetGrowthChart({ assets }) {
  const [monthWindow] = useState(() => Array.from({ length: 6 }, (_, index) => {
    const now = new Date()
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return { date, key }
  }))
  const months = monthWindow.map((month) => ({ ...month, count: assets.filter((asset) => typeof asset.purchaseDate === 'string' && asset.purchaseDate.slice(0, 7) === month.key).length }))
  const datedAssets = assets.filter((asset) => asset.purchaseDate)
  const maxCount = Math.max(1, ...months.map((month) => month.count))
  const points = months.map((month, index) => ({ x: 36 + index * 78, y: 139 - month.count / maxCount * 104, ...month }))
  const areaPath = `M ${points[0].x} 140 ${points.map((point) => `L ${point.x} ${point.y}`).join(' ')} L ${points.at(-1).x} 140 Z`
  const linePath = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  return datedAssets.length ? <div className="growth-chart-wrap"><svg className="growth-chart" viewBox="0 0 450 180" role="img" aria-label="Monthly asset purchases based on purchase dates">
    <defs><linearGradient id="growth-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#15377c" stopOpacity=".22"/><stop offset="100%" stopColor="#15377c" stopOpacity=".015"/></linearGradient></defs>
    {[35, 87, 139].map((y) => <line key={y} x1="30" x2="440" y1={y} y2={y} className="chart-gridline"/>)}
    <path d={areaPath} fill="url(#growth-fill)"/><path d={linePath} className="growth-line"/>
    {points.map((point) => <g key={point.key}><circle cx={point.x} cy={point.y} r="4" className="growth-point"><title>{point.date.toLocaleDateString('en', { month: 'long', year: 'numeric' })}: {point.count} asset purchases</title></circle><text x={point.x} y="163" textAnchor="middle" className="chart-axis-label">{point.date.toLocaleDateString('en', { month: 'short' })}</text></g>)}
  </svg><div className="chart-footnote">Monthly purchases from recorded asset purchase dates</div></div> : <div className="analytics-empty">Add purchase dates to assets to see monthly growth.</div>
}

function RecentActivity({ logs, assets, requests, maintenance, canSeeAudit }) {
  const auditEvents = canSeeAudit ? logs.map((log) => ({ id: `audit-${log.id}`, label: log.summary || `${statusLabel(log.action)} ${statusLabel(log.resourceType)}`, detail: log.actor, date: log.occurredAt })) : []
  const resourceEvents = [
    ...assets.filter((item) => item.purchaseDate).map((item) => ({ id: `asset-${item.id}`, label: `Asset purchased · ${item.name}`, detail: item.assetTag, date: item.purchaseDate })),
    ...requests.filter((item) => item.requestedOn).map((item) => ({ id: `request-${item.id}`, label: `Purchase request · ${item.itemName}`, detail: statusLabel(item.status), date: item.requestedOn })),
    ...maintenance.filter((item) => item.reportedOn).map((item) => ({ id: `maintenance-${item.id}`, label: `Maintenance · ${item.issue}`, detail: statusLabel(item.status), date: item.reportedOn })),
  ]
  const events = (canSeeAudit && logs.length ? auditEvents : resourceEvents).filter((event) => event.date && !Number.isNaN(new Date(event.date).getTime())).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
  return <section className="recent-activity-card"><div className="analytics-card-heading"><div><span className="section-kicker">WORKSPACE</span><h2>Recent activity</h2></div><span className="chart-caption">{canSeeAudit && logs.length ? 'Audit log' : 'Recent records'}</span></div>{events.length ? <div className="recent-activity-list">{events.map((event) => <div className="recent-activity-row" key={event.id}><span className="activity-marker"><Icon name="chart" size={15}/></span><span className="activity-description"><strong>{event.label}</strong><small>{event.detail}</small></span><time dateTime={event.date}>{dateTimeLabel(event.date)}</time></div>)}</div> : <p className="analytics-empty activity-empty">No dated activity is available yet.</p>}</section>
}

function ReportsPanel({ assets, inventory, requests, maintenance }) {
  const groups = [
    { title: 'Assets by status', rows: [['Available', assets.filter((item) => item.status === 'AVAILABLE').length], ['Assigned', assets.filter((item) => item.status === 'ASSIGNED').length], ['In maintenance', assets.filter((item) => item.status === 'MAINTENANCE').length], ['Retired', assets.filter((item) => item.status === 'RETIRED').length]] },
    { title: 'Requests by status', rows: [['Pending', requests.filter((item) => item.status === 'PENDING').length], ['Approved', requests.filter((item) => item.status === 'APPROVED').length], ['Rejected', requests.filter((item) => item.status === 'REJECTED').length]] },
    { title: 'Maintenance by status', rows: [['Open', maintenance.filter((item) => item.status === 'OPEN').length], ['In progress', maintenance.filter((item) => item.status === 'IN_PROGRESS').length], ['Completed', maintenance.filter((item) => item.status === 'COMPLETED').length]] },
  ]
  const lowStock = inventory.filter((item) => item.quantityOnHand <= item.reorderLevel)
  return <div className="reports-view">
    <section className="metrics-grid" aria-label="Report totals">
      {[['Assets tracked', assets.length], ['Inventory items', inventory.length], ['Purchase requests', requests.length], ['Maintenance records', maintenance.length]].map(([label, value]) => <article className="metric-card report-metric" key={label}><div className="metric-label">{label}</div><div className="metric-bottom"><strong>{value}</strong><span className="metric-note">Current database total</span></div></article>)}
    </section>
    <section className="report-grid">{groups.map((group) => <article className="utilization-card report-card" key={group.title}><div className="section-heading"><div><span className="section-kicker">LIVE DATABASE SUMMARY</span><h2>{group.title}</h2></div></div><div className="report-bars">{group.rows.map(([label, value]) => <div className="report-bar-row" key={label}><span>{label}</span><div className="report-track"><i style={{ width: `${Math.max(value ? 6 : 0, group.rows.some((row) => row[1]) ? value / Math.max(...group.rows.map((row) => row[1])) * 100 : 0)}%` }} /></div><strong>{value}</strong></div>)}</div></article>)}
      <article className="utilization-card report-card"><div className="section-heading"><div><span className="section-kicker">REORDER MONITOR</span><h2>Low stock items</h2></div><span className="table-count">{lowStock.length}</span></div>{lowStock.length ? <div className="low-stock-list">{lowStock.map((item) => <div key={item.id}><span><strong>{item.name}</strong><small>{item.sku}</small></span><span>{item.quantityOnHand} / {item.reorderLevel}</span></div>)}</div> : <p className="report-empty">All inventory is above its reorder level.</p>}</article>
    </section>
  </div>
}

function AuditLogTable({ logs, loading, error, onRefresh }) {
  return <section className="assets-card resource-card audit-card"><div className="assets-heading"><div><span className="section-kicker">ADMINISTRATOR VIEW</span><h2>Recent activity <span className="table-count">{logs.length}</span></h2></div><button className="button-secondary" onClick={onRefresh}>Refresh activity</button></div>
    {error && <div className="api-error" role="alert">Could not load audit history. {error}</div>}
    {loading ? <div className="loading-panel" role="status"><span className="loading-spinner"/><strong>Loading audit history…</strong></div> : <div className="table-scroll"><table><thead><tr><th>WHEN</th><th>ACTOR</th><th>ACTION</th><th>RESOURCE</th><th>DETAILS</th></tr></thead><tbody>{logs.length ? logs.map((log) => <tr key={log.id}><td>{dateTimeLabel(log.occurredAt)}</td><td>{log.actor}</td><td><span className={`status status-${statusClass(log.action)}`}><i/>{statusLabel(log.action)}</span></td><td>{statusLabel(log.resourceType)}</td><td>{log.summary}</td></tr>) : <tr><td colSpan="5" className="empty-state">No audit events yet. Changes to resources will appear here.</td></tr>}</tbody></table></div>}
    <div className="table-footer"><span>Most recent <strong>100</strong> events</span><span>Visible to Admins only</span></div>
  </section>
}

function SettingsPanel({ username, onNotice }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  async function changePassword(event) {
    event.preventDefault()
    if (newPassword !== confirmPassword) {
      onNotice('The new password and confirmation do not match.', 'error')
      return
    }
    setSavingPassword(true)
    try {
      await resourceTrackApi.auth.changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onNotice('Password updated successfully.')
    } catch (error) {
      onNotice(error.message, 'error')
    } finally {
      setSavingPassword(false)
    }
  }

  return <section className="assets-card settings-card"><div className="assets-heading"><div><span className="section-kicker">ACCOUNT SECURITY</span><h2>Sign-in settings</h2><p>Update the password for <strong>{username}</strong>.</p></div></div><form className="asset-form settings-form" onSubmit={changePassword}>
    <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required maxLength={72} /></label>
    <label>New password<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={12} maxLength={72} /><small>Use 12 to 72 characters (maximum 72 UTF-8 bytes).</small></label>
    <label>Confirm new password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} maxLength={72} /></label>
    <div className="dialog-actions"><button className="button-primary" type="submit" disabled={savingPassword}>{savingPassword ? 'Updating…' : 'Update password'}</button></div>
  </form></section>
}

function dateTimeLabel(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default App
