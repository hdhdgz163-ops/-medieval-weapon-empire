import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStoneTrafficWear,
  createBeveledBoxGeometry,
  generateStoneFloorPaverPlacements,
  generateStoneWallPlacements,
  STONE_VARIANT_COUNT,
} from './masonryBuilder';

test('generateStoneWallPlacements creates varied 3D stone courses across all 6 variants', () => {
  const stones = generateStoneWallPlacements(
    [
      {
        cx: 0,
        cy: 0,
        cz: -9.58,
        rotY: 0,
        length: 10,
        height: 3.4,
        depthOffset: 0.176,
      },
    ],
    {
      seed: 2201,
      minProtrusion: 0.038,
      maxProtrusion: 0.076,
      mortarGap: 0.018,
      cornerDarkening: 0.24,
    },
  );

  assert.ok(stones.length > 80, `Expected > 80 stones on a 10m x 3.4m wall, got ${stones.length}`);

  const variants = new Set<number>();
  const widths = new Set<number>();
  const heights = new Set<number>();
  for (const s of stones) {
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z));
    assert.ok(Number.isFinite(s.sx) && s.sx >= 0.08);
    assert.ok(Number.isFinite(s.sy) && s.sy >= 0.08);
    assert.ok(s.sz >= 0.037 && s.sz <= 0.077, `Protrusion ${s.sz} out of bounds`);
    variants.add(s.variant);
    widths.add(Math.round(s.sx * 10));
    heights.add(Math.round(s.sy * 20));
  }

  assert.equal(STONE_VARIANT_COUNT, 6);
  assert.equal(variants.size, 6, 'Expected all 6 stone polygon/UV variants to appear on a large wall');
  assert.ok(widths.size >= 4, 'Expected natural stone width variety');
  assert.ok(heights.size >= 3, 'Expected natural stone course height variety');
});

test('generateStoneWallPlacements respects architectural cutouts and applies corner/base darkening', () => {
  const cutout = { uMin: -1.5, uMax: 1.5, vMin: 1.2, vMax: 2.8 };
  const stones = generateStoneWallPlacements(
    [
      {
        cx: 0,
        cy: 0,
        cz: 0,
        rotY: 0,
        length: 8,
        height: 3.4,
        depthOffset: 0.18,
        cutouts: [cutout],
      },
    ],
    {
      seed: 42,
      palette: [0xffffff],
      cornerDarkening: 0.28,
    },
  );

  // No stone center should sit deep inside the cutout region
  for (const s of stones) {
    const insideX = s.x > cutout.uMin + 0.05 && s.x < cutout.uMax - 0.05;
    const insideY = s.y > cutout.vMin + 0.05 && s.y < cutout.vMax - 0.05;
    assert.ok(!(insideX && insideY), `Stone (${s.x}, ${s.y}) overlapped cutout`);
  }

  const cornerOrBase = stones.filter((s) => Math.abs(s.x) > 3.3 || s.y < 0.35);
  const midWall = stones.filter((s) => Math.abs(s.x) < 2.4 && s.y > 0.7 && s.y < 1.15);
  assert.ok(cornerOrBase.length > 0 && midWall.length > 0);

  const avgLum = (list: typeof stones) =>
    list.reduce((acc, s) => acc + ((s.tint >> 16) & 0xff), 0) / list.length;

  assert.ok(
    avgLum(cornerOrBase) < avgLum(midWall),
    'Corner/base stones should be slightly darker than mid-wall stones for grounded shadow weight',
  );
});

test('computeStoneTrafficWear peaks at walkway center, decays smoothly, and clamps cleanly', () => {
  const zones = [
    { x: 0, z: 5.5, radiusX: 2.0, radiusZ: 2.0, intensity: 0.2 },
    { x: 0, z: 5.5, radiusX: 2.0, radiusZ: 2.0, intensity: 0.25 },
  ];

  assert.equal(computeStoneTrafficWear(0, 5.5, []), 0);
  assert.equal(computeStoneTrafficWear(10, 10, zones), 0);

  const centerWear = computeStoneTrafficWear(0, 5.5, zones);
  const midWear = computeStoneTrafficWear(1.0, 5.5, zones);
  const edgeWear = computeStoneTrafficWear(1.9, 5.5, zones);

  assert.equal(centerWear, 0.32, 'Combined traffic wear should clamp at 0.32');
  assert.ok(midWear > edgeWear && edgeWear > 0, 'Traffic wear should fall off smoothly with distance');
});

test('generateStoneFloorPaverPlacements produces independent varied flagstones with traffic patina & exclusions', () => {
  const pavers = generateStoneFloorPaverPlacements(
    [{ minX: -6, maxX: 6, minZ: -4, maxZ: 4 }],
    {
      seed: 2219,
      palette: [0xffffff],
      y: 0.002,
      thickness: 0.028,
      stoneScale: 1.0,
      mortarGap: 0.032,
      excludeCircle: { x: 0, z: 0, r: 1.0 },
      trafficZones: [{ x: -4.5, z: 0, radiusX: 1.5, radiusZ: 1.5, intensity: 0.26 }],
    },
  );

  assert.ok(pavers.length > 100, `Expected > 100 floor pavers, got ${pavers.length}`);

  const variants = new Set<number>();
  let minThick = Infinity;
  let maxThick = -Infinity;
  for (const p of pavers) {
    assert.ok(Math.hypot(p.x, p.z) >= 1.0, 'Paver should respect excludeCircle');
    variants.add(p.variant);
    minThick = Math.min(minThick, p.sz);
    maxThick = Math.max(maxThick, p.sz);
  }

  assert.equal(variants.size, 6, 'Expected all 6 stone variants on floor field');
  assert.ok(maxThick - minThick > 0.005, 'Expected subtle natural height variation between flagstones');

  const worn = pavers.filter((p) => Math.hypot(p.x + 4.5, p.z) < 0.9);
  const unworn = pavers.filter((p) => p.x > 3.5);
  assert.ok(worn.length > 0 && unworn.length > 0);
  const avgRed = (list: typeof pavers) =>
    list.reduce((acc, s) => acc + ((s.tint >> 16) & 0xff), 0) / list.length;

  assert.ok(
    avgRed(worn) < avgRed(unworn),
    'High-traffic floor flagstones should show darker foot-wear patina than unworn corners',
  );
});

test('createBeveledBoxGeometry matches requested outer dimensions, builds uv2, and caches cleanly', () => {
  const geo = createBeveledBoxGeometry(1.4, 0.12, 3.16, 0.018);
  const geoCached = createBeveledBoxGeometry(1.4, 0.12, 3.16, 0.018);
  assert.equal(geo, geoCached);
  const bb = geo.boundingBox!;
  assert.ok(Math.abs(bb.max.x - bb.min.x - 1.4) < 0.005);
  assert.ok(Math.abs(bb.max.y - bb.min.y - 0.12) < 0.005);
  assert.ok(Math.abs(bb.max.z - bb.min.z - 3.16) < 0.005);
  assert.ok(geo.attributes.uv2 && geo.attributes.uv2.count === geo.attributes.uv.count);
});

