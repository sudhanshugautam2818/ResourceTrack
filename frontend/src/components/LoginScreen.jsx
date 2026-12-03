import { useState } from 'react'

function FieldIcon({ name }) {
  return <svg className="login-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === 'user' ? <><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/></> : <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></>}
  </svg>
}

function EyeIcon({ visible }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {visible ? <><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.5 5 9 7-.2.8-1 2-2.2 3.2M6.2 6.2C3.9 7.8 2.4 10.5 2 12c.5 2 3.8 7 10 7 1.5 0 2.8-.4 4-.9"/></> : <><path d="M2 12s3.2-7 10-7 10 7 10 7-3.2 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>}
  </svg>
}

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try { await onLogin({ username, password }) }
    catch (failure) { setError(failure.message || 'Sign in failed. Check your details and try again.') }
    finally { setSubmitting(false) }
  }

  return <main className="login-screen">
    <section className="login-showcase" aria-label="ResourceTrack inventory management">
      <a className="brand login-brand" href="#login" aria-label="ResourceTrack home">
        <span className="brand-mark">RT</span><span className="brand-name">resource<span>track</span></span>
      </a>
      <div className="login-showcase-copy">
        <span className="showcase-eyebrow">INVENTORY, IN SYNC</span>
        <h1>Track Smarter.<br/><span>Manage Better.</span></h1>
        <p>Smart Inventory &amp; Asset Management</p>
      </div>
      <img className="login-illustration" src="/images/inventory-management-hero.png" alt="3D inventory analytics dashboard with warehouse racks, boxes, and barcode scanner" />
      <div className="showcase-footnote"><span className="showcase-footnote-dot"/>One clear view of everything you manage</div>
    </section>

    <section className="login-panel" aria-label="Sign in">
      <div className="login-card">
        <div className="login-card-heading">
          <span className="login-card-kicker">YOUR WORKSPACE</span>
          <h2>Welcome back</h2>
          <p>Sign in to ResourceTrack</p>
        </div>
        {error && <div className="api-error" role="alert">{error}</div>}
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="login-username">Username</label>
          <div className="login-input-wrap">
            <FieldIcon name="user" />
            <input id="login-username" name="username" autoComplete="username" placeholder="Enter your username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={80} />
          </div>
          <div className="login-password-label"><label htmlFor="login-password">Password</label></div>
          <div className="login-input-wrap">
            <FieldIcon name="lock" />
            <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={72} />
            <button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}><EyeIcon visible={showPassword}/></button>
          </div>
          <button className="button-primary login-submit" type="submit" disabled={submitting} aria-busy={submitting}>{submitting ? <><span className="login-button-spinner" aria-hidden="true"/>Signing in…</> : <>Sign in <span className="login-button-arrow" aria-hidden="true">→</span></>}</button>
        </form>
        <div className="login-card-footer"><span className="footer-lock"><FieldIcon name="lock"/>Secure sign in</span><span>Need access? Contact your administrator.</span></div>
      </div>
    </section>
  </main>
}
