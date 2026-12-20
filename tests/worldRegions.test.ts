import { describe, expect, it } from 'vitest'
import world from 'world-atlas/countries-110m.json'
import {
  COUNTRY_REGION,
  REGION_COORDS,
  UNCLAIMED_COUNTRIES,
  regionForCountry,
} from '../src/data/worldRegions'
import { REGIONS, REGION_BY_ID } from '../src/data/regions'

const countryNames = (
  world as unknown as {
    objects: { countries: { geometries: Array<{ properties: { name: string } }> } }
  }
).objects.countries.geometries.map((geometry) => geometry.properties.name)

describe('world map region mapping', () => {
  it('assigns every country to a known region or marks it unclaimed', () => {
    const missing = countryNames.filter(
      (name) => !COUNTRY_REGION[name] && !UNCLAIMED_COUNTRIES.has(name),
    )

    expect(missing).toEqual([])
    for (const [name, regionId] of Object.entries(COUNTRY_REGION)) {
      expect(REGION_BY_ID[regionId], `${name} -> ${regionId}`).toBeDefined()
    }
  })

  it('gives every region at least one country', () => {
    const counts = new Map<string, number>()
    for (const regionId of Object.values(COUNTRY_REGION)) {
      counts.set(regionId, (counts.get(regionId) ?? 0) + 1)
    }

    expect(
      REGIONS.filter((region) => (counts.get(region.id) ?? 0) === 0).map((region) => region.id),
    ).toEqual([])
  })

  it('places every region on the map with valid coordinates', () => {
    for (const region of REGIONS) {
      const coords = REGION_COORDS[region.id]
      expect(coords, region.id).toBeDefined()
      if (!coords) continue
      expect(coords[0]).toBeGreaterThanOrEqual(-90)
      expect(coords[0]).toBeLessThanOrEqual(90)
      expect(coords[1]).toBeGreaterThanOrEqual(-180)
      expect(coords[1]).toBeLessThanOrEqual(180)
    }
  })

  it('resolves country names through the helper', () => {
    expect(regionForCountry('Canada')).toBe('northreach')
    expect(regionForCountry('Antarctica')).toBeNull()
  })
})
