import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFloorTrafficWear,
  generateWoodFloorPlacements,
  generateWoodPlankPanelPlacements,
  WoodFloorTrafficZone,
} from './woodBuilder';

test('generateWoodPlankPanelPlacements creates staggered beveled planks with finite transforms', () => {
  const singleSeg = generateWoodPlankPanelPlacements(
    [
      {
        cx: 0,
        cy: 1.5,
        cz: -9.3,
        width: 6.0,
        height: 1.2,
        grainAxis: 'horizontal',
        plankWidth: 0.25,
        plankThickness: 0.028,
        staggerJoints: false,
      },
    ],
    { seed: 101 },
  );

  const staggered = generateWoodPlankPanelPlacements(
    [
      {
        cx: 0,
        cy: 1.5,
        cz: -9.3,
        width: 6.0,
        height: 1.2,
        grainAxis: 'horizontal',
        plankWidth: 0.25,
        plankThickness: 0.028,
        staggerJoints: true,
      },
    ],
    { seed: 101 },
  );

  assert.ok(singleSeg.length >= 4, 'Expected at least 4 horizontal plank courses');
  assert.ok(
    staggered.length > singleSeg.length,
    'Staggered butt-joint panels must split long boards into multiple segments',
  );

  for (const p of staggered) {
    assert.ok(Number.isFinite(p.px) && Number.isFinite(p.py) && Number.isFinite(p.pz));
    assert.ok(Number.isFinite(p.qx) && Number.isFinite(p.qy) && Number.isFinite(p.qz) && Number.isFinite(p.qw));
    assert.ok(p.sx > 0 && p.sy > 0 && p.sz > 0, 'Plank dimensions must be positive');
    assert.ok(p.variant >= 0 && p.variant < 8, 'Variant index must target one of the 8 clean wood UV patches');
    assert.ok(p.r >= 0.14 && p.r <= 1 && p.g >= 0.12 && p.g <= 1 && p.b >= 0.1 && p.b <= 1);
  }
});

test('generateWoodPlankPanelPlacements applies wearDarkening and skips degenerate panels', () => {
  const degenerate = generateWoodPlankPanelPlacements([
    { cx: 0, cy: 0, cz: 0, width: 0.01, height: 1.0, grainAxis: 'vertical' },
    { cx: 0, cy: 0, cz: 0, width: 1.0, height: 0.01, grainAxis: 'horizontal' },
  ]);
  assert.equal(degenerate.length, 0);

  const fresh = generateWoodPlankPanelPlacements(
    [{ cx: 0, cy: 1, cz: 0, width: 2.0, height: 1.5, grainAxis: 'vertical', wearDarkening: 0 }],
    { seed: 777 },
  );
  const worn = generateWoodPlankPanelPlacements(
    [{ cx: 0, cy: 1, cz: 0, width: 2.0, height: 1.5, grainAxis: 'vertical', wearDarkening: 0.25 }],
    { seed: 777 },
  );

  assert.equal(fresh.length, worn.length);
  const avgLum = (arr: typeof fresh) =>
    arr.reduce((sum, p) => sum + (p.r + p.g + p.b) / 3, 0) / arr.length;
  assert.ok(avgLum(worn) < avgLum(fresh) - 0.1, 'Worn boards should be measurably darker than fresh boards');
});

test('computeFloorTrafficWear peaks inside zones, returns 0 outside, and clamps safely', () => {
  const zones: WoodFloorTrafficZone[] = [
    { x: 0, z: 5, rx: 2, rz: 2, patinaShift: -0.15 },
    { x: -6, z: -6, rx: 1.5, rz: 1.5, patinaShift: 0.12 },
  ];

  assert.equal(computeFloorTrafficWear(10, 10, zones), 0);
  assert.equal(computeFloorTrafficWear(0, 5, []), 0);

  const centerWear = computeFloorTrafficWear(0, 5, zones);
  const edgeWear = computeFloorTrafficWear(1.2, 5, zones);
  assert.ok(centerWear < edgeWear && edgeWear < 0, 'Wear should fall off smoothly toward zone edge');

  const scuffCenter = computeFloorTrafficWear(-6, -6, zones);
  assert.ok(scuffCenter > 0.1, 'Positive patinaShift should lighten sawdust/scuff zones');

  // Extreme overlapping shifts clamp inside [-0.22, +0.22]
  const clamped = computeFloorTrafficWear(0, 0, [
    { x: 0, z: 0, rx: 2, rz: 2, patinaShift: -0.5 },
    { x: 0, z: 0, rx: 2, rz: 2, patinaShift: -0.5 },
  ]);
  assert.equal(clamped, -0.22);
});

test('generateWoodFloorPlacements respects excludeRects and trafficZones patina shifts', () => {
  const excludeRect = { minX: -1.0, maxX: 1.0, minZ: 1.0, maxZ: 5.0 };
  const baseFloor = generateWoodFloorPlacements(
    { minX: -4, maxX: 4, minZ: -2, maxZ: 6 },
    {
      seed: 2026,
      plankWidth: 0.28,
      plankLength: 2.0,
      gap: 0.015,
      along: 'z',
      excludeRects: [excludeRect],
    },
  );

  assert.ok(baseFloor.length > 40, 'Expected dense floorboards across 8x8m hall');
  for (const p of baseFloor) {
    const insideExcluded =
      p.px > excludeRect.minX &&
      p.px < excludeRect.maxX &&
      p.pz > excludeRect.minZ &&
      p.pz < excludeRect.maxZ;
    assert.equal(insideExcluded, false, 'Floor planks must not be placed inside excluded rug rects');
    assert.ok(p.variant >= 0 && p.variant < 8);
  }

  const wornFloor = generateWoodFloorPlacements(
    { minX: -4, maxX: 4, minZ: -2, maxZ: 6 },
    {
      seed: 2026,
      plankWidth: 0.28,
      plankLength: 2.0,
      gap: 0.015,
      along: 'z',
      excludeRects: [excludeRect],
      trafficZones: [{ x: -2.5, z: 2.0, rx: 1.8, rz: 3.0, patinaShift: -0.18 }],
    },
  );

  assert.equal(baseFloor.length, wornFloor.length);
  const inZoneAvg = (arr: typeof baseFloor) => {
    const sub = arr.filter((p) => Math.abs(p.px + 2.5) < 1.2 && Math.abs(p.pz - 2.0) < 2.0);
    return sub.reduce((acc, p) => acc + (p.r + p.g + p.b) / 3, 0) / Math.max(1, sub.length);
  };
  assert.ok(
    inZoneAvg(wornFloor) < inZoneAvg(baseFloor) - 0.05,
    'Traffic zone floorboards should show measurable patina darkening',
  );
});
