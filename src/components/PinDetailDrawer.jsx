import { Calendar, Edit3, ExternalLink, Image as ImageIcon, MapPin, Navigation, Phone, Trash2, User, X } from 'lucide-react'
import { CITIES } from '../data/cities'
import { getStatusMeta } from '../utils/storage'

export default function PinDetailDrawer({
  pin,
  onClose,
  onEdit,
  onDelete,
  onNavigate,
  onOpenImage,
}) {
  if (!pin) return null

  const status = getStatusMeta(pin.status)
  const cityName = CITIES[pin.city]?.name || pin.city
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lng}`

  return (
    <aside className="detail-drawer">
      <div className="detail-header">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <span className="status-badge">
              <span className="status-dot" style={{ background: status.color }} />
              {status.label}
            </span>
            <span className="status-badge">{cityName}</span>
          </div>
          <h3 style={{ margin: 0, fontSize: 16, fontFamily: 'var(--font-display)', lineHeight: 1.3 }}>
            {pin.title}
          </h3>
          {pin.locality && (
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={12} />
              {pin.locality}
            </div>
          )}
        </div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} title="Close details">
          <X size={18} />
        </button>
      </div>

      <div className="detail-body">
        {pin.images?.length > 0 ? (
          <div className="detail-gallery">
            {pin.images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt={`${pin.title} photo ${idx + 1}`}
                onClick={() => onOpenImage(src)}
              />
            ))}
          </div>
        ) : (
          <div
            className="info-box"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--text-muted)',
              fontSize: 12,
            }}
          >
            <ImageIcon size={16} />
            <span>No property image added yet. Click Edit to attach photos.</span>
          </div>
        )}

        <div className="detail-info-grid">
          <div className="info-box">
            <div className="info-box-label">Price &amp; Size</div>
            <div className="info-box-value">{pin.priceArea || 'Not specified'}</div>
          </div>
          <div className="info-box">
            <div className="info-box-label">Property Type</div>
            <div className="info-box-value">{pin.type}</div>
          </div>
        </div>

        {pin.contact && (
          <div className="info-box" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Phone size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <div>
              <div className="info-box-label">Owner / Broker Contact</div>
              <div className="info-box-value" style={{ fontSize: 12 }}>
                {pin.contact}
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="field-label">Shared Partner Notes</div>
          <div className="notes-box">{pin.notes || 'No notes added for this property yet.'}</div>
        </div>

        <div
          style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <User size={12} /> Pinned by <strong>{pin.createdBy}</strong>
            {pin.updatedBy && pin.updatedBy !== pin.createdBy ? ` • Edited by ${pin.updatedBy}` : ''}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={12} /> Updated {new Date(pin.updatedAt).toLocaleDateString()}
          </span>
          <span>
            GPS: {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
          </span>
        </div>
      </div>

      <div className="detail-footer">
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={() => onNavigate(pin)}
          >
            <Navigation size={14} />
            Navigate Here
          </button>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
            style={{ textDecoration: 'none' }}
            title="Open in Google Maps"
          >
            <ExternalLink size={14} />
          </a>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => onEdit(pin)}>
            <Edit3 size={14} />
            Edit Pin &amp; Photo
          </button>
          <button type="button" className="btn btn-danger" onClick={() => onDelete(pin)}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </aside>
  )
}
