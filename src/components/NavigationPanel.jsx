import { Clock, Crosshair, ExternalLink, MapPin, Navigation, Route, X } from 'lucide-react'
import { CITIES } from '../data/cities'

export default function NavigationPanel({
  activeCityId,
  destination,
  origin,
  routeData,
  loadingRoute,
  onSelectOrigin,
  onUseGpsOrigin,
  onPickOnMap,
  onClose,
}) {
  if (!destination) return null

  const city = CITIES[destination.city] || CITIES[activeCityId]
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`

  return (
    <div className="nav-panel">
      <div className="nav-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Navigation size={16} style={{ color: 'var(--accent)' }} />
          <strong style={{ fontSize: 14 }}>Property Navigation</strong>
        </div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} title="Close navigation">
          <X size={16} />
        </button>
      </div>

      <div className="nav-panel-body">
        <div className="info-box">
          <div className="info-box-label">Destination Property</div>
          <div className="info-box-value" style={{ fontSize: 13 }}>
            {destination.title}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            {destination.locality ? `${destination.locality}, ` : ''}
            {city.name}
          </div>
        </div>

        <div className="field-group" style={{ marginBottom: 0 }}>
          <label className="field-label">Starting Point ({city.name})</label>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1, fontSize: 12, padding: '7px 10px' }}
              onClick={onUseGpsOrigin}
            >
              <Crosshair size={13} />
              My GPS
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1, fontSize: 12, padding: '7px 10px' }}
              onClick={onPickOnMap}
            >
              <MapPin size={13} />
              Pick on Map
            </button>
          </div>
          <select
            className="select-control"
            style={{ fontSize: 12, padding: '8px 10px' }}
            value={origin?.id || 'custom'}
            onChange={(e) => {
              const lm = city.landmarks.find((l) => l.id === e.target.value)
              if (lm) {
                onSelectOrigin({ id: lm.id, label: lm.name, lat: lm.lat, lng: lm.lng })
              }
            }}
          >
            <option value="custom" disabled>
              {origin ? `From: ${origin.label}` : 'Or select a landmark...'}
            </option>
            {city.landmarks.map((lm) => (
              <option key={lm.id} value={lm.id}>
                From: {lm.name}
              </option>
            ))}
          </select>
        </div>

        {loadingRoute && (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '6px 0' }}>
            Calculating driving route...
          </div>
        )}

        {!loadingRoute && routeData && (
          <>
            <div className="nav-stats-bar">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Route size={15} />
                {routeData.distanceKm} km
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} />
                ~{routeData.durationMin} min drive
              </span>
            </div>

            {routeData.steps?.length > 0 && (
              <div className="nav-steps-list">
                {routeData.steps.slice(0, 12).map((step, idx) => (
                  <div key={idx} className="nav-step-item">
                    <span>
                      {idx + 1}. {step.instruction}
                    </span>
                    <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {step.distanceMeters >= 1000
                        ? `${(step.distanceMeters / 1000).toFixed(1)} km`
                        : `${step.distanceMeters} m`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary btn-full"
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={14} />
          Turn-by-Turn in Google Maps
        </a>
      </div>
    </div>
  )
}
