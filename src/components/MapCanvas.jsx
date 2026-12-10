import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

maplibregl.setWorkerUrl(workerUrl)
import { Box, Compass, Crosshair, Layers, MapPin, Navigation, Plus, Search, X } from 'lucide-react'
import { CITIES, detectCityForCoords } from '../data/cities'
import { getStatusMeta } from '../utils/storage'
import { searchInCity } from '../utils/routing'

function getStyleUrl(theme, mapStyle) {
  if (mapStyle === 'satellite') {
    return 'https://tiles.openfreemap.org/styles/liberty'
  }
  return theme === 'dark'
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/liberty'
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function createPinMarkerElement(pin, isSelected) {
  const status = getStatusMeta(pin.status)
  const el = document.createElement('div')
  el.className = `pin-marker-wrap maplibre-pin-wrap ${isSelected ? 'selected' : ''}`
  if (isSelected) {
    el.style.zIndex = '10'
  }
  el.innerHTML = `
    <div class="pin-marker-dot" style="background:${status.color}">
      <div class="pin-marker-dot-inner"></div>
    </div>
    <div class="pin-marker-label">${escapeHtml(pin.title)}</div>
  `
  return el
}

function findVectorSourceId(style) {
  const sources = style?.sources || {}
  for (const [id, src] of Object.entries(sources)) {
    if (src.type === 'vector') return id
  }
  return null
}

function findFirstSymbolLayerId(style) {
  const layers = style?.layers || []
  for (const layer of layers) {
    if (layer.type === 'symbol' && layer.layout?.['text-field']) {
      return layer.id
    }
  }
  return undefined
}

export default function MapCanvas({
  activeCityId,
  theme,
  pins,
  selectedPinId,
  dropPinMode,
  pickNavStartMode,
  routeData,
  navOrigin,
  navDestination,
  userLocation,
  onSelectPin,
  onMapClickForPin,
  onMapClickForNavStart,
  onToggleDropPinMode,
  onCancelPickNavStart,
  onLocateUser,
  onOutOfBoundsClick,
  focusTrigger,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const buildingPopupRef = useRef(null)
  const styleReadyRef = useRef(false)
  const appliedStyleKeyRef = useRef('')

  const [mapStyle, setMapStyle] = useState('street') // 'street' | 'satellite'
  const [is3D, setIs3D] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)

  const latestRef = useRef({
    activeCityId,
    theme,
    mapStyle,
    is3D,
    dropPinMode,
    pickNavStartMode,
    routeData,
    navOrigin,
    navDestination,
    userLocation,
    onMapClickForPin,
    onMapClickForNavStart,
    onOutOfBoundsClick,
  })
  latestRef.current = {
    activeCityId,
    theme,
    mapStyle,
    is3D,
    dropPinMode,
    pickNavStartMode,
    routeData,
    navOrigin,
    navDestination,
    userLocation,
    onMapClickForPin,
    onMapClickForNavStart,
    onOutOfBoundsClick,
  }

  function applyBuildingAndSatelliteLayers(map) {
    try {
      const { theme: curTheme, mapStyle: curMapStyle, is3D: cur3D } = latestRef.current
      const style = map.getStyle()
      if (!style) return

    const vectorSourceId = findVectorSourceId(style)
    const firstSymbolId = findFirstSymbolLayerId(style)

    // 1. Satellite hybrid: inject Esri World Imagery underneath roads/buildings/labels
    if (curMapStyle === 'satellite') {
      if (!map.getSource('esri-satellite')) {
        map.addSource('esri-satellite', {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution: 'Tiles &copy; Esri &mdash; World Imagery',
        })
      }

      // Hide opaque land/background fills so satellite imagery shows through
      for (const layer of style.layers || []) {
        const lid = layer.id.toLowerCase()
        if (
          layer.type === 'background' ||
          (layer.type === 'fill' &&
            (lid.includes('land') ||
              lid.includes('park') ||
              lid.includes('water') ||
              lid.includes('residential') ||
              lid.includes('industrial') ||
              lid.includes('wood') ||
              lid.includes('grass')))
        ) {
          map.setLayoutProperty(layer.id, 'visibility', 'none')
        }
      }

      if (!map.getLayer('esri-satellite-layer')) {
        const firstLayerId = style.layers?.[0]?.id
        map.addLayer(
          {
            id: 'esri-satellite-layer',
            type: 'raster',
            source: 'esri-satellite',
            paint: { 'raster-opacity': 1 },
          },
          firstLayerId
        )
      }
    }

    // 2. Enhance houses, buildings, and structures (3D extrusions & 2D outlines)
    if (vectorSourceId) {
      // Remove any pre-existing style 3D layer to keep behavior consistent
      for (const layer of style.layers || []) {
        if (layer.type === 'fill-extrusion' && layer.id !== 'propmap-3d-buildings') {
          map.setLayoutProperty(layer.id, 'visibility', 'none')
        }
      }

      if (map.getLayer('propmap-3d-buildings')) {
        map.removeLayer('propmap-3d-buildings')
      }
      if (map.getLayer('propmap-building-outlines')) {
        map.removeLayer('propmap-building-outlines')
      }

      // Crisp 2D house/building outlines (always helpful in Satellite & 2D mode)
      map.addLayer(
        {
          id: 'propmap-building-outlines',
          type: 'line',
          source: vectorSourceId,
          'source-layer': 'building',
          minzoom: 13.5,
          paint: {
            'line-color':
              curMapStyle === 'satellite'
                ? 'rgba(253, 224, 71, 0.72)'
                : curTheme === 'dark'
                  ? 'rgba(148, 163, 184, 0.45)'
                  : 'rgba(100, 116, 139, 0.45)',
            'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.6, 17, 1.4],
          },
        },
        firstSymbolId
      )

      if (cur3D) {
        map.addLayer(
          {
            id: 'propmap-3d-buildings',
            type: 'fill-extrusion',
            source: vectorSourceId,
            'source-layer': 'building',
            minzoom: 13.2,
            paint: {
              'fill-extrusion-color':
                curMapStyle === 'satellite'
                  ? 'rgba(226, 232, 240, 0.55)'
                  : curTheme === 'dark'
                    ? [
                        'interpolate',
                        ['linear'],
                        ['coalesce', ['get', 'render_height'], 8],
                        0,
                        '#1e293b',
                        20,
                        '#334155',
                        50,
                        '#475569',
                      ]
                    : [
                        'interpolate',
                        ['linear'],
                        ['coalesce', ['get', 'render_height'], 8],
                        0,
                        '#e2e8f0',
                        20,
                        '#cbd5e1',
                        50,
                        '#94a3b8',
                      ],
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                13.2,
                0,
                14,
                ['coalesce', ['get', 'render_height'], 8],
              ],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': curMapStyle === 'satellite' ? 0.48 : 0.85,
            },
          },
          firstSymbolId
        )
      }
    }
    } catch (err) {
      console.warn('Could not apply custom building/satellite layer:', err)
    }
  }

  function syncDynamicOverlays(map) {
    if (!map || !styleReadyRef.current) return
    const {
      activeCityId: cityId,
      theme: curTheme,
      routeData: curRoute,
      navOrigin: curOrigin,
      navDestination: curDest,
      userLocation: curGps,
    } = latestRef.current

    const city = CITIES[cityId]

    // Service boundary polygon
    const ring = [...city.servicePolygon.map(([lat, lng]) => [lng, lat])]
    ring.push(ring[0])
    const boundaryGeoJson = {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [ring] },
    }

    if (map.getSource('city-boundary')) {
      map.getSource('city-boundary').setData(boundaryGeoJson)
    } else {
      map.addSource('city-boundary', { type: 'geojson', data: boundaryGeoJson })
      map.addLayer({
        id: 'city-boundary-line',
        type: 'line',
        source: 'city-boundary',
        paint: {
          'line-color': curTheme === 'dark' ? '#2dd4bf' : '#0f766e',
          'line-width': 2,
          'line-dasharray': [3, 3],
        },
      })
    }

    // Navigation Route
    const routeFeatures = []
    if (curRoute?.coordinates?.length >= 2) {
      routeFeatures.push({
        type: 'Feature',
        properties: { kind: 'route', mode: curRoute.mode },
        geometry: {
          type: 'LineString',
          coordinates: curRoute.coordinates.map(([lat, lng]) => [lng, lat]),
        },
      })
    }
    if (curOrigin) {
      routeFeatures.push({
        type: 'Feature',
        properties: { kind: 'origin' },
        geometry: { type: 'Point', coordinates: [curOrigin.lng, curOrigin.lat] },
      })
    }
    if (curDest) {
      routeFeatures.push({
        type: 'Feature',
        properties: { kind: 'destination' },
        geometry: { type: 'Point', coordinates: [curDest.lng, curDest.lat] },
      })
    }
    if (curGps) {
      routeFeatures.push({
        type: 'Feature',
        properties: { kind: 'gps' },
        geometry: { type: 'Point', coordinates: [curGps.lng, curGps.lat] },
      })
    }

    const routeCollection = { type: 'FeatureCollection', features: routeFeatures }
    if (map.getSource('propmap-overlays')) {
      map.getSource('propmap-overlays').setData(routeCollection)
    } else {
      map.addSource('propmap-overlays', { type: 'geojson', data: routeCollection })
      map.addLayer({
        id: 'propmap-route-line',
        type: 'line',
        source: 'propmap-overlays',
        filter: ['==', ['get', 'kind'], 'route'],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#2563eb',
          'line-width': 5,
          'line-opacity': 0.92,
        },
      })
      map.addLayer({
        id: 'propmap-origin-dot',
        type: 'circle',
        source: 'propmap-overlays',
        filter: ['==', ['get', 'kind'], 'origin'],
        paint: {
          'circle-radius': 7,
          'circle-color': '#2563eb',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
      map.addLayer({
        id: 'propmap-dest-dot',
        type: 'circle',
        source: 'propmap-overlays',
        filter: ['==', ['get', 'kind'], 'destination'],
        paint: {
          'circle-radius': 8,
          'circle-color': '#10b981',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
      map.addLayer({
        id: 'propmap-gps-dot',
        type: 'circle',
        source: 'propmap-overlays',
        filter: ['==', ['get', 'kind'], 'gps'],
        paint: {
          'circle-radius': 8,
          'circle-color': '#0ea5e9',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
        },
      })
    }
  }

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return
    const city = CITIES[activeCityId]
    const initialKey = `${theme}:${mapStyle}`
    appliedStyleKeyRef.current = initialKey

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getStyleUrl(theme, mapStyle),
      center: [city.center[1], city.center[0]],
      zoom: 13.5,
      minZoom: 11,
      maxZoom: 19,
      pitch: is3D ? 48 : 0,
      bearing: 0,
      maxBounds: [
        [city.bounds.west, city.bounds.south],
        [city.bounds.east, city.bounds.north],
      ],
      antialias: true,
    })

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right')

    map.on('error', (ev) => {
      console.warn('MapLibre warning/error:', ev?.error?.message || ev)
    })

    map.on('style.load', () => {
      styleReadyRef.current = true
      applyBuildingAndSatelliteLayers(map)
      syncDynamicOverlays(map)
    })

    map.on('click', (e) => {
      const { lng, lat } = e.lngLat
      const cb = latestRef.current
      const detected = detectCityForCoords(lat, lng)
      if (!detected) {
        cb.onOutOfBoundsClick?.()
        return
      }
      if (cb.pickNavStartMode) {
        cb.onMapClickForNavStart?.({ lat, lng, label: 'Map Point' })
        return
      }
      if (cb.dropPinMode) {
        // Check if user clicked directly on a building/house feature
        const buildingFeatures = map.queryRenderedFeatures(e.point).filter((f) => {
          const sl = f.sourceLayer || ''
          return sl === 'building' || f.layer?.id?.includes('building')
        })
        const bName = buildingFeatures[0]?.properties?.name || ''
        cb.onMapClickForPin?.({ lat, lng, city: detected, suggestedTitle: bName })
        return
      }

      // If user clicked a building/house while browsing, offer a quick "Pin This Structure" popup
      const buildingFeatures = map
        .queryRenderedFeatures(e.point)
        .filter((f) => (f.sourceLayer || '') === 'building' || f.layer?.id?.includes('building'))

      if (buildingFeatures.length > 0 && map.getZoom() >= 14.5) {
        const props = buildingFeatures[0].properties || {}
        const label = props.name || 'Building / House Structure'
        const sub = props.class ? `Type: ${props.class}` : 'Tap below to pin & add notes'

        if (buildingPopupRef.current) buildingPopupRef.current.remove()

        const popupNode = document.createElement('div')
        popupNode.className = 'structure-popup'
        popupNode.innerHTML = `
          <div style="font-weight:700;font-size:12px;margin-bottom:2px;">${escapeHtml(label)}</div>
          <div style="font-size:11px;opacity:0.75;margin-bottom:8px;">${escapeHtml(sub)}</div>
          <button type="button" class="structure-pin-btn">+ Pin This Structure</button>
        `
        popupNode.querySelector('.structure-pin-btn').addEventListener('click', () => {
          buildingPopupRef.current?.remove()
          cb.onMapClickForPin?.({
            lat,
            lng,
            city: detected,
            suggestedTitle: props.name || '',
          })
        })

        buildingPopupRef.current = new maplibregl.Popup({ closeButton: true, offset: 10 })
          .setLngLat([lng, lat])
          .setDOMContent(popupNode)
          .addTo(map)
      }
    })

    mapRef.current = map

    return () => {
      styleReadyRef.current = false
      if (buildingPopupRef.current) buildingPopupRef.current.remove()
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Switch MapLibre style when theme or mapStyle changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const nextKey = `${theme}:${mapStyle}`
    if (appliedStyleKeyRef.current === nextKey) return
    appliedStyleKeyRef.current = nextKey
    styleReadyRef.current = false
    map.setStyle(getStyleUrl(theme, mapStyle))
  }, [theme, mapStyle])

  // Toggle 3D pitch & building extrusions
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.easeTo({ pitch: is3D ? 48 : 0, duration: 450 })
    if (styleReadyRef.current) {
      applyBuildingAndSatelliteLayers(map)
    }
  }, [is3D])

  // Switch city bounds & fly to city center
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const city = CITIES[activeCityId]
    map.setMaxBounds([
      [city.bounds.west, city.bounds.south],
      [city.bounds.east, city.bounds.north],
    ])
    map.flyTo({
      center: [city.center[1], city.center[0]],
      zoom: 13.5,
      pitch: is3D ? 48 : 0,
      duration: 850,
    })
    syncDynamicOverlays(map)
    setSearchResults([])
    setSearchQuery('')
  }, [activeCityId])

  // Sync overlays when route/GPS/theme updates
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    syncDynamicOverlays(map)
    if (routeData?.coordinates?.length >= 2) {
      const bounds = new maplibregl.LngLatBounds()
      routeData.coordinates.forEach(([lat, lng]) => bounds.extend([lng, lat]))
      map.fitBounds(bounds, { padding: 80, maxZoom: 16.5, duration: 700 })
    }
  }, [routeData, navOrigin, navDestination, userLocation, theme])

  // Fly to selected pin / GPS
  useEffect(() => {
    const map = mapRef.current
    if (!map || !focusTrigger) return
    map.flyTo({
      center: [focusTrigger.lng, focusTrigger.lat],
      zoom: Math.max(map.getZoom(), 16),
      pitch: is3D ? 50 : 0,
      duration: 750,
    })
  }, [focusTrigger])

  // Render property markers
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    pins.forEach((pin) => {
      const el = createPinMarkerElement(pin, pin.id === selectedPinId)
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        onSelectPin(pin)
      })
      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map)
      markersRef.current.push(marker)
    })
  }, [pins, selectedPinId, onSelectPin])

  // Cursor hint when in drop-pin or pick-nav-start mode
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.getCanvas().style.cursor = dropPinMode || pickNavStartMode ? 'crosshair' : ''
  }, [dropPinMode, pickNavStartMode])

  async function handleSearchSubmit(e) {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setIsSearching(true)
    const results = await searchInCity(searchQuery, activeCityId)
    setSearchResults(results)
    setIsSearching(false)
  }

  function handleSelectSearchResult(res) {
    const map = mapRef.current
    if (map) {
      map.flyTo({
        center: [res.lng, res.lat],
        zoom: 16,
        pitch: is3D ? 50 : 0,
        duration: 800,
      })
    }
    setSearchResults([])
  }

  function handleJumpLocality(loc) {
    const map = mapRef.current
    if (map) {
      map.flyTo({
        center: [loc.lng, loc.lat],
        zoom: 16,
        pitch: is3D ? 50 : 0,
        duration: 800,
      })
    }
  }

  const city = CITIES[activeCityId]

  return (
    <div className="map-stage">
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* Top Floating Search & Controls */}
      <div className="map-floating-top">
        <div className="map-search-box">
          <form className="map-search-input-wrap" onSubmit={handleSearchSubmit}>
            <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              type="text"
              placeholder={`Search locality or road in ${city.name}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn-ghost"
                style={{ border: 'none', cursor: 'pointer', padding: 4, display: 'flex' }}
                onClick={() => {
                  setSearchQuery('')
                  setSearchResults([])
                }}
              >
                <X size={14} />
              </button>
            )}
            <button type="submit" className="btn btn-primary" style={{ padding: '5px 10px', fontSize: 12 }}>
              {isSearching ? '...' : 'Go'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="search-results-dropdown">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.label}-${idx}`}
                  type="button"
                  className="search-result-item"
                  onClick={() => handleSelectSearchResult(res)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                    <span>{res.label}</span>
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{res.source}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="map-toolbar-right">
          <div className="floating-pill-group">
            <button
              type="button"
              className={`btn ${dropPinMode ? 'btn-primary' : 'btn-ghost'}`}
              onClick={onToggleDropPinMode}
              title="Click on any house, building, or plot to add a property pin"
            >
              <Plus size={15} />
              {dropPinMode ? 'Click Map to Pin...' : 'Drop Pin'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onLocateUser}
              title="Center on my GPS location (if inside Indore/Bhopal)"
            >
              <Crosshair size={15} />
              <span className="hide-mobile">My GPS</span>
            </button>
          </div>

          <div className="floating-pill-group">
            <button
              type="button"
              className={`btn ${is3D ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setIs3D((prev) => !prev)}
              title="Toggle 3D Houses & Buildings"
            >
              <Box size={14} />
              3D Buildings
            </button>
            <button
              type="button"
              className={`btn ${mapStyle === 'street' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setMapStyle('street')}
            >
              <Compass size={14} />
              Map
            </button>
            <button
              type="button"
              className={`btn ${mapStyle === 'satellite' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setMapStyle('satellite')}
            >
              <Layers size={14} />
              Satellite
            </button>
          </div>
        </div>
      </div>

      {/* Mode Banner */}
      {dropPinMode && (
        <div className="drop-mode-banner">
          <MapPin size={16} />
          <span>Click any building, house, or plot in {city.name} to drop a pin</span>
          <button
            type="button"
            onClick={onToggleDropPinMode}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: 'inherit',
              borderRadius: 999,
              padding: '2px 8px',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {pickNavStartMode && (
        <div className="drop-mode-banner" style={{ background: '#2563eb', color: '#fff' }}>
          <Navigation size={16} />
          <span>Click anywhere inside {city.name} to set your Navigation Start Point</span>
          <button
            type="button"
            onClick={onCancelPickNavStart}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              borderRadius: 999,
              padding: '2px 8px',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Quick Locality Strip */}
      <div className="locality-strip">
        {city.localities.map((loc) => (
          <button
            key={loc.name}
            type="button"
            className="locality-chip"
            onClick={() => handleJumpLocality(loc)}
          >
            {loc.name}
          </button>
        ))}
      </div>
    </div>
  )
}
