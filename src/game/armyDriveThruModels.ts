import * as THREE from 'three';
import {
  ARMY_CASH_PILE_POS,
  ARMY_COUNTER_POS,
  ARMY_MAX_QUEUE,
  ARMY_ROAD_X,
  ARMY_SUPPLY_RACK_POS,
  ARMY_WINDOW_CENTER,
  ArmyCartOrder,
  ArmyDriveThruState,
  EXTRA_RACK_HALL1_POS,
  EXTRA_RACK_HALL2_POS,
  ExtraDisplayShelfSlot,
  getArmySupplyRackCapacity,
} from './armyDriveThru';
import { CashPileRig } from './tycoonFactoryModels';
import { TYCOON_WEAPON_ORDER, TycoonWeaponId, WEAPON_CATALOG } from './weaponCatalog';
import { createWeaponMeshById, ShopMaterials } from './weaponModels';

interface MixedWeaponSlotHolder {
  anchor: THREE.Group;
  byWeapon: Record<TycoonWeaponId, THREE.Object3D>;
}

function createMixedWeaponSlot(
  mats: ShopMaterials,
  scale = 0.72,
  rotY = 0,
): MixedWeaponSlotHolder {
  const anchor = new THREE.Group();
  const byWeapon = {} as Record<TycoonWeaponId, THREE.Object3D>;
  for (const wid of TYCOON_WEAPON_ORDER) {
    const mesh = createWeaponMeshById(wid, mats, 1);
    mesh.scale.setScalar(wid === 'knightShield' ? scale * 0.88 : wid === 'arcaneStaff' ? scale * 0.8 : scale);
    mesh.rotation.y = rotY;
    mesh.visible = false;
    anchor.add(mesh);
    byWeapon[wid] = mesh;
  }
  return { anchor, byWeapon };
}

function setMixedWeaponSlotValue(
  slot: MixedWeaponSlotHolder,
  weaponId: TycoonWeaponId | null,
): void {
  for (const wid of TYCOON_WEAPON_ORDER) {
    slot.byWeapon[wid].visible = weaponId === wid;
  }
}

function drawStockBadgeCanvas(
  canvas: HTMLCanvasElement,
  stock: number,
  cap: number,
  title: string,
  accentHex: string,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 22);
  ctx.fillStyle = '#182033';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = stock >= cap ? '#2EB872' : accentHex;
  ctx.stroke();

  ctx.fillStyle = '#E8C87A';
  ctx.font = '800 22px Cairo, Tajawal, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w / 2, 34);

  ctx.fillStyle = stock > 0 ? '#FFFFFF' : '#94A3B8';
  ctx.font = '900 34px Cairo, Tajawal, sans-serif';
  ctx.fillText(`${stock} / ${cap}`, w / 2, 72);
}

function drawArmyOrderBubbleCanvas(
  canvas: HTMLCanvasElement,
  cart: ArmyCartOrder,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cfg = WEAPON_CATALOG[cart.weaponId];
  const remaining = Math.max(0, cart.requestedQty - cart.deliveredQty);

  // Speech bubble body
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 38, 26);
  ctx.fillStyle = '#1A2236';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#E0B354';
  ctx.stroke();

  // Speech pointer tail
  ctx.beginPath();
  ctx.moveTo(w / 2 - 18, h - 30);
  ctx.lineTo(w / 2, h - 8);
  ctx.lineTo(w / 2 + 18, h - 30);
  ctx.closePath();
  ctx.fillStyle = '#E0B354';
  ctx.fill();

  // Header badge: Royal Army Bulk Order +40%
  ctx.beginPath();
  ctx.roundRect(24, 22, w - 48, 38, 12);
  ctx.fillStyle = '#7F1D1D';
  ctx.fill();

  // Dedicated gold pill for +40% (avoids Canvas2D bidi flipping of '+40%')
  ctx.beginPath();
  ctx.roundRect(32, 27, 86, 28, 9);
  ctx.fillStyle = '#E0B354';
  ctx.fill();
  ctx.direction = 'ltr';
  ctx.fillStyle = '#1A2236';
  ctx.font = '900 19px Cairo, Tajawal, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+40%', 75, 42);

  ctx.direction = 'rtl';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 22px Cairo, Tajawal, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('طلب إمداد الجيش', 268, 42);

  // Requested weapon name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 28px Cairo, Tajawal, sans-serif';
  ctx.fillText(cfg.nameAr, w / 2, 88);

  // Progress counter & gold payout
  ctx.direction = 'ltr';
  ctx.fillStyle = remaining === 0 ? '#4ADE80' : '#93C5FD';
  ctx.font = '900 32px Cairo, Tajawal, sans-serif';
  ctx.fillText(`${cart.deliveredQty} / ${cart.requestedQty}`, w * 0.28, 132);

  ctx.direction = 'rtl';
  ctx.fillStyle = '#FBBF24';
  ctx.font = '900 26px Cairo, Tajawal, sans-serif';
  ctx.fillText(`${cart.totalPayout.toLocaleString('en-US')} ذهب`, w * 0.69, 132);
  ctx.direction = 'ltr';
}

interface PooledArmyCartVisual {
  root: THREE.Group;
  wheels: THREE.Group[];
  cargoSlots: MixedWeaponSlotHolder[];
  orderBubbleSprite: THREE.Sprite;
  orderBubbleCanvas: HTMLCanvasElement;
  orderBubbleTexture: THREE.CanvasTexture;
  lastBubbleKey: string;
}

function createArmoredArmyCartVisual(mats: ShopMaterials): PooledArmyCartVisual {
  const root = new THREE.Group();
  root.visible = false;

  const ironArmorMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.42,
    metalness: 0.68,
  });
  const royalCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8f2430,
    roughness: 0.68,
    metalness: 0.06,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.34,
    metalness: 0.65,
  });

  // Heavy oak undercarriage & cargo bed (aligned along Z axis: length 3.2m, width 1.9m)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 3.15), mats.darkWood);
  chassis.position.set(0, 0.66, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 2.95), mats.wood);
  bedFloor.position.set(0, 0.82, 0);
  bedFloor.receiveShadow = true;
  root.add(bedFloor);

  // Armored side rails (left & right) with iron bracing & royal army shield crests
  for (const sx of [-0.86, 0.86]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 3.05), mats.wood);
    sideWall.position.set(sx, 1.12, 0);
    sideWall.castShadow = true;
    root.add(sideWall);

    const ironTopStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 3.1), ironArmorMat);
    ironTopStrip.position.set(sx, 1.44, 0);
    root.add(ironTopStrip);

    const ironBotStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 3.1), ironArmorMat);
    ironBotStrip.position.set(sx, 0.86, 0);
    root.add(ironBotStrip);

    // Side royal crimson banner plaque + gold crest
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.1), royalCrimsonMat);
    plaque.position.set(sx + (sx > 0 ? 0.08 : -0.08), 1.14, 0);
    root.add(plaque);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldTrimMat);
    crest.scale.set(0.35, 1.0, 0.85);
    crest.position.set(sx + (sx > 0 ? 0.11 : -0.11), 1.14, 0);
    root.add(crest);
  }

  // Front armored driver bulkhead (+Z is forward driving south) & rear tailgate (-Z)
  const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.82, 0.16), ironArmorMat);
  frontBulkhead.position.set(0, 1.18, 1.52);
  frontBulkhead.castShadow = true;
  root.add(frontBulkhead);

  const rearGate = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.54, 0.14), mats.darkWood);
  rearGate.position.set(0, 1.08, -1.48);
  root.add(rearGate);

  // Armored arched military canopy frame over the front half
  for (const cz of [0.35, 1.35]) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.055, 8, 18, Math.PI),
      ironArmorMat,
    );
    arch.position.set(0, 1.44, cz);
    root.add(arch);
  }
  const canopyCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.87, 0.87, 1.12, 14, 1, true, 0, Math.PI),
    royalCrimsonMat,
  );
  canopyCover.rotation.z = Math.PI / 2;
  canopyCover.rotation.y = Math.PI / 2;
  canopyCover.position.set(0, 1.44, 0.85);
  canopyCover.castShadow = true;
  root.add(canopyCover);

  // Front draft shafts & glowing brass carriage lantern
  for (const dx of [-0.52, 0.52]) {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 1.15), mats.darkWood);
    shaft.position.set(dx, 0.72, 2.08);
    root.add(shaft);
  }
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.12), ironArmorMat);
  yokeBar.position.set(0, 0.72, 2.6);
  root.add(yokeBar);

  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.22),
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    }),
  );
  lantern.position.set(0.68, 1.65, 1.6);
  root.add(lantern);

  // 4 Heavy Spoked Iron-Rimmed Wheels (rotate around X as cart rolls along Z)
  const wheels: THREE.Group[] = [];
  const wheelCoords: Array<[number, number]> = [
    [-0.98, 0.96],
    [0.98, 0.96],
    [-0.98, -0.96],
    [0.98, -0.96],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.52, wz);

    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 8, 18), ironArmorMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 10), goldTrimMat);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), mats.darkWood);
      spoke.rotation.x = (s * Math.PI) / 4;
      wGroup.add(spoke);
    }

    root.add(wGroup);
    wheels.push(wGroup);
  }

  // 5 Cargo Weapon Slots neatly lined inside the open rear cargo bed
  const cargoCoords: Array<[number, number]> = [
    [-0.42, -0.95],
    [0.0, -0.95],
    [0.42, -0.95],
    [-0.24, -0.25],
    [0.24, -0.25],
  ];
  const cargoSlots: MixedWeaponSlotHolder[] = cargoCoords.map(([cx, cz]) => {
    const slot = createMixedWeaponSlot(mats, 0.78, Math.PI / 2);
    slot.anchor.position.set(cx, 1.25, cz);
    root.add(slot.anchor);
    return slot;
  });

  // Floating Arabic Bulk-Order Speech Bubble (visible on waiting front cart)
  const orderBubbleCanvas = document.createElement('canvas');
  orderBubbleCanvas.width = 440;
  orderBubbleCanvas.height = 196;
  const orderBubbleTexture = new THREE.CanvasTexture(orderBubbleCanvas);
  orderBubbleTexture.colorSpace = THREE.SRGBColorSpace;
  const orderBubbleSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: orderBubbleTexture,
      transparent: true,
      depthWrite: false,
    }),
  );
  orderBubbleSprite.position.set(0, 3.65, 0);
  orderBubbleSprite.scale.set(3.8, 1.7, 1);
  orderBubbleSprite.visible = false;
  root.add(orderBubbleSprite);

  return {
    root,
    wheels,
    cargoSlots,
    orderBubbleSprite,
    orderBubbleCanvas,
    orderBubbleTexture,
    lastBubbleKey: '',
  };
}

export interface ArmyDriveThruRig {
  root: THREE.Group;
  cashPile: CashPileRig;
  syncFromState: (built: boolean, ad: ArmyDriveThruState, elapsed: number) => void;
}

export function createArmyDriveThruRig(
  mats: ShopMaterials,
  createCashPileAt: (x: number, z: number) => CashPileRig,
): ArmyDriveThruRig {
  const root = new THREE.Group();
  root.name = 'army_drive_thru_rig';
  root.visible = false;

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.36,
    metalness: 0.62,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8f2430,
    roughness: 0.72,
    metalness: 0.04,
  });
  const creamStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead4,
    roughness: 0.78,
    metalness: 0.02,
  });
  const dirtRoadMat = new THREE.MeshStandardMaterial({
    color: 0x9b8568,
    roughness: 0.94,
    metalness: 0.0,
  });
  const roadRutMat = new THREE.MeshStandardMaterial({
    color: 0x7c674c,
    roughness: 0.95,
    metalness: 0.0,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.45,
    metalness: 0.65,
  });

  // 1. Exterior Military Cart Road (X = -38.2, Z = -21.5..+13.5 connecting smoothly to mainStreet)
  const roadBed = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.06, 35.0), dirtRoadMat);
  roadBed.position.set(ARMY_ROAD_X, -0.02, -4.0);
  roadBed.receiveShadow = true;
  root.add(roadBed);

  // Dual wheel track ruts along the military road
  for (const rx of [-0.95, 0.95]) {
    const rut = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.014, 34.4), roadRutMat);
    rut.position.set(ARMY_ROAD_X + rx, 0.015, -4.0);
    rut.receiveShadow = true;
    root.add(rut);
  }

  // Stone road curbs & timber army mileposts along outer west edge
  const westCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 34.6), mats.hearthStone);
  westCurb.position.set(ARMY_ROAD_X - 2.08, 0.04, -4.0);
  westCurb.receiveShadow = true;
  root.add(westCurb);

  const eastCurbN = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 15.0), mats.hearthStone);
  eastCurbN.position.set(ARMY_ROAD_X + 2.08, 0.04, -13.5);
  root.add(eastCurbN);

  const eastCurbS = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 13.0), mats.hearthStone);
  eastCurbS.position.set(ARMY_ROAD_X + 2.08, 0.04, 6.2);
  root.add(eastCurbS);

  // Stop-line gilded sandstone apron right beside the Drive-Thru delivery window (Z = -3.0)
  const stopLine = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.022, 0.24), goldTrimMat);
  stopLine.position.set(ARMY_ROAD_X, 0.018, -1.15);
  root.add(stopLine);

  // Exterior military awning & crest above the Hall 2 West Wall Drive-Thru window
  const awningGroup = new THREE.Group();
  awningGroup.position.set(ARMY_WINDOW_CENTER.x - 0.85, 2.74, ARMY_WINDOW_CENTER.z);
  const stripeCount = 7;
  const stripeDepth = 3.65 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.12, stripeDepth - 0.01),
      i % 2 === 0 ? crimsonMat : creamStripeMat,
    );
    slat.position.set(0, 0, -1.825 + stripeDepth * (i + 0.5));
    slat.rotation.z = 0.24;
    slat.castShadow = true;
    awningGroup.add(slat);
  }
  // Angled support brackets under awning
  for (const bz of [-1.62, 1.62]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.09, 0.09), ironMat);
    bracket.position.set(0.25, -0.34, bz);
    bracket.rotation.z = -0.45;
    awningGroup.add(bracket);
  }
  root.add(awningGroup);

  // Royal Army Drive-Thru Exterior Wooden Signpost
  const signPost = new THREE.Group();
  signPost.position.set(ARMY_ROAD_X - 2.45, 0, -3.0);
  const postPole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 0.16), mats.darkWood);
  postPole.position.y = 1.4;
  postPole.castShadow = true;
  signPost.add(postPole);
  const bannerCloth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.82), crimsonMat);
  bannerCloth.position.set(0.08, 2.15, 0);
  signPost.add(bannerCloth);
  const bannerCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldTrimMat);
  bannerCrest.scale.set(0.35, 1.1, 0.9);
  bannerCrest.position.set(0.14, 2.15, 0);
  signPost.add(bannerCrest);
  root.add(signPost);

  // 2. Interior Drive-Thru Service Counter (inside Hall 2 at X = -34.25, Z = -3.0)
  const counterGroup = new THREE.Group();
  counterGroup.position.set(ARMY_COUNTER_POS.x, 0, ARMY_COUNTER_POS.z);

  const counterRug = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.016, 4.1),
    new THREE.MeshStandardMaterial({
      color: 0x7f2630,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  counterRug.position.set(0.45, 0.02, 0);
  counterRug.receiveShadow = true;
  counterGroup.add(counterRug);

  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.94, 3.2), mats.wood);
  counterBody.position.y = 0.47;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  counterGroup.add(counterBody);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 3.36), mats.darkWood);
  counterTop.position.y = 1.0;
  counterTop.castShadow = true;
  counterGroup.add(counterTop);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.055, 3.4), goldTrimMat);
  counterTrim.position.y = 0.92;
  counterGroup.add(counterTrim);

  // Brass register bell & military dispatch ledger on the interior counter
  const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.48), crimsonMat);
  ledger.position.set(0.06, 1.09, 0.85);
  ledger.rotation.y = 0.12;
  counterGroup.add(ledger);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), goldTrimMat);
  bell.position.set(0.08, 1.06, -0.95);
  counterGroup.add(bell);
  root.add(counterGroup);

  // 3. Military Supply Rack (inside Hall 2 at X = -34.05, Z = -6.0, capacity 6 -> 10)
  const supplyRackGroup = new THREE.Group();
  supplyRackGroup.position.set(ARMY_SUPPLY_RACK_POS.x, 0, ARMY_SUPPLY_RACK_POS.z);

  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 2.24), mats.darkWood);
  rackBase.position.y = 0.12;
  rackBase.castShadow = true;
  rackBase.receiveShadow = true;
  supplyRackGroup.add(rackBase);

  const rackTrim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 2.3), goldTrimMat);
  rackTrim.position.y = 0.25;
  supplyRackGroup.add(rackTrim);

  // Heavy back wooden + iron frame against the west wall
  const rackBackPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 2.16), ironMat);
  rackBackPanel.position.set(-0.48, 0.96, 0);
  rackBackPanel.castShadow = true;
  supplyRackGroup.add(rackBackPanel);

  // Lower deck shelf (holds slots 0..5 in 2 neat rows of 3)
  const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 2.14), mats.wood);
  lowerShelf.position.set(0.02, 0.68, 0);
  lowerShelf.castShadow = true;
  supplyRackGroup.add(lowerShelf);

  // Upper gilded expansion tier (revealed ONLY when upgraded 6 -> 10)
  const upperTierGroup = new THREE.Group();
  upperTierGroup.visible = false;
  const upperBackExt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 2.16), ironMat);
  upperBackExt.position.set(-0.48, 2.02, 0);
  upperTierGroup.add(upperBackExt);
  const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 2.14), mats.darkWood);
  upperShelf.position.set(-0.04, 1.56, 0);
  upperShelf.castShadow = true;
  upperTierGroup.add(upperShelf);
  const upperGoldBar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 2.2), goldTrimMat);
  upperGoldBar.position.set(-0.04, 1.62, 0);
  upperTierGroup.add(upperGoldBar);
  supplyRackGroup.add(upperTierGroup);

  const supplySlotCoords: Array<[number, number, number]> = [
    // Lower tier: 6 slots (2 depth cols x 3 Z positions)
    [0.24, 1.02, -0.72],
    [0.24, 1.02, 0.0],
    [0.24, 1.02, 0.72],
    [-0.16, 1.02, -0.72],
    [-0.16, 1.02, 0.0],
    [-0.16, 1.02, 0.72],
    // Upper upgraded tier: 4 extra slots (total 10)
    [0.02, 1.88, -0.78],
    [0.02, 1.88, -0.26],
    [0.02, 1.88, 0.26],
    [0.02, 1.88, 0.78],
  ];
  const supplySlots: MixedWeaponSlotHolder[] = supplySlotCoords.map(([sx, sy, sz]) => {
    const slot = createMixedWeaponSlot(mats, 0.62, Math.PI / 2);
    slot.anchor.position.set(sx, sy, sz);
    supplyRackGroup.add(slot.anchor);
    return slot;
  });

  // Floating stock badge above Military Supply Rack
  const supplyBadgeCanvas = document.createElement('canvas');
  supplyBadgeCanvas.width = 256;
  supplyBadgeCanvas.height = 104;
  drawStockBadgeCanvas(supplyBadgeCanvas, 0, 6, 'رف إمداد الجيش', '#E0B354');
  const supplyBadgeTex = new THREE.CanvasTexture(supplyBadgeCanvas);
  supplyBadgeTex.colorSpace = THREE.SRGBColorSpace;
  const supplyBadgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: supplyBadgeTex, transparent: true, depthWrite: false }),
  );
  supplyBadgeSprite.position.set(0.1, 2.55, 0);
  supplyBadgeSprite.scale.set(1.65, 0.68, 1);
  supplyRackGroup.add(supplyBadgeSprite);
  root.add(supplyRackGroup);

  // 4. Drive-Thru Cash Pile (just south of the counter)
  const cashPile = createCashPileAt(ARMY_CASH_PILE_POS.x, ARMY_CASH_PILE_POS.z);
  root.add(cashPile.group);

  // 5. Pool of 4 3D Armored Army Carts (3 queued + 1 leaving smoothly simultaneously)
  const cartPool: PooledArmyCartVisual[] = [];
  for (let i = 0; i < ARMY_MAX_QUEUE + 1; i++) {
    const visual = createArmoredArmyCartVisual(mats);
    root.add(visual.root);
    cartPool.push(visual);
  }

  let lastSupplyBadgeKey = '';

  const syncFromState = (built: boolean, ad: ArmyDriveThruState, elapsed: number) => {
    root.visible = built;
    if (!built) return;

    // Sync Military Supply Rack visual tier + 10 weapon slots
    const cap = getArmySupplyRackCapacity(ad);
    upperTierGroup.visible = ad.supplyRackLevel >= 2;
    for (let i = 0; i < supplySlots.length; i++) {
      const wid = i < ad.supplyStock.length ? ad.supplyStock[i] : null;
      setMixedWeaponSlotValue(supplySlots[i], wid);
    }

    const badgeKey = `${ad.supplyStock.length}/${cap}`;
    if (badgeKey !== lastSupplyBadgeKey) {
      lastSupplyBadgeKey = badgeKey;
      drawStockBadgeCanvas(supplyBadgeCanvas, ad.supplyStock.length, cap, 'رف إمداد الجيش', '#E0B354');
      supplyBadgeTex.needsUpdate = true;
    }
    supplyBadgeSprite.position.y = (ad.supplyRackLevel >= 2 ? 2.75 : 2.35) + Math.sin(elapsed * 2.1) * 0.04;

    // Sync pooled 3D Army Carts
    for (let i = 0; i < cartPool.length; i++) {
      const vis = cartPool[i];
      const cart = ad.carts[i];
      if (!cart) {
        vis.root.visible = false;
        continue;
      }
      vis.root.visible = true;
      vis.root.position.set(ARMY_ROAD_X, 0, cart.posZ);

      for (const w of vis.wheels) {
        w.rotation.x = cart.wheelAngle;
      }

      // Fill visible cargo weapons as units are delivered
      for (let s = 0; s < vis.cargoSlots.length; s++) {
        setMixedWeaponSlotValue(vis.cargoSlots[s], s < cart.deliveredQty ? cart.weaponId : null);
      }

      // Show crisp floating bulk-order bubble above the front waiting cart
      const showBubble = cart.phase === 'waiting' && cart.queueIndex === 0;
      vis.orderBubbleSprite.visible = showBubble;
      if (showBubble) {
        const bKey = `${cart.id}:${cart.weaponId}:${cart.deliveredQty}/${cart.requestedQty}:${cart.totalPayout}`;
        if (bKey !== vis.lastBubbleKey) {
          vis.lastBubbleKey = bKey;
          drawArmyOrderBubbleCanvas(vis.orderBubbleCanvas, cart);
          vis.orderBubbleTexture.needsUpdate = true;
        }
        vis.orderBubbleSprite.position.y = 3.6 + Math.sin(elapsed * 2.8) * 0.08;
      }
    }
  };

  return {
    root,
    cashPile,
    syncFromState,
  };
}

// ============================================================================
// EXTRA DISPLAY SHELF 3D RIG (HALL 1 & HALL 2 — 4 -> 6 WEAPON SLOTS)
// ============================================================================
export interface ExtraDisplayShelfRig {
  root: THREE.Group;
  syncFromSlot: (built: boolean, slot: ExtraDisplayShelfSlot, elapsed: number) => void;
}

export function createExtraDisplayShelfRig(
  hall: 1 | 2,
  mats: ShopMaterials,
): ExtraDisplayShelfRig {
  const pos = hall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS;
  const root = new THREE.Group();
  root.name = hall === 1 ? 'extra_display_shelf_hall_1' : 'extra_display_shelf_hall_2';
  root.position.set(pos.x, 0, pos.z);
  root.visible = false;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.36,
    metalness: 0.6,
  });
  const rugColor = hall === 1 ? 0x2f5a54 : 0x5c2b4f;
  const accentCss = hall === 1 ? '#34D399' : '#E0B354';
  const titleAr = hall === 1 ? 'رف العرض الإضافي' : 'الرف الملكي الإضافي';

  // Subtle rounded floor mat beneath the extra display shelf
  const rugBorder = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.014, 1.85), goldMat);
  rugBorder.position.set(0, 0.015, 0);
  rugBorder.receiveShadow = true;
  root.add(rugBorder);

  const rugCloth = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.018, 1.65),
    new THREE.MeshStandardMaterial({
      color: rugColor,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  rugCloth.position.set(0, 0.019, 0);
  rugCloth.receiveShadow = true;
  root.add(rugCloth);

  // Heavy widened wooden showcase pedestal (width 2.65m, depth 1.08m — zero weapon clipping!)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 1.12), mats.darkWood);
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.56, 1.02), mats.wood);
  mainDeck.position.y = 0.5;
  mainDeck.castShadow = true;
  mainDeck.receiveShadow = true;
  root.add(mainDeck);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.06, 1.12), goldMat);
  topTrim.position.y = 0.8;
  root.add(topTrim);

  // Clean rear timber rail placed safely behind weapon slots (Z = +0.46 since customers stand north at Z - 1.4)
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.72, 0.09), mats.darkWood);
  backRail.position.set(0, 1.14, 0.46);
  backRail.castShadow = true;
  root.add(backRail);

  for (const px of [-1.24, 1.24]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.56, 0.12), mats.darkWood);
    post.position.set(px, 0.78, 0.44);
    post.castShadow = true;
    root.add(post);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), goldMat);
    finial.position.set(px, 1.6, 0.44);
    root.add(finial);
  }

  // Upper gilded riser shelf (revealed on upgrade 4 -> 6)
  const upperRiserGroup = new THREE.Group();
  upperRiserGroup.visible = false;
  const riserBoard = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 0.46), mats.darkWood);
  riserBoard.position.set(0, 1.44, 0.18);
  riserBoard.castShadow = true;
  upperRiserGroup.add(riserBoard);
  const riserGold = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.045, 0.5), goldMat);
  riserGold.position.set(0, 1.5, 0.18);
  upperRiserGroup.add(riserGold);
  root.add(upperRiserGroup);

  // 4 well-spaced lower slots + 2 upper riser slots (total 6)
  const slotCoords: Array<[number, number, number]> = [
    [-0.96, 1.18, -0.06],
    [-0.32, 1.18, -0.06],
    [0.32, 1.18, -0.06],
    [0.96, 1.18, -0.06],
    [-0.44, 1.84, 0.18],
    [0.44, 1.84, 0.18],
  ];
  const slots = slotCoords.map(([sx, sy, sz]) => {
    const s = createMixedWeaponSlot(mats, 0.66, 0);
    s.anchor.position.set(sx, sy, sz);
    root.add(s.anchor);
    return s;
  });

  // Floating stock badge
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 256;
  badgeCanvas.height = 104;
  drawStockBadgeCanvas(badgeCanvas, 0, 4, titleAr, accentCss);
  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthWrite: false }),
  );
  badgeSprite.position.set(0, 2.35, 0);
  badgeSprite.scale.set(1.55, 0.64, 1);
  root.add(badgeSprite);

  let lastBadgeKey = '';

  const syncFromSlot = (built: boolean, slot: ExtraDisplayShelfSlot, elapsed: number) => {
    root.visible = built;
    if (!built) return;
    const cap = slot.level >= 2 ? 6 : 4;
    upperRiserGroup.visible = slot.level >= 2;
    for (let i = 0; i < slots.length; i++) {
      setMixedWeaponSlotValue(slots[i], i < slot.stock.length ? slot.stock[i] : null);
    }
    const key = `${slot.stock.length}/${cap}`;
    if (key !== lastBadgeKey) {
      lastBadgeKey = key;
      drawStockBadgeCanvas(badgeCanvas, slot.stock.length, cap, titleAr, accentCss);
      badgeTex.needsUpdate = true;
    }
    badgeSprite.position.y = (slot.level >= 2 ? 2.55 : 2.18) + Math.sin(elapsed * 2.2 + hall) * 0.035;
  };

  return {
    root,
    syncFromSlot,
  };
}
