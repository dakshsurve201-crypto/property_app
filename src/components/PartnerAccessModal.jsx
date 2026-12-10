import { useState } from 'react'
import { KeyRound, Shield, Trash2, UserPlus, X } from 'lucide-react'

export default function PartnerAccessModal({ users, currentUser, onAddUser, onToggleActive, onDeleteUser, onClose }) {
  const [newId, setNewId] = useState('')
  const [newName, setNewName] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState('partner')
  const [error, setError] = useState('')

  const isAdmin = currentUser?.role === 'admin'

  function handleAdd(e) {
    e.preventDefault()
    setError('')
    const cleanId = newId.trim().toLowerCase()
    if (!cleanId || cleanId.length < 3) {
      setError('User ID must be at least 3 characters.')
      return
    }
    if (!newPassword || newPassword.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }
    if (users.some((u) => u.id.toLowerCase() === cleanId)) {
      setError('This User ID already exists.')
      return
    }
    onAddUser({
      id: cleanId,
      name: newName.trim() || cleanId,
      password: newPassword,
      role: newRole,
      active: true,
      createdAt: new Date().toISOString(),
    })
    setNewId('')
    setNewName('')
    setNewPassword('')
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} style={{ color: 'var(--accent)' }} />
            <h3>Partner Access &amp; Credentials</h3>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="info-box" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Only authorized User IDs listed below can log in to view, pin, and navigate your Indore &amp; Bhopal property map.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {users.map((u) => (
              <div key={u.id} className="partner-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{u.name}</strong>
                    <span className="status-badge">
                      {u.role === 'admin' ? 'Owner' : 'Partner'}
                    </span>
                    {!u.active && (
                      <span className="status-badge" style={{ color: 'var(--danger)' }}>
                        Paused
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    ID: <code>{u.id}</code> • Password: <code>{isAdmin ? u.password : '••••••'}</code>
                  </div>
                </div>

                {isAdmin && u.id !== currentUser.id && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => onToggleActive(u.id)}
                    >
                      {u.active ? 'Pause' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => onDeleteUser(u.id)}
                      title="Revoke partner access"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {isAdmin ? (
            <form
              onSubmit={handleAdd}
              style={{
                marginTop: 6,
                paddingTop: 14,
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <UserPlus size={15} style={{ color: 'var(--accent)' }} />
                Add New Partner Account
              </strong>
              {error && <div className="error-banner" style={{ marginBottom: 0 }}>{error}</div>}
              <div className="form-grid-2">
                <input
                  className="input-control"
                  type="text"
                  placeholder="Partner ID (e.g. partner3)"
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                />
                <input
                  className="input-control"
                  type="text"
                  placeholder="Display Name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="form-grid-2">
                <input
                  className="input-control"
                  type="text"
                  placeholder="Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <select className="select-control" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                  <option value="partner">Partner (Standard)</option>
                  <option value="admin">Co-Owner (Admin)</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary">
                <KeyRound size={14} />
                Create Partner Login
              </button>
            </form>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Signed in as a Partner. Only the Owner account can add or pause other partner logins.
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
