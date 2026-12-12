import * as THREE from 'three';
import {
  EXTRA_RACK_HALL1_POS,
  EXTRA_RACK_HALL2_POS,
  type ExtraDisplayShelfSlot,
} from './armyDriveThru';
import {
  type ArmyDriveThruSystemRig,
  createArmyDriveThruSystemRig,
  createMixedWeaponSlot,
  type MixedWeaponSlotHolder,
  setMixedWeaponSlotValue,
} from './armyDriveThruSystem';
import type { CashPileRig } from './tycoonFactoryModels';
import type { ShopMaterials } from './weaponModels';

export type ArmyDriveThruRig = ArmyDriveThruSystemRig;

export function createArmyDriveThruRig(
  mats: ShopMaterials,
  createCashPileAt: (x: number, z: number) => CashPileRig,
): ArmyDriveThruRig {
  return createArmyDriveThruSystemRig(mats, createCashPileAt);
}

// ============================================================================
// EXTRA DISPLAY SHELF RIG (HALL 1 & HALL 2 MIXED-WEAPON SHOWCASE RACK: 4 -> 6)
// ============================================================================
export interface ExtraDisplayShelfRig {
  hall: 1 | 2;
  root: THREE.Group;
  syncFromSlot: (built: boolean, slot: ExtraDisplayShelfSlot, elapsed: number) => void;
}

export function createExtraDisplayShelfRig(
  hall: 1 | 2,
  mats: ShopMaterials,
): ExtraDisplayShelfRig {
  const pos = hall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS;
  const root = new THREE.Group();
  root.name = `extra_display_shelf_hall_${hall}`;
  root.position.set(pos.x, 0, pos.z);
  root.visible = false;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a238,
    roughness: 0.34,
    metalness: 0.66,
  });
  const velvetMat = new THREE.MeshStandardMaterial({
    color: hall === 1 ? 0x1e4e68 : 0x5c2368,
    roughness: 0.85,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.5,
    metalness: 0.62,
  });

  // Plinth base
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 0.22, 1.38),
    mats.darkWood,
  );
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.06, 1.44), goldMat);
  plinthTrim.position.y = 0.24;
  root.add(plinthTrim);

  // Main display table (4 slots)
  const tableBody = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.58, 1.24), mats.wood);
  tableBody.position.y = 0.54;
  tableBody.castShadow = true;
  tableBody.receiveShadow = true;
  root.add(tableBody);

  const velvetTop = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.04, 1.14), velvetMat);
  velvetTop.position.y = 0.855;
  root.add(velvetTop);

  // Level 2 expansion wing (+2 upper showcase pedestals -> total 6 slots)
  const tier2Wing = new THREE.Group();
  tier2Wing.visible = false;

  const riser = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.26, 0.48), mats.darkWood);
  riser.position.set(0, 0.99, -0.26);
  riser.castShadow = true;
  tier2Wing.add(riser);

  const riserTrim = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.045, 0.54), goldMat);
  riserTrim.position.set(0, 1.13, -0.26);
  tier2Wing.add(riserTrim);

  const riserVelvet = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.03, 0.42), velvetMat);
  riserVelvet.position.set(0, 1.158, -0.26);
  tier2Wing.add(riserVelvet);

  for (const px of [-0.82, 0.82]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.48, 8), ironMat);
    post.position.set(px, 1.08, -0.45);
    tier2Wing.add(post);
  }
  root.add(tier2Wing);

  // 6 weapon display slot coordinates (first 4 on main table, slots 4 & 5 on tier 2 riser)
  const slotPositions: Array<[number, number, number]> = [
    [-0.86, 0.92, 0.16],
    [-0.29, 0.92, 0.16],
    [0.29, 0.92, 0.16],
    [0.86, 0.92, 0.16],
    [-0.44, 1.21, -0.26],
    [0.44, 1.21, -0.26],
  ];

  const slots: MixedWeaponSlotHolder[] = slotPositions.map(([sx, sy, sz], idx) => {
    const holder = createMixedWeaponSlot(mats, 0.72);
    holder.anchor.position.set(sx, sy, sz);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.035, 12), goldMat);
    pad.position.set(sx, sy - 0.03, sz);
    if (idx < 4) {
      root.add(pad);
      root.add(holder.anchor);
    } else {
      tier2Wing.add(pad);
      tier2Wing.add(holder.anchor);
    }
    return holder;
  });

  const syncFromSlot = (built: boolean, slot: ExtraDisplayShelfSlot, _elapsed: number) => {
    root.visible = built;
    if (!built) return;
    tier2Wing.visible = slot.level >= 2;
    const maxCap = slot.level >= 2 ? 6 : 4;
    for (let i = 0; i < slots.length; i++) {
      const wid = i < maxCap && i < slot.stock.length ? slot.stock[i] : null;
      setMixedWeaponSlotValue(slots[i], wid);
    }
  };

  return {
    hall,
    root,
    syncFromSlot,
  };
}
