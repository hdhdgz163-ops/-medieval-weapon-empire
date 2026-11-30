import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBrickSootMultiplier,
  generateBrickArchPlacements,
  generateBrickWallPlacements,
} from './brickBuilder';

test('brickBuilder: running-bond wall generates valid staggered 3D bricks and honors cutouts', () => {
  const placements = generateBrickWallPlacements(
    [
      {
        cx: 0,
        cy: 0,
        cz: -9.58,
        rotY: 0,
        length: 2.5,
        height: 2.0,
        depthOffset: 0.186,
        bond: 'running',
        cutouts: [{ uMin: -0.4, uMax: 0.4, vMin: 0.7, vMax: 1.3 }],
      },
    ],
    { seed: 101, minProtrusion: 0.03, maxProtrusion: 0.05 },
  );

  assert.ok(placements.length > 60, `Expected >60 bricks, got ${placements.length}`);

  for (const b of placements) {
    assert.ok(Number.isFinite(b.px) && Number.isFinite(b.py) && Number.isFinite(b.pz));
    assert.ok(Number.isFinite(b.qx) && Number.isFinite(b.qy) && Number.isFinite(b.qz) && Number.isFinite(b.qw));
    assert.ok(b.sx > 0.04 && b.sy > 0.04 && b.sz >= 0.03 && b.sz <= 0.0501);
    assert.ok(b.r > 0 && b.r <= 1 && b.g > 0 && b.g <= 1 && b.b > 0 && b.b <= 1);

    // Ensure no brick center falls inside the cutout window
    const inCutout = b.px > -0.38 && b.px < 0.38 && b.py > 0.72 && b.py < 1.28;
    assert.equal(inCutout, false, `Brick at (${b.px.toFixed(2)}, ${b.py.toFixed(2)}) overlapped cutout`);
  }
});

test('brickBuilder: soldier-course bond produces single upright row spanning segment height', () => {
  const placements = generateBrickWallPlacements(
    [
      {
        cx: 0,
        cy: 1.46,
        cz: -9.58,
        rotY: 0,
        length: 2.4,
        height: 0.26,
        depthOffset: 0.186,
        bond: 'soldier',
      },
    ],
    { seed: 202 },
  );

  assert.ok(placements.length >= 20 && placements.length <= 32, `Unexpected soldier count: ${placements.length}`);
  for (const b of placements) {
    assert.ok(b.sy > b.sx, 'Soldier bricks must be taller than they are wide');
    assert.ok(Math.abs(b.py - 1.59) < 0.02, 'Soldier bricks must sit vertically centered in band');
  }
});

test('brickBuilder: radial brick arch arranges voussoirs along elliptical curve with crown soot gradient', () => {
  const placements = generateBrickArchPlacements(
    [
      {
        cx: 0,
        cy: 1.0,
        cz: -7.76,
        radiusX: 0.75,
        radiusY: 0.42,
        archThickness: 0.16,
        depth: 0.35,
        brickCount: 13,
        sootIntensity: 0.42,
      },
    ],
    { seed: 303, palette: [0xffffff] },
  );

  assert.equal(placements.length, 13);
  const springer = placements[0];
  const crown = placements[6];

  assert.ok(crown.py > springer.py + 0.25, 'Crown voussoir must sit higher than springer');
  assert.ok(crown.r < springer.r - 0.18, 'Crown voussoir above firebox must show stronger soot darkening');
});

test('brickBuilder: soot darkening gradients are monotonic and safely bounded', () => {
  // Chimney top soot gets darker toward the top
  const lowerChimney = computeBrickSootMultiplier(0, 0.2, 1.2, { mode: 'top', radius: 0.9, intensity: 0.38 });
  const upperChimney = computeBrickSootMultiplier(0, 1.15, 1.2, { mode: 'top', radius: 0.9, intensity: 0.38 });
  assert.ok(upperChimney < lowerChimney, 'Upper chimney flue must be darker than lower flue');
  assert.ok(upperChimney >= 0.35 && lowerChimney <= 1.0);

  // Radial firebox soot peaks at center and fades to 1.0 outside radius
  const nearFire = computeBrickSootMultiplier(0, 1.2, 3.0, {
    mode: 'radial',
    uCenter: 0,
    vCenter: 1.2,
    radius: 1.2,
    intensity: 0.4,
  });
  const farWall = computeBrickSootMultiplier(2.2, 1.2, 3.0, {
    mode: 'radial',
    uCenter: 0,
    vCenter: 1.2,
    radius: 1.2,
    intensity: 0.4,
  });
  assert.ok(nearFire < 0.65);
  assert.equal(farWall, 1.0);
});

test('brickBuilder: running-bond exhibits natural hand-molded brick size variety and edgeDarkening', () => {
  const placements = generateBrickWallPlacements(
    [
      {
        cx: 0,
        cy: 0,
        cz: 0,
        rotY: 0,
        length: 3.0,
        height: 1.6,
        depthOffset: 0.1,
        bond: 'running',
      },
    ],
    { seed: 707, palette: [0xffffff], edgeDarkening: 0.28 },
  );

  const widths = placements.map((p) => p.sx);
  const minW = Math.min(...widths);
  const maxW = Math.max(...widths);
  assert.ok(maxW - minW > 0.12, `Expected varied brick lengths, got range ${minW.toFixed(3)}..${maxW.toFixed(3)}`);

  const edgeBricks = placements.filter((p) => Math.abs(p.px) > 1.32 || p.py < 0.14);
  const centerBricks = placements.filter((p) => Math.abs(p.px) < 0.6 && p.py > 0.45 && p.py < 1.15);
  assert.ok(edgeBricks.length > 0 && centerBricks.length > 0);
  const avgEdgeR = edgeBricks.reduce((s, b) => s + b.r, 0) / edgeBricks.length;
  const avgCenterR = centerBricks.reduce((s, b) => s + b.r, 0) / centerBricks.length;
  assert.ok(avgEdgeR < avgCenterR - 0.08, `Expected edge bricks (${avgEdgeR.toFixed(3)}) darker than interior (${avgCenterR.toFixed(3)})`);
});

