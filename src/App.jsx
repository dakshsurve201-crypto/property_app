import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Image as ImageIcon,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Plus,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { CITIES, detectCityForCoords } from './data/cities'
import {
  clearSessionUser,
  DEAL_STATUSES,
  getPins,
  getSessionUser,
  getStatusMeta,
  getTheme,
  getUsers,
  saveAllPins,
  saveTheme,
  saveUsers,
} from './utils/storage'
import { fetchDrivingRoute } from './utils/routing'
import LoginView from './components/LoginView'
import MapCanvas from './components/MapCanvas'
import PropertyModal from './components/PropertyModal'
import PinDetailDrawer from './components/PinDetailDrawer'
import NavigationPanel from './components/NavigationPanel'
import PartnerAccessModal from './components/PartnerAccessModal'

export default function App() {
  const [theme, setTheme] = useState(() => getTheme())
  const [currentUser, setCurrentUser] = useState(() => getSessionUser())
  const [users, setUsers] = useState(() => getUsers())
  const [pins, setPins] = useState(() => getPins())

  const [activeCityId, setActiveCityId] = useState('indore')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [listSearch, setListSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [selectedPinId, setSelectedPinId] = useState(null)
  const [focusTrigger, setFocusTrigger] = useState(null)

  const [dropPinMode, setDropPinMode] = useState(false)
  const [editingPinData, setEditingPinData] = useState(null)

  const [showPartnersModal, setShowPartnersModal] = useState(false)
  const [lightboxImage, setLightboxImage] = useState(null)
  const [toast, setToast] = useState('')

  // Navigation state
  const [navDestination, setNavDestination] = useState(null)
  const [navOrigin, setNavOrigin] = useState(null)
  const [routeData, setRouteData] = useState(null)
  const [loadingRoute, setLoadingRoute] = useState(false)
  const [pickNavStartMode, setPickNavStartMode] = useState(false)
  const [userLocation, setUserLocation] = useState(null)

  // Apply theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    saveTheme(theme)
  }, [theme])

  const showToast = useCallback((message) => {
    setToast(message)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(t)
  }, [toast])

  // Compute route whenever navOrigin & navDestination are set
  useEffect(() => {
    if (!navDestination || !navOrigin) {
      setRouteData(null)
      return
    }
    let cancelled = false
    setLoadingRoute(true)
    fetchDrivingRoute(navOrigin, navDestination).then((data) => {
      if (!cancelled) {
        setRouteData(data)
        setLoadingRoute(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [navOrigin, navDestination])

  const cityPins = useMemo(() => {
    return pins.filter((p) => p.city === activeCityId)
  }, [pins, activeCityId])

  const filteredPins = useMemo(() => {
    const q = listSearch.trim().toLowerCase()
    return cityPins.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q) ||
        (p.createdBy || '').toLowerCase().includes(q)
      )
    })
  }, [cityPins, listSearch, statusFilter])

  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) || null,
    [pins, selectedPinId]
  )

  const cityCounts = useMemo(() => {
    return {
      indore: pins.filter((p) => p.city === 'indore').length,
      bhopal: pins.filter((p) => p.city === 'bhopal').length,
    }
  }, [pins])

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  function handleLogout() {
    clearSessionUser()
    setCurrentUser(null)
    setSelectedPinId(null)
    setNavDestination(null)
    setNavOrigin(null)
    setRouteData(null)
  }

  function handleCitySwitch(cityId) {
    setActiveCityId(cityId)
    setSelectedPinId(null)
    setDropPinMode(false)
    setPickNavStartMode(false)
  }

  const handleSelectPin = useCallback((pin) => {
    setActiveCityId(pin.city)
    setSelectedPinId(pin.id)
    setFocusTrigger({ lat: pin.lat, lng: pin.lng, ts: Date.now() })
  }, [])

  const handleMapClickForPin = useCallback(({ lat, lng, city, suggestedTitle }) => {
    setDropPinMode(false)
    setEditingPinData({
      lat,
      lng,
      city,
      title: suggestedTitle || '',
    })
  }, [])

  function handleSavePin(pinPayload) {
    const now = new Date().toISOString()
    if (pinPayload.id) {
      const updated = pins.map((p) =>
        p.id === pinPayload.id
          ? {
              ...p,
              ...pinPayload,
              updatedBy: currentUser.id,
              updatedAt: now,
            }
          : p
      )
      setPins(updated)
      saveAllPins(updated)
      setSelectedPinId(pinPayload.id)
      showToast('Property pin updated')
    } else {
      const newPin = {
        ...pinPayload,
        id: `pin-${Date.now()}`,
        createdBy: currentUser.id,
        updatedBy: currentUser.id,
        createdAt: now,
        updatedAt: now,
      }
      const updated = [newPin, ...pins]
      setPins(updated)
      saveAllPins(updated)
      setSelectedPinId(newPin.id)
      setFocusTrigger({ lat: newPin.lat, lng: newPin.lng, ts: Date.now() })
      showToast(`Pinned "${newPin.title}" in ${CITIES[newPin.city]?.name}`)
    }
    setEditingPinData(null)
  }

  function handleDeletePin(pin) {
    if (!window.confirm(`Delete "${pin.title}" from the shared map?`)) return
    const updated = pins.filter((p) => p.id !== pin.id)
    setPins(updated)
    saveAllPins(updated)
    if (selectedPinId === pin.id) setSelectedPinId(null)
    if (navDestination?.id === pin.id) {
      setNavDestination(null)
      setRouteData(null)
    }
    showToast('Property pin deleted')
  }

  function handleLocateUser(callback) {
    if (!navigator.geolocation) {
      showToast('GPS location is not supported in this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        const detected = detectCityForCoords(lat, lng)
        if (!detected) {
          showToast('Your current GPS is outside Indore & Bhopal map bounds.')
          if (typeof callback === 'function') callback(null)
          return
        }
        const loc = { lat, lng, label: 'My Current GPS' }
        setUserLocation(loc)
        setActiveCityId(detected)
        setFocusTrigger({ lat, lng, ts: Date.now() })
        if (typeof callback === 'function') callback(loc)
      },
      () => {
        showToast('Could not read GPS location. Allow location access or pick a landmark.')
        if (typeof callback === 'function') callback(null)
      },
      { enableHighAccuracy: true, timeout: 7000 }
    )
  }

  function handleStartNavigation(pin) {
    setActiveCityId(pin.city)
    setNavDestination(pin)
    setPickNavStartMode(false)
    const defaultLandmark = CITIES[pin.city].landmarks[0]
    if (userLocation && detectCityForCoords(userLocation.lat, userLocation.lng) === pin.city) {
      setNavOrigin(userLocation)
    } else if (defaultLandmark) {
      setNavOrigin({
        id: defaultLandmark.id,
        label: defaultLandmark.name,
        lat: defaultLandmark.lat,
        lng: defaultLandmark.lng,
      })
    }
  }

  function handleAddUser(userObj) {
    const updated = [...users, userObj]
    setUsers(updated)
    saveUsers(updated)
    showToast(`Added partner account: ${userObj.id}`)
  }

  function handleToggleUserActive(userId) {
    const updated = users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u))
    setUsers(updated)
    saveUsers(updated)
  }

  function handleDeleteUser(userId) {
    const updated = users.filter((u) => u.id !== userId)
    setUsers(updated)
    saveUsers(updated)
    showToast(`Removed partner account: ${userId}`)
  }

  if (!currentUser) {
    return (
      <LoginView
        theme={theme}
        onToggleTheme={toggleTheme}
        onLoginSuccess={(user) => {
          setCurrentUser(user)
          setUsers(getUsers())
        }}
      />
    )
  }

  return (
    <div className="app-shell">
      {/* Top Navbar */}
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setSidebarOpen((prev) => !prev)}
            title="Toggle Property List"
          >
            <Menu size={18} />
          </button>
          <div className="app-logo">
            <div className="app-logo-mark">
              <Building2 size={18} />
            </div>
            <span className="hide-mobile">MP PropMap</span>
          </div>
        </div>

        <div className="topbar-center">
          <div className="city-tabs" role="tablist" aria-label="Select City">
            {Object.values(CITIES).map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={activeCityId === c.id}
                className={`city-tab ${activeCityId === c.id ? 'active' : ''}`}
                onClick={() => handleCitySwitch(c.id)}
              >
                <MapPin size={13} />
                {c.name}
                <span className="city-count-pill">{cityCounts[c.id]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowPartnersModal(true)}
            title="Manage authorized partner accounts"
          >
            <Users size={15} />
            <span className="hide-mobile">Partners</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <div className="user-pill hide-mobile" title={`Signed in as ${currentUser.name}`}>
            <span className="user-avatar">{currentUser.id.slice(0, 2).toUpperCase()}</span>
            <span style={{ fontWeight: 600 }}>{currentUser.id}</span>
          </div>

          <button type="button" className="btn btn-ghost btn-icon" onClick={handleLogout} title="Sign Out">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="workspace">
        {/* Left Sidebar: Property Pins List */}
        <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
          <div className="sidebar-header">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: 14, fontFamily: 'var(--font-display)' }}>
                  {CITIES[activeCityId].name} Properties ({filteredPins.length})
                </strong>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Shared across authorized partners
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '6px 10px', fontSize: 12 }}
                onClick={() => {
                  setDropPinMode(true)
                  showToast(`Click anywhere on ${CITIES[activeCityId].name} map to drop a pin`)
                }}
              >
                <Plus size={14} />
                New Pin
              </button>
            </div>

            <div className="search-row">
              <Search size={14} />
              <input
                className="input-control"
                type="text"
                placeholder="Filter by name, note, locality..."
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
              />
              {listSearch && (
                <button
                  type="button"
                  onClick={() => setListSearch('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                All
              </button>
              {DEAL_STATUSES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`filter-pill ${statusFilter === s.id ? 'active' : ''}`}
                  onClick={() => setStatusFilter(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pin-list">
            {filteredPins.length === 0 ? (
              <div
                style={{
                  padding: 28,
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: 13,
                }}
              >
                No properties match this filter in {CITIES[activeCityId].name}. Click <strong>Drop Pin</strong> on the map to add one!
              </div>
            ) : (
              filteredPins.map((pin) => {
                const status = getStatusMeta(pin.status)
                const thumb = pin.images?.[0]
                return (
                  <div
                    key={pin.id}
                    className={`pin-card ${selectedPinId === pin.id ? 'selected' : ''}`}
                    onClick={() => handleSelectPin(pin)}
                  >
                    {thumb ? (
                      <img className="pin-card-thumb" src={thumb} alt={pin.title} />
                    ) : (
                      <div className="pin-card-thumb">
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <div className="pin-card-body">
                      <h4 className="pin-card-title">{pin.title}</h4>
                      <div className="pin-card-meta">
                        {pin.priceArea || pin.type}
                        {pin.locality ? ` • ${pin.locality}` : ''}
                      </div>
                      <div className="pin-card-footer">
                        <span className="status-badge">
                          <span className="status-dot" style={{ background: status.color }} />
                          {status.label}
                        </span>
                        <span>by {pin.createdBy}</span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </aside>

        {/* Interactive Indore & Bhopal Map */}
        <MapCanvas
          activeCityId={activeCityId}
          theme={theme}
          pins={cityPins}
          selectedPinId={selectedPinId}
          dropPinMode={dropPinMode}
          pickNavStartMode={pickNavStartMode}
          routeData={routeData}
          navOrigin={navOrigin}
          navDestination={navDestination}
          userLocation={userLocation}
          onSelectPin={handleSelectPin}
          onMapClickForPin={handleMapClickForPin}
          onMapClickForNavStart={(pt) => {
            setPickNavStartMode(false)
            setNavOrigin(pt)
          }}
          onToggleDropPinMode={() => {
            setPickNavStartMode(false)
            setDropPinMode((prev) => !prev)
          }}
          onCancelPickNavStart={() => setPickNavStartMode(false)}
          onLocateUser={() => handleLocateUser()}
          onOutOfBoundsClick={() =>
            showToast('Map is restricted to Indore & Bhopal city areas only.')
          }
          focusTrigger={focusTrigger}
        />

        {/* Selected Pin Detail Drawer */}
        <PinDetailDrawer
          pin={selectedPin}
          onClose={() => setSelectedPinId(null)}
          onEdit={(p) => setEditingPinData(p)}
          onDelete={handleDeletePin}
          onNavigate={handleStartNavigation}
          onOpenImage={(src) => setLightboxImage(src)}
        />

        {/* Navigation Route Panel */}
        <NavigationPanel
          activeCityId={activeCityId}
          destination={navDestination}
          origin={navOrigin}
          routeData={routeData}
          loadingRoute={loadingRoute}
          onSelectOrigin={(pt) => setNavOrigin(pt)}
          onUseGpsOrigin={() =>
            handleLocateUser((loc) => {
              if (loc) setNavOrigin(loc)
            })
          }
          onPickOnMap={() => {
            setDropPinMode(false)
            setPickNavStartMode(true)
          }}
          onClose={() => {
            setNavDestination(null)
            setRouteData(null)
            setPickNavStartMode(false)
          }}
        />
      </div>

      {/* Add / Edit Property Pin Modal */}
      {editingPinData && (
        <PropertyModal
          initialData={editingPinData}
          onSave={handleSavePin}
          onClose={() => setEditingPinData(null)}
        />
      )}

      {/* Partner Access Management Modal */}
      {showPartnersModal && (
        <PartnerAccessModal
          users={users}
          currentUser={currentUser}
          onAddUser={handleAddUser}
          onToggleActive={handleToggleUserActive}
          onDeleteUser={handleDeleteUser}
          onClose={() => setShowPartnersModal(false)}
        />
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <div className="lightbox-overlay" onClick={() => setLightboxImage(null)}>
          <img src={lightboxImage} alt="Property full view" />
        </div>
      )}

      {/* Toast Notification */}
      {toast && <div className="toast-banner">{toast}</div>}
    </div>
  )
}
