const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const API_BASE_URL = (configuredApiUrl || (import.meta.env.DEV ? 'http://127.0.0.1:8080' : '')).replace(/\/$/, '')
let accessToken = null

export function setAccessToken(token) { accessToken = token }

async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('ResourceTrack API URL is not configured. Set VITE_API_BASE_URL for this deployment.')
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error(`Cannot reach ResourceTrack API at ${API_BASE_URL}. Check that the backend is running.`)
  }

  if (response.status === 204) return null
  const text = await response.text()
  let payload = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: text }
    }
  }
  if (!response.ok) {
    if (response.status === 401 && accessToken && !path.startsWith('/api/auth/login')) {
      accessToken = null
      window.dispatchEvent(new Event('resourcetrack:session-expired'))
    }
    const fieldErrors = payload?.fieldErrors
    const validation = fieldErrors && Object.keys(fieldErrors).length > 0
      ? Object.values(fieldErrors).join('. ')
      : payload?.message
    throw new Error(validation || `Request failed (${response.status})`)
  }
  return payload
}

export const resourceTrackApi = {
  auth: {
    login: (credentials) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    me: () => request('/api/auth/me'),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    createUser: (user) => request('/api/auth/users', { method: 'POST', body: JSON.stringify(user) }),
    changePassword: (passwords) => request('/api/auth/password', { method: 'PUT', body: JSON.stringify(passwords) }),
  },
  assets: {
    list: () => request('/api/assets'),
    create: (asset) => request('/api/assets', { method: 'POST', body: JSON.stringify(asset) }),
    update: (id, asset) => request(`/api/assets/${id}`, { method: 'PUT', body: JSON.stringify(asset) }),
    remove: (id) => request(`/api/assets/${id}`, { method: 'DELETE' }),
  },
  inventory: {
    list: () => request('/api/inventory'),
    create: (item) => request('/api/inventory', { method: 'POST', body: JSON.stringify(item) }),
    update: (id, item) => request(`/api/inventory/${id}`, { method: 'PUT', body: JSON.stringify(item) }),
    remove: (id) => request(`/api/inventory/${id}`, { method: 'DELETE' }),
  },
  departments: {
    list: () => request('/api/departments'),
    create: (department) => request('/api/departments', { method: 'POST', body: JSON.stringify(department) }),
    update: (id, department) => request(`/api/departments/${id}`, { method: 'PUT', body: JSON.stringify(department) }),
    remove: (id) => request(`/api/departments/${id}`, { method: 'DELETE' }),
  },
  requests: {
    list: () => request('/api/requests'),
    create: (purchaseRequest) => request('/api/requests', { method: 'POST', body: JSON.stringify(purchaseRequest) }),
    update: (id, purchaseRequest) => request(`/api/requests/${id}`, { method: 'PUT', body: JSON.stringify(purchaseRequest) }),
    remove: (id) => request(`/api/requests/${id}`, { method: 'DELETE' }),
  },
  maintenance: {
    list: () => request('/api/maintenance'),
    create: (record) => request('/api/maintenance', { method: 'POST', body: JSON.stringify(record) }),
    update: (id, record) => request(`/api/maintenance/${id}`, { method: 'PUT', body: JSON.stringify(record) }),
    remove: (id) => request(`/api/maintenance/${id}`, { method: 'DELETE' }),
  },
  auditLogs: { list: () => request('/api/audit-logs') },
}
