import {
  ArcType,
  Cartesian2,
  Cartesian3,
  CatmullRomSpline,
  ConstantProperty,
  JulianDate,
  NearFarScalar,
} from 'cesium'
import type { Viewer as CesiumViewer, CzmlDataSource as CesiumCzmlDataSource } from 'cesium'
import {
  createSatelliteBillboardCanvas,
  preloadSatelliteSprite,
  SATELLITE_BILLBOARD_DISPLAY_SIZE,
  SATELLITE_SPRITE_URL,
} from '../../utils/satelliteBillboard'
import type { OrbitSettings, SatelliteInfo } from '../../types/globe'

const billboardCanvasCache = new Map<string, HTMLCanvasElement>()
const ORBIT_SMOOTH_SEGMENTS = 720

function smoothClosedOrbitPositions(rawPositions: Cartesian3[]): Cartesian3[] {
  if (rawPositions.length < 4) return rawPositions

  const first = rawPositions[0]
  const last = rawPositions[rawPositions.length - 1]
  const isClosed = Cartesian3.distance(first, last) < 10_000
  const basePoints = isClosed ? rawPositions.slice(0, -1) : rawPositions
  const count = basePoints.length

  if (count < 4 || count >= ORBIT_SMOOTH_SEGMENTS) {
    return rawPositions
  }

  const closedPoints = [...basePoints, basePoints[0]]
  const times = closedPoints.map((_, idx) => idx)

  const tangent = Cartesian3.multiplyByScalar(
    Cartesian3.subtract(basePoints[1], basePoints[count - 1], new Cartesian3()),
    0.5,
    new Cartesian3(),
  )

  const spline = new CatmullRomSpline({
    times,
    points: closedPoints,
    firstTangent: tangent,
    lastTangent: Cartesian3.clone(tangent),
  })

  const smoothed: Cartesian3[] = []
  for (let i = 0; i <= ORBIT_SMOOTH_SEGMENTS; i++) {
    const t = (count * i) / ORBIT_SMOOTH_SEGMENTS
    smoothed.push(spline.evaluate(t, new Cartesian3()) as Cartesian3)
  }

  return smoothed
}

export function getDataSource(viewer: CesiumViewer, ref: CesiumCzmlDataSource | null): CesiumCzmlDataSource | null {
  if (ref) return ref
  for (let i = viewer.dataSources.length - 1; i >= 0; i--) {
    const source = viewer.dataSources.get(i)
    if (source instanceof Object && 'entities' in source) {
      return source as CesiumCzmlDataSource
    }
  }
  return null
}

export function applyOrbitRendering(dataSource: CesiumCzmlDataSource, pathWidth: number) {
  const entities = dataSource.entities.values
  const now = JulianDate.now()

  for (const entity of entities) {
    if (!entity.polyline) continue

    const rawPositions = entity.polyline.positions?.getValue(now) as Cartesian3[] | undefined
    if (Array.isArray(rawPositions) && rawPositions.length >= 4 && rawPositions.length < ORBIT_SMOOTH_SEGMENTS) {
      const smoothPositions = smoothClosedOrbitPositions(rawPositions)
      entity.polyline.positions = new ConstantProperty(smoothPositions)
    }

    entity.polyline.arcType = new ConstantProperty(ArcType.NONE)
    entity.polyline.width = new ConstantProperty(pathWidth)
  }
}

export async function applySatelliteBillboards(dataSource: CesiumCzmlDataSource) {
  const entities = dataSource.entities.values
  const preloadedSprite = await preloadSatelliteSprite()

  await Promise.all(
    entities.map(async (entity) => {
      if (!entity?.billboard || entity.id.endsWith('-orbit')) return

      if (preloadedSprite) {
        entity.billboard.image = new ConstantProperty(SATELLITE_SPRITE_URL)
      } else {
        const entityId = entity.id
        const entityName = entity.name || entityId
        let canvas = billboardCanvasCache.get(entityId)
        if (!canvas) {
          const satPlaceholder: SatelliteInfo = {
            id: entityId,
            name: entityName,
            altitude: 500_000,
            inclination: 51.6,
            raan: 0,
            phase: 0,
            period: 5500,
            color: [0, 229, 255, 255],
            image: '',
          }
          canvas = await createSatelliteBillboardCanvas(satPlaceholder)
          billboardCanvasCache.set(entityId, canvas)
        }
        entity.billboard.image = canvas as unknown as typeof entity.billboard.image
      }

      entity.billboard.width = new ConstantProperty(SATELLITE_BILLBOARD_DISPLAY_SIZE)
      entity.billboard.height = new ConstantProperty(SATELLITE_BILLBOARD_DISPLAY_SIZE)
      entity.billboard.scale = new ConstantProperty(1)
      entity.billboard.scaleByDistance = new ConstantProperty(
        new NearFarScalar(8e5, 1.15, 2.8e7, 0.62),
      )
      entity.billboard.disableDepthTestDistance = new ConstantProperty(0)

      if (entity.label) {
        entity.label.scale = new ConstantProperty(0.9)
        entity.label.pixelOffset = new ConstantProperty(new Cartesian2(0, 28))
        entity.label.scaleByDistance = new ConstantProperty(
          new NearFarScalar(8e5, 0.9, 2.8e7, 0.55),
        )
        entity.label.disableDepthTestDistance = new ConstantProperty(0)
      }
    }),
  )
}

export function applyEntitySettings(
  dataSource: CesiumCzmlDataSource,
  settings: OrbitSettings,
  visibility: Record<string, boolean>,
) {
  const entities = dataSource.entities.values
  for (const entity of entities) {
    if (entity.polyline) {
      const parentId = entity.id.replace(/-orbit$/, '')
      const visible = Boolean(visibility[parentId] ?? visibility[entity.id])
      entity.polyline.width = new ConstantProperty(settings.pathWidth)
      entity.show = visible && settings.showOrbits
    }

    if (entity.billboard || (entity.position && !entity.id.endsWith('-orbit'))) {
      const visible = Boolean(visibility[entity.id])
      entity.show = visible
      if (entity.billboard) {
        entity.billboard.disableDepthTestDistance = 0 as unknown as typeof entity.billboard.disableDepthTestDistance
      }
      if (entity.label) {
        entity.label.show = settings.showLabels as unknown as typeof entity.label.show
        entity.label.disableDepthTestDistance = 0 as unknown as typeof entity.label.disableDepthTestDistance
      }
    }
  }
}
