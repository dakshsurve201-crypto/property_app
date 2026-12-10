import { useState } from 'react'
import { Building2, Eye, EyeOff, Lock, MapPin, Moon, ShieldCheck, Sun, User } from 'lucide-react'
import { authenticateUser, getUsers } from '../utils/storage'

export default function LoginView({ theme, onToggleTheme, onLoginSuccess }) {
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const users = getUsers().filter((u) => u.active)

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const res = authenticateUser(userId, password)
    if (!res.ok) {
      setError(res.error)
      return
    }
    onLoginSuccess(res.user)
  }

  function fillDemo(u) {
    setUserId(u.id)
    setPassword(u.password)
    setError('')
  }

  return (
    <div className="login-shell">
      <button
        type="button"
        className="btn btn-secondary btn-icon login-theme-btn"
        onClick={onToggleTheme}
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="login-card">
        <div className="brand-badge">
          <ShieldCheck size={14} />
          Partner-Only Property Workspace
        </div>

        <h1 className="login-title">MP PropMap</h1>
        <p className="login-subtitle">
          Private Indore &amp; Bhopal property map for authorized partners. Sign in with your Partner ID and password to view, pin, and navigate sites.
        </p>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="login-userid">
              Partner User ID
            </label>
            <div className="input-with-icon">
              <input
                id="login-userid"
                className="input-control"
                type="text"
                placeholder="e.g. owner or partner1"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                autoFocus
              />
              <span className="input-trailing-btn" aria-hidden="true">
                <User size={16} />
              </span>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-password">
              Password
            </label>
            <div className="input-with-icon">
              <input
                id="login-password"
                className="input-control"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="input-trailing-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: 6 }}>
            <Lock size={15} />
            Access Indore &amp; Bhopal Map
          </button>
        </form>

        <div className="demo-accounts-box">
          <div className="demo-accounts-title">
            <span>Quick-Fill Partner Credentials</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={12} /> Indore &amp; Bhopal
            </span>
          </div>
          <div className="demo-chip-list">
            {users.slice(0, 3).map((u) => (
              <button
                key={u.id}
                type="button"
                className="demo-chip"
                onClick={() => fillDemo(u)}
              >
                <strong>{u.id}</strong>
                <span>{u.role === 'admin' ? 'Owner' : 'Partner'} • {u.password}</span>
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            marginTop: 14,
            fontSize: 11,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Building2 size={13} />
          <span>Owner can add or remove partner IDs &amp; passwords inside the app.</span>
        </div>
      </div>
    </div>
  )
}
