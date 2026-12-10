import { CITIES, detectCityForCoords } from '../data/cities'

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function formatManeuver(step) {
  const type = step?.maneuver?.type || 'continue'
  const mod = step?.maneuver?.modifier ? ` ${step.maneuver.modifier}` : ''
  const road = step?.name ? ` onto ${step.name}` : ''
  if (type === 'depart') return `Head${mod}${road}`
  if (type === 'arrive') return 'Arrive at destination'
  if (type === 'roundabout' || type === 'rotary') return `Take roundabout${road}`
  if (type === 'turn') return `Turn${mod}${road}`
  return `${type.charAt(0).toUpperCase() + type.slice(1)}${mod}${road}`
}

export async function fetchDrivingRoute(from, to) {
  const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=true`
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 7000)
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) throw new Error('Routing API error')
    const data = await res.json()
    const route = data?.routes?.[0]
    if (!route) throw new Error('No route found')

    const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
    const steps = (route.legs?.[0]?.steps || []).map((step) => ({
      instruction: formatManeuver(step),
      distanceMeters: Math.round(step.distance || 0),
    }))

    return {
      mode: 'road',
      distanceKm: +(route.distance / 1000).toFixed(2),
      durationMin: Math.max(1, Math.round(route.duration / 60)),
      coordinates,
      steps,
    }
  } catch {
    // Graceful offline / fallback direct route
    const km = haversineKm(from.lat, from.lng, to.lat, to.lng)
    const estMinutes = Math.max(1, Math.round((km / 28) * 60))
    return {
      mode: 'direct',
      distanceKm: +km.toFixed(2),
      durationMin: estMinutes,
      coordinates: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      steps: [
        {
          instruction: 'Road routing unavailable offline — showing direct line',
          distanceMeters: Math.round(km * 1000),
        },
      ],
    }
  }
}

export async function searchInCity(query, cityId) {
  const q = (query || '').trim()
  if (!q) return []
  const city = CITIES[cityId]
  const lower = q.toLowerCase()

  const localMatches = city.localities
    .filter((loc) => loc.name.toLowerCase().includes(lower))
    .map((loc) => ({
      label: `${loc.name}, ${city.name}`,
      lat: loc.lat,
      lng: loc.lng,
      source: 'Locality',
    }))

  try {
    const { west, north, east, south } = city.bounds
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&viewbox=${west},${north},${east},${south}&bounded=1&q=${encodeURIComponent(
      `${q}, ${city.name}, Madhya Pradesh`
    )}`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) return localMatches
    const results = await res.json()
    const remoteMatches = (results || [])
      .map((item) => ({
        label: item.display_name.split(',').slice(0, 3).join(', '),
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        source: city.name,
      }))
      .filter((item) => detectCityForCoords(item.lat, item.lng) === cityId)

    const seen = new Set(localMatches.map((m) => m.label.toLowerCase()))
    const merged = [...localMatches]
    for (const item of remoteMatches) {
      if (!seen.has(item.label.toLowerCase())) {
        merged.push(item)
      }
    }
    return merged.slice(0, 7)
  } catch {
    return localMatches
  }
}
