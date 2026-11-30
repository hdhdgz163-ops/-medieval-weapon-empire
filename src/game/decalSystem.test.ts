import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeSurfaceDecalEuler,
  generateCornerDustPlacements,
  generateWallSootPlacements,
} from './decalSystem';

test('computeSurfaceDecalEuler aligns decal +Y normal cleanly to floor and all 4 wall directions', () => {
  const cases: Array<{ facing: 'floor' | 'north' | 'south' | 'east' | 'west'; expected: [number, number, number] }> = [
    { facing: 'floor', expected: [0, 1, 0] },
    { facing: 'north', expected: [0, 0, 1] },
    { facing: 'south', expected: [0, 0, -1] },
    { facing: 'west', expected: [1, 0, 0] },
    { facing: 'east', expected: [-1, 0, 0] },
  ];

  for (const c of cases) {
    const { rx, ry, rz, order } = computeSurfaceDecalEuler(c.facing, 0);
    const euler = new THREE.Euler(rx, ry, rz, order);
    const n = new THREE.Vector3(0, 1, 0).applyEuler(euler);
    assert.ok(Math.abs(n.x - c.expected[0]) < 1e-5, `facing=${c.facing} nx=${n.x}`);
    assert.ok(Math.abs(n.y - c.expected[1]) < 1e-5, `facing=${c.facing} ny=${n.y}`);
    assert.ok(Math.abs(n.z - c.expected[2]) < 1e-5, `facing=${c.facing} nz=${n.z}`);

    if (c.facing !== 'floor') {
      // Plume top (-Z in base XZ quad) must point straight up (+Y) on every vertical wall
      const up = new THREE.Vector3(0, 0, -1).applyEuler(euler);
      assert.ok(Math.abs(up.y - 1) < 1e-5, `facing=${c.facing} up.y=${up.y}`);
      // Non-zero roll must preserve wall normal
      const rolled = computeSurfaceDecalEuler(c.facing, 0.25);
      const nRolled = new THREE.Vector3(0, 1, 0).applyEuler(
        new THREE.Euler(rolled.rx, rolled.ry, rolled.rz, rolled.order),
      );
      assert.ok(nRolled.distanceTo(n) < 1e-5, `facing=${c.facing} roll altered normal`);
    }
  }
});

test('generateCornerDustPlacements produces deterministic, varied non-repetitive corner decals', () => {
  const corners = [
    { x: -8.9, z: -8.85, inwardYaw: Math.PI * 0.25, scale: 1.5 },
    { x: 7.05, z: -8.85, inwardYaw: -Math.PI * 0.25, scale: 1.4 },
    { x: -8.9, z: 6.75, inwardYaw: Math.PI * 0.75, scale: 1.5 },
  ];

  const a = generateCornerDustPlacements(corners, { seed: 901, floorY: 0.036 });
  const b = generateCornerDustPlacements(corners, { seed: 901, floorY: 0.036 });
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  for (const d of a) {
    assert.equal(d.kind, 'corner_dust');
    assert.ok(Number.isFinite(d.x) && Number.isFinite(d.z) && Number.isFinite(d.rotY));
    assert.ok(d.scaleX > 1.0 && d.scaleZ > 1.0);
  }
  assert.notEqual(a[0].scaleX, a[1].scaleX);
});

test('generateWallSootPlacements preserves host wall facing and adds subtle organic variation', () => {
  const spots = [
    { x: -9.15, y: 2.35, z: -3.2, facing: 'west' as const },
    { x: -1.4, y: 2.4, z: -9.1, facing: 'north' as const },
  ];
  const placements = generateWallSootPlacements(spots, 777);
  assert.equal(placements.length, 2);
  assert.equal(placements[0].kind, 'wall_soot');
  assert.equal(placements[0].facing, 'west');
  assert.equal(placements[1].facing, 'north');
  assert.ok(Math.abs(placements[0].roll ?? 0) < 0.1);
});
