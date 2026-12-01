import { useState } from 'react'

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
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

  return <main className="login-screen"><section className="login-card">
    <a className="brand login-brand" href="#login"><span className="brand-mark">RT</span><span className="brand-name">resource<span>track</span><small>ASSET MANAGEMENT</small></span></a>
    <span className="section-kicker">SECURE WORKSPACE</span><h1>Welcome back</h1><p>Sign in with your ResourceTrack account.</p>
    {error && <div className="api-error" role="alert">{error}</div>}
    <form className="asset-form" onSubmit={submit}>
      <label>Username<input name="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={80} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={72} /></label>
      <button className="button-primary login-submit" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
    </form>
    <small className="login-help">Ask your workspace administrator for an account.</small>
  </section></main>
}
