// Pre-flight checks for an autonomous aircraft. Limits are local settings for this page.
export const LIMITS = { minSatellites: 8, minBattery: 30, maxWind: 25, maxLinkAge: 3 }

export function checkPreflight(r, limits = LIMITS) {
  const checks = []
  const add = (name, ok, detail) => checks.push({ name, ok, detail })
  add('GPS fix', r.fix === '3D', r.fix === '3D' ? '3D fix' : `Fix is ${r.fix}`)
  add('Satellites', Number(r.satellites) >= limits.minSatellites,
    `${r.satellites} satellites, needs at least ${limits.minSatellites}`)
  add('Battery', Number(r.battery) >= limits.minBattery,
    `${r.battery}% charge, needs at least ${limits.minBattery}%`)
  add('Wind', Number(r.wind) <= limits.maxWind,
    `${r.wind} km/h, limit ${limits.maxWind} km/h`)
  add('Control link', Number(r.linkAge) <= limits.maxLinkAge,
    Number(r.linkAge) <= limits.maxLinkAge ? `Last message ${r.linkAge} s ago` : `No message for ${r.linkAge} s`)
  add('Flight plan', Boolean(r.planLoaded), r.planLoaded ? 'Loaded' : 'No flight plan loaded')
  const failed = checks.filter(c => !c.ok)
  return { checks, failed, ready: failed.length === 0 }
}
