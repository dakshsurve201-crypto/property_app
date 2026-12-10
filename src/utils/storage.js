const USERS_KEY = 'mp_propmap_users_v1'
const SESSION_KEY = 'mp_propmap_session_v1'
const PINS_KEY = 'mp_propmap_pins_v1'
const THEME_KEY = 'mp_propmap_theme_v1'

export const PROPERTY_TYPES = [
  'Plot / Land',
  'House / Villa',
  'Flat / Apartment',
  'Commercial',
  'Agricultural',
]

export const DEAL_STATUSES = [
  { id: 'available', label: 'Available', color: '#10b981' },
  { id: 'visit', label: 'Site Visit', color: '#f59e0b' },
  { id: 'negotiating', label: 'Negotiating', color: '#3b82f6' },
  { id: 'sold', label: 'Closed / Sold', color: '#ef4444' },
]

export function getStatusMeta(statusId) {
  return DEAL_STATUSES.find((s) => s.id === statusId) || DEAL_STATUSES[0]
}

const DEFAULT_USERS = [
  {
    id: 'owner',
    password: 'indore2026',
    name: 'Rajesh Sharma (Owner)',
    role: 'admin',
    active: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'partner1',
    password: 'bhopal2026',
    name: 'Amit Verma (Partner)',
    role: 'partner',
    active: true,
    createdAt: '2026-12-01T09:05:00.000Z',
  },
  {
    id: 'partner2',
    password: 'mp2026',
    name: 'Neha Joshi (Field Exec)',
    role: 'partner',
    active: true,
    createdAt: '2026-12-02T11:30:00.000Z',
  },
]

function makeSampleSvgDataUri(title, subtitle, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="${accent}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="380" fill="url(#g)"/>
    <circle cx="540" cy="70" r="90" fill="rgba(255,255,255,0.08)"/>
    <path d="M90 280 L210 170 L320 260 L410 190 L550 280 Z" fill="rgba(255,255,255,0.12)"/>
    <rect x="44" y="44" width="130" height="28" rx="14" fill="rgba(255,255,255,0.18)"/>
    <text x="109" y="63" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="700">SITE PREVIEW</text>
    <text x="44" y="295" fill="#ffffff" font-family="sans-serif" font-size="28" font-weight="700">${title}</text>
    <text x="44" y="330" fill="rgba(255,255,255,0.85)" font-family="sans-serif" font-size="17">${subtitle}</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const DEFAULT_PINS = [
  {
    id: 'pin-indore-1',
    city: 'indore',
    lat: 22.7568,
    lng: 75.8992,
    title: 'Corner Commercial Plot - Vijay Nagar',
    locality: 'Vijay Nagar / MR-10',
    type: 'Commercial',
    status: 'available',
    priceArea: '₹2.4 Cr • 2,400 sq ft',
    contact: 'Mr. Patidar (+91 98260-XXXXX)',
    notes: 'East-facing corner plot 150m from MR-10 main road. Clear title & diversion done. Ideal for showroom or clinic.',
    images: [makeSampleSvgDataUri('Vijay Nagar Corner Plot', '2,400 sq ft • East Facing', '#059669')],
    createdBy: 'owner',
    updatedBy: 'owner',
    createdAt: '2026-12-03T10:15:00.000Z',
    updatedAt: '2026-12-03T10:15:00.000Z',
  },
  {
    id: 'pin-indore-2',
    city: 'indore',
    lat: 22.7795,
    lng: 75.8211,
    title: 'Super Corridor Township Plot #42',
    locality: 'Super Corridor',
    type: 'Plot / Land',
    status: 'negotiating',
    priceArea: '₹78 Lakh • 1,500 sq ft',
    contact: 'Direct Owner (verified)',
    notes: 'Gated colony near Infosys/TCS campus. 40ft wide road in front. Buyer offered ₹74L; partner to follow up.',
    images: [makeSampleSvgDataUri('Super Corridor Plot #42', '1,500 sq ft • Gated Township', '#2563eb')],
    createdBy: 'partner1',
    updatedBy: 'partner1',
    createdAt: '2026-12-05T14:20:00.000Z',
    updatedAt: '2026-12-06T09:10:00.000Z',
  },
  {
    id: 'pin-bhopal-1',
    city: 'bhopal',
    lat: 23.2158,
    lng: 77.4349,
    title: 'Duplex Villa - E-4 Arera Colony',
    locality: 'Arera Colony',
    type: 'House / Villa',
    status: 'visit',
    priceArea: '₹1.85 Cr • 2,100 sq ft',
    contact: 'Mrs. Saxena (+91 94250-XXXXX)',
    notes: 'Semi-furnished 4BHK duplex near 10 No. Market. Site visit scheduled with client tomorrow at 4 PM.',
    images: [makeSampleSvgDataUri('E-4 Arera Colony Villa', '4BHK Duplex • 2,100 sq ft', '#d97706')],
    createdBy: 'partner1',
    updatedBy: 'owner',
    createdAt: '2026-12-04T12:00:00.000Z',
    updatedAt: '2026-12-07T16:40:00.000Z',
  },
  {
    id: 'pin-bhopal-2',
    city: 'bhopal',
    lat: 23.1782,
    lng: 77.4201,
    title: 'Residential Plot - Kolar Six-Lane',
    locality: 'Kolar Road',
    type: 'Plot / Land',
    status: 'available',
    priceArea: '₹52 Lakh • 1,200 sq ft',
    contact: 'Kolar Associates',
    notes: '200m off newly widened Kolar 6-lane road. T&CP approved, bank loan available.',
    images: [makeSampleSvgDataUri('Kolar Road Plot', '1,200 sq ft • T&CP Approved', '#059669')],
    createdBy: 'owner',
    updatedBy: 'owner',
    createdAt: '2026-12-06T08:30:00.000Z',
    updatedAt: '2026-12-06T08:30:00.000Z',
  },
]

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function getUsers() {
  const stored = safeParse(localStorage.getItem(USERS_KEY), null)
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS))
    return DEFAULT_USERS
  }
  return stored
}

export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function authenticateUser(userId, password) {
  const normalizedId = (userId || '').trim().toLowerCase()
  const users = getUsers()
  const found = users.find((u) => u.id.toLowerCase() === normalizedId)
  if (!found) {
    return { ok: false, error: 'User ID not recognized. Only authorized partners can access.' }
  }
  if (!found.active) {
    return { ok: false, error: 'This partner account has been paused by the owner.' }
  }
  if (found.password !== password) {
    return { ok: false, error: 'Incorrect password. Please try again.' }
  }
  const sessionUser = {
    id: found.id,
    name: found.name,
    role: found.role,
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser))
  return { ok: true, user: sessionUser }
}

export function getSessionUser() {
  return safeParse(localStorage.getItem(SESSION_KEY), null)
}

export function clearSessionUser() {
  localStorage.removeItem(SESSION_KEY)
}

export function getPins() {
  const stored = safeParse(localStorage.getItem(PINS_KEY), null)
  if (!stored || !Array.isArray(stored)) {
    localStorage.setItem(PINS_KEY, JSON.stringify(DEFAULT_PINS))
    return DEFAULT_PINS
  }
  return stored
}

export function saveAllPins(pins) {
  localStorage.setItem(PINS_KEY, JSON.stringify(pins))
}

export function getTheme() {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  return 'light'
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme)
}

/**
 * Compresses an uploaded property image client-side so multiple photos fit
 * comfortably inside browser localStorage without quota issues.
 */
export function compressImageFile(file, maxDimension = 960, quality = 0.74) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.onload = (event) => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode image.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = event.target.result
    }
    reader.readAsDataURL(file)
  })
}
