import { useRef, useState } from 'react'
import { ImagePlus, MapPin, Upload, X } from 'lucide-react'
import { CITIES } from '../data/cities'
import { compressImageFile, DEAL_STATUSES, PROPERTY_TYPES } from '../utils/storage'

export default function PropertyModal({ initialData, onSave, onClose }) {
  const isEditing = Boolean(initialData?.id)
  const fileInputRef = useRef(null)

  const [title, setTitle] = useState(initialData?.title || '')
  const [city, setCity] = useState(initialData?.city || 'indore')
  const [locality, setLocality] = useState(initialData?.locality || '')
  const [type, setType] = useState(initialData?.type || PROPERTY_TYPES[0])
  const [status, setStatus] = useState(initialData?.status || 'available')
  const [priceArea, setPriceArea] = useState(initialData?.priceArea || '')
  const [contact, setContact] = useState(initialData?.contact || '')
  const [notes, setNotes] = useState(initialData?.notes || '')
  const [images, setImages] = useState(initialData?.images || [])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  async function handleImageFiles(fileList) {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setError('')
    setUploading(true)
    try {
      const compressed = await Promise.all(files.slice(0, 5).map((f) => compressImageFile(f)))
      setImages((prev) => [...prev, ...compressed].slice(0, 6))
    } catch (err) {
      setError(err.message || 'Could not process selected image.')
    } finally {
      setUploading(false)
    }
  }

  function removeImage(index) {
    setImages((prev) => prev.filter((_, idx) => idx !== index))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please enter a property title or name.')
      return
    }
    onSave({
      ...initialData,
      title: title.trim(),
      city,
      locality: locality.trim(),
      type,
      status,
      priceArea: priceArea.trim(),
      contact: contact.trim(),
      notes: notes.trim(),
      images,
    })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={18} style={{ color: 'var(--accent)' }} />
            <h3>{isEditing ? 'Edit Property Pin' : 'Add Property Pin & Notes'}</h3>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="modal-body">
            {error && <div className="error-banner">{error}</div>}

            <div className="info-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="info-box-label">Pinned Coordinates ({CITIES[city]?.name})</div>
                <div className="info-box-value" style={{ fontSize: 12 }}>
                  {initialData.lat.toFixed(5)}, {initialData.lng.toFixed(5)}
                </div>
              </div>
              <span className="status-badge">
                <span className="status-dot" style={{ background: 'var(--accent)' }} />
                {CITIES[city]?.name} Service Area
              </span>
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Property Name / Title *</label>
              <input
                className="input-control"
                type="text"
                placeholder="e.g. Corner Residential Plot near Bypass"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="form-grid-2">
              <div>
                <label className="field-label">Locality / Area</label>
                <input
                  className="input-control"
                  type="text"
                  placeholder="e.g. Vijay Nagar / Arera Colony"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Price &amp; Plot/Built Size</label>
                <input
                  className="input-control"
                  type="text"
                  placeholder="e.g. ₹95 Lakh • 1500 sq ft"
                  value={priceArea}
                  onChange={(e) => setPriceArea(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="field-label">Property Type</label>
                <select className="select-control" value={type} onChange={(e) => setType(e.target.value)}>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">Deal Status</label>
                <select className="select-control" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {DEAL_STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Owner / Broker Contact (Optional)</label>
              <input
                className="input-control"
                type="text"
                placeholder="Name & phone number"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Notes for Partner</label>
              <textarea
                className="textarea-control"
                rows={3}
                placeholder="Facing, road width, title status, client interest, asking price..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Property Images (up to 6 photos)</label>
              <div
                className="upload-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  handleImageFiles(e.dataTransfer.files)
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    handleImageFiles(e.target.files)
                    e.target.value = ''
                  }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  {uploading ? <Upload size={20} /> : <ImagePlus size={20} style={{ color: 'var(--accent)' }} />}
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    {uploading ? 'Compressing image...' : 'Click or drag property photos here'}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    JPG, PNG, or WebP from phone or computer (auto-optimized)
                  </span>
                </div>
              </div>

              {images.length > 0 && (
                <div className="thumb-grid">
                  {images.map((src, idx) => (
                    <div key={idx} className="thumb-item">
                      <img src={src} alt={`Property preview ${idx + 1}`} />
                      <button
                        type="button"
                        className="thumb-remove-btn"
                        onClick={() => removeImage(idx)}
                        title="Remove photo"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {isEditing ? 'Save Changes' : 'Save Pin to Map'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
