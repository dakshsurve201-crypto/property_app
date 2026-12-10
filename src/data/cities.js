export const CITIES = {
  indore: {
    id: 'indore',
    name: 'Indore',
    state: 'Madhya Pradesh',
    center: [22.7196, 75.8577],
    defaultZoom: 12,
    minZoom: 11,
    maxZoom: 19,
    // Metro area covering Super Corridor, Bypass, Rau, Vijay Nagar, Dewas Naka, Mhow Rd
    bounds: {
      south: 22.56,
      west: 75.69,
      north: 22.87,
      east: 76.04,
    },
    servicePolygon: [
      [22.86, 75.72],
      [22.86, 76.01],
      [22.58, 76.01],
      [22.58, 75.72],
    ],
    localities: [
      { name: 'Vijay Nagar', lat: 22.7533, lng: 75.8937 },
      { name: 'Super Corridor', lat: 22.7782, lng: 75.8154 },
      { name: 'New Palasia', lat: 22.7244, lng: 75.8839 },
      { name: 'AB Bypass Road', lat: 22.7484, lng: 75.9324 },
      { name: 'Rau Circle', lat: 22.6397, lng: 75.8104 },
      { name: 'Rajwada', lat: 22.7185, lng: 75.8548 },
      { name: 'Bhawarkua', lat: 22.6926, lng: 75.8676 },
      { name: 'Nipania', lat: 22.7681, lng: 75.9154 },
    ],
    landmarks: [
      { id: 'indore-jn', name: 'Indore Junction Railway Station', lat: 22.7169, lng: 75.8685 },
      { id: 'indore-air', name: 'Devi Ahilya Bai Holkar Airport', lat: 22.7218, lng: 75.8011 },
      { id: 'vijay-sq', name: 'Vijay Nagar Square', lat: 22.7525, lng: 75.8952 },
      { id: 'radisson-sq', name: 'Radisson Square (MR-10)', lat: 22.7495, lng: 75.9032 },
    ],
  },
  bhopal: {
    id: 'bhopal',
    name: 'Bhopal',
    state: 'Madhya Pradesh',
    center: [23.2599, 77.4126],
    defaultZoom: 12,
    minZoom: 11,
    maxZoom: 19,
    // Metro area covering Kolar, Arera Colony, MP Nagar, Airport Rd, Ayodhya Bypass, Hoshangabad Rd
    bounds: {
      south: 23.11,
      west: 77.24,
      north: 23.39,
      east: 77.56,
    },
    servicePolygon: [
      [23.38, 77.26],
      [23.38, 77.54],
      [23.12, 77.54],
      [23.12, 77.26],
    ],
    localities: [
      { name: 'Arera Colony', lat: 23.2156, lng: 77.4344 },
      { name: 'MP Nagar', lat: 23.2332, lng: 77.4343 },
      { name: 'Kolar Road', lat: 23.1753, lng: 77.4176 },
      { name: 'Hoshangabad Road', lat: 23.1862, lng: 77.4569 },
      { name: 'Ayodhya Bypass', lat: 23.2756, lng: 77.4651 },
      { name: 'Bairagarh (Sant Hirdaram)', lat: 23.2738, lng: 77.3397 },
      { name: 'New Market', lat: 23.2367, lng: 77.4004 },
      { name: 'BHEL / Govindpura', lat: 23.2414, lng: 77.4631 },
    ],
    landmarks: [
      { id: 'bhopal-jn', name: 'Bhopal Junction Railway Station', lat: 23.2683, lng: 77.4134 },
      { id: 'rani-kamalapati', name: 'Rani Kamalapati Station', lat: 23.2292, lng: 77.4393 },
      { id: 'bhopal-air', name: 'Raja Bhoj Airport', lat: 23.2875, lng: 77.3374 },
      { id: 'db-mall', name: 'DB City Mall (MP Nagar)', lat: 23.2333, lng: 77.4302 },
    ],
  },
}

export function detectCityForCoords(lat, lng) {
  for (const city of Object.values(CITIES)) {
    const { south, west, north, east } = city.bounds
    if (lat >= south && lat <= north && lng >= west && lng <= east) {
      return city.id
    }
  }
  return null
}

export function isWithinAllowedCities(lat, lng) {
  return detectCityForCoords(lat, lng) !== null
}
