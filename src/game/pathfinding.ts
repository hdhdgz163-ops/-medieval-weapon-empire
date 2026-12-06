import { distanceToCheckoutCounter, isPointNearCheckoutCounter } from './checkout';
import { getRackTypeForShopTier, getVisibleBlacksmithCount, WEAPONS } from './economy';
import {
  ContextualPrompt,
  CustomerAgent,
  InteractionZoneId,
  RackCategoryId,
  ShopTier,
  WeaponId,
} from './types';
import {
  CASHIER_2_PAD_POS,
  CASHIER_2_QUEUE_SLOTS,
  CASHIER_2_STAND_SPOT,
  TYCOON_WEAPON_ORDER,
  TycoonWeaponId,
  WEAPON_CATALOG,
  isTycoonWeaponId,
} from './weaponCatalog';
import {
  ARMY_COUNTER_POS,
  ARMY_SUPPLY_RACK_POS,
  EXTRA_RACK_HALL1_POS,
  EXTRA_RACK_HALL2_POS,
} from './armyDriveThru';

export interface Point2D {
  x: number;
  z: number;
}

export interface ObstacleBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const SMITH_BAY_POSITIONS: ReadonlyArray<{
  id: 0 | 1 | 2;
  centerX: number;
  hearthZ: number;
  anvilX: number;
  anvilZ: number;
  benchX: number;
  benchZ: number;
  standSpot: Point2D;
}> = [
  {
    id: 0,
    centerX: -6.8,
    hearthZ: -8.25,
    anvilX: -6.65,
    anvilZ: -7.15,
    benchX: -5.7,
    benchZ: -7.35,
    standSpot: { x: -6.8, z: -5.45 },
  },
  {
    id: 1,
    centerX: -3.95,
    hearthZ: -8.25,
    anvilX: -3.8,
    anvilZ: -7.15,
    benchX: -3.05,
    benchZ: -7.35,
    standSpot: { x: -3.95, z: -5.45 },
  },
  {
    id: 2,
    centerX: 2.0,
    hearthZ: -8.25,
    anvilX: 2.15,
    anvilZ: -7.15,
    benchX: 3.1,
    benchZ: -7.35,
    standSpot: { x: 2.0, z: -5.45 },
  },
];

// Enlarged medieval weapon armory walls & furniture footprints (+20% physical store expansion)
// Main Armory Hall: X in [-11.28, +9.12], Z in [-11.28, +8.88]
// Office Annex:     X in [9.13, +12.93], Z in [-6.2, +2.6]
export const BASE_SHOP_OBSTACLES: ObstacleBox[] = [
  // Outer walls of Expanded Main Armory Hall: X in [-12.90, +10.14], Z in [-15.30, +8.64]
  { id: 'wall_left', minX: -13.56, maxX: -12.90, minZ: -15.95, maxZ: 9.3 },
  { id: 'wall_back', minX: -13.56, maxX: 10.68, minZ: -15.95, maxZ: -15.30 },
  // Right wall split around Office Doorway (Z in [-1.4, +0.6])
  { id: 'wall_right_back', minX: 10.14, maxX: 10.62, minZ: -15.95, maxZ: -1.4 },
  { id: 'wall_right_front', minX: 10.14, maxX: 10.62, minZ: 0.6, maxZ: 9.3 },
  // Front cutaway wall split around grand entrance doorway (X in [-1.8, +1.8])
  { id: 'wall_front_left', minX: -13.56, maxX: -1.8, minZ: 8.64, maxZ: 9.3 },
  { id: 'wall_front_right', minX: 1.8, maxX: 10.62, minZ: 8.64, maxZ: 9.3 },
  // Office Annex walls & desk (shifted +2.73 in X to meet widened right wall at X = 10.38)
  { id: 'office_wall_back', minX: 10.33, maxX: 14.48, minZ: -6.55, maxZ: -6.15 },
  { id: 'office_wall_right', minX: 14.03, maxX: 14.48, minZ: -6.55, maxZ: 2.85 },
  { id: 'office_wall_front', minX: 10.18, maxX: 14.48, minZ: 2.45, maxZ: 2.85 },
  { id: 'office_desk', minX: 11.33, maxX: 13.33, minZ: -5.3, maxZ: -3.9 },
  // Blacksmith Bay #0 along Back Forge Wing
  { id: 'smith_bay_0', minX: -8.5, maxX: -5.1, minZ: -10.8, maxZ: -8.15 },
  // Central Forge Output Bench & Back-Right Storage Wing
  { id: 'forge_output_bench', minX: 4.2, maxX: 5.9, minZ: -10.5, maxZ: -8.65 },
  { id: 'storage_zone', minX: 7.45, maxX: 9.65, minZ: -15.15, maxZ: -13.6 },
  // Weapons Display Racks
  { id: 'rack_swords', minX: -9.45, maxX: -7.65, minZ: 1.15, maxZ: 4.25 },
  { id: 'rack_daggers', minX: -9.45, maxX: -7.65, minZ: -3.25, maxZ: -0.15 },
  // Medieval Order Board & Order Collection Zone
  { id: 'order_board', minX: -2.6, maxX: -1.0, minZ: -11.15, maxZ: -10.35 },
  { id: 'order_collection', minX: 0.95, maxX: 2.75, minZ: -10.95, maxZ: -9.55 },
  // Checkout counter (front-right)
  { id: 'checkout_counter', minX: 5.35, maxX: 6.75, minZ: 2.5, maxZ: 5.5 },
];

export const TIER2_HEAVY_RACK_OBSTACLE: ObstacleBox = {
  id: 'rack_heavy',
  minX: -2.7,
  maxX: 0.7,
  minZ: -2.5,
  maxZ: -0.7,
};

export const TIER2_THRONE_OBSTACLE: ObstacleBox = {
  id: 'checkout_throne',
  minX: 5.95,
  maxX: 6.85,
  minZ: 4.9,
  maxZ: 5.7,
};

export const TIER2_WOOD_CLEARANCE_OBSTACLE: ObstacleBox = {
  id: 'rack_wood_clearance',
  minX: -8.3,
  maxX: -6.75,
  minZ: 4.85,
  maxZ: 6.35,
};

export const FUTURE_SMITH_BAYS_OBSTACLES: ObstacleBox[] = [
  { id: 'smith_bay_1', minX: -5.15, maxX: -2.8, minZ: -10.8, maxZ: -8.15 },
  { id: 'smith_bay_2', minX: 0.3, maxX: 3.7, minZ: -10.8, maxZ: -8.15 },
];

export const LOCKED_OFFICE_DOOR_BOX: ObstacleBox = {
  id: 'office_door_locked',
  minX: 10.14,
  maxX: 10.62,
  minZ: -1.4,
  maxZ: 0.6,
};

export const SHOP_OBSTACLES: ObstacleBox[] = [...BASE_SHOP_OBSTACLES, LOCKED_OFFICE_DOOR_BOX];

export const TYCOON_FACTORY_OBSTACLE: ObstacleBox = {
  id: 'tycoon_factory',
  minX: -9.35,
  maxX: -7.05,
  minZ: -13.55,
  maxZ: -9.15,
};

export interface TycoonBuiltObstacleFlags {
  factory_wooden_sword?: boolean;
  rack_wooden_sword?: boolean;
  checkout_counter?: boolean;
  hr_room?: boolean;
  factory_iron_sword?: boolean;
  rack_iron_sword?: boolean;
  factory_knight_shield?: boolean;
  rack_knight_shield?: boolean;
  hall_2_expansion?: boolean;
  factory_battle_axe?: boolean;
  rack_battle_axe?: boolean;
  checkout_counter_2?: boolean;
  factory_royal_bow?: boolean;
  rack_royal_bow?: boolean;
  factory_arcane_staff?: boolean;
  rack_arcane_staff?: boolean;
  extra_rack_hall_1?: boolean;
  extra_rack_hall_2?: boolean;
  army_drive_thru?: boolean;
}

export const HALL_2_OUTER_WALL_OBSTACLES: ObstacleBox[] = [
  { id: 'hall2_wall_west', minX: -35.65, maxX: -35.0, minZ: -15.95, maxZ: 9.3 },
  { id: 'hall2_wall_back', minX: -35.65, maxX: -12.9, minZ: -15.95, maxZ: -15.30 },
  { id: 'hall2_wall_front', minX: -35.65, maxX: -12.9, minZ: 8.64, maxZ: 9.3 },
];

export const CASHIER_2_OBSTACLE: ObstacleBox = {
  id: 'checkout_counter_2',
  minX: CASHIER_2_PAD_POS.x - 0.72,
  maxX: CASHIER_2_PAD_POS.x + 0.72,
  minZ: CASHIER_2_PAD_POS.z - 1.38,
  maxZ: CASHIER_2_PAD_POS.z + 1.38,
};

export function getShopObstacles(
  officeUnlocked: boolean,
  shopTier: ShopTier = 1,
  hasWoodClearance = false,
  tycoonBuiltPads?: TycoonBuiltObstacleFlags,
): ObstacleBox[] {
  if (tycoonBuiltPads) {
    const hall2Open = Boolean(tycoonBuiltPads.hall_2_expansion);
    // In unified Tycoon Mode, include ONLY outer/office walls and actually built 3D structures (zero invisible colliders!)
    const tycoonList: ObstacleBox[] = BASE_SHOP_OBSTACLES.filter(
      (b) =>
        (b.id.startsWith('wall_') && !(hall2Open && b.id === 'wall_left')) ||
        b.id.startsWith('office_') ||
        b.id === 'storage_zone' ||
        (b.id === 'rack_swords' && Boolean(tycoonBuiltPads.rack_wooden_sword)) ||
        (b.id === 'checkout_counter' && Boolean(tycoonBuiltPads.checkout_counter)),
    );
    if (hall2Open) {
      tycoonList.push(...HALL_2_OUTER_WALL_OBSTACLES);
    }
    if (tycoonBuiltPads.factory_wooden_sword) {
      tycoonList.push(TYCOON_FACTORY_OBSTACLE);
    }
    // Add obstacles for built Factories #2..#6 and Display Racks #2..#6
    for (const wid of TYCOON_WEAPON_ORDER) {
      if (wid === 'woodenSword') continue;
      const cfg = WEAPON_CATALOG[wid];
      if (tycoonBuiltPads[cfg.factoryPadId]) {
        tycoonList.push({
          id: cfg.factoryPadId,
          minX: cfg.factoryX - 1.15,
          maxX: cfg.factoryX + 1.15,
          minZ: cfg.machineZ - 0.9,
          maxZ: cfg.collectionZ + 0.05,
        });
      }
      if (tycoonBuiltPads[cfg.rackPadId]) {
        tycoonList.push({
          id: cfg.rackPadId,
          minX: cfg.rackX - 1.25,
          maxX: cfg.rackX + 1.25,
          minZ: cfg.rackZ - 0.55,
          maxZ: cfg.rackZ + 0.55,
        });
      }
    }
    if (tycoonBuiltPads.checkout_counter_2) {
      tycoonList.push(CASHIER_2_OBSTACLE);
    }
    if (tycoonBuiltPads.extra_rack_hall_1) {
      tycoonList.push({
        id: 'extra_rack_hall_1',
        minX: EXTRA_RACK_HALL1_POS.x - 1.32,
        maxX: EXTRA_RACK_HALL1_POS.x + 1.32,
        minZ: EXTRA_RACK_HALL1_POS.z - 0.56,
        maxZ: EXTRA_RACK_HALL1_POS.z + 0.56,
      });
    }
    if (tycoonBuiltPads.extra_rack_hall_2) {
      tycoonList.push({
        id: 'extra_rack_hall_2',
        minX: EXTRA_RACK_HALL2_POS.x - 1.32,
        maxX: EXTRA_RACK_HALL2_POS.x + 1.32,
        minZ: EXTRA_RACK_HALL2_POS.z - 0.56,
        maxZ: EXTRA_RACK_HALL2_POS.z + 0.56,
      });
    }
    if (tycoonBuiltPads.army_drive_thru) {
      tycoonList.push({
        id: 'army_drive_thru_counter',
        minX: ARMY_COUNTER_POS.x - 0.58,
        maxX: ARMY_COUNTER_POS.x + 0.58,
        minZ: ARMY_COUNTER_POS.z - 1.65,
        maxZ: ARMY_COUNTER_POS.z + 1.65,
      });
      tycoonList.push({
        id: 'army_supply_rack',
        minX: ARMY_SUPPLY_RACK_POS.x - 0.65,
        maxX: ARMY_SUPPLY_RACK_POS.x + 0.65,
        minZ: ARMY_SUPPLY_RACK_POS.z - 1.15,
        maxZ: ARMY_SUPPLY_RACK_POS.z + 1.15,
      });
    }
    if (!officeUnlocked && !tycoonBuiltPads.hr_room) {
      tycoonList.push(LOCKED_OFFICE_DOOR_BOX);
    }
    return tycoonList;
  }

  const list = [...BASE_SHOP_OBSTACLES];
  if (!officeUnlocked) {
    list.push(LOCKED_OFFICE_DOOR_BOX);
  }
  if (shopTier >= 2) {
    list.push(TIER2_HEAVY_RACK_OBSTACLE);
    list.push(TIER2_THRONE_OBSTACLE);
    if (hasWoodClearance) {
      list.push(TIER2_WOOD_CLEARANCE_OBSTACLE);
    }
  }
  const visibleSmiths = getVisibleBlacksmithCount(shopTier);
  if (visibleSmiths >= 2) {
    list.push(FUTURE_SMITH_BAYS_OBSTACLES[0]);
  }
  if (visibleSmiths >= 3) {
    list.push(FUTURE_SMITH_BAYS_OBSTACLES[1]);
  }
  return list;
}

export const CHECKOUT_QUEUE_SLOTS: Point2D[] = [
  { x: 4.55, z: 4.0 },
  { x: 3.55, z: 4.0 },
  { x: 2.55, z: 4.0 },
  { x: 1.65, z: 4.3 },
  { x: 0.75, z: 4.6 },
];

export const WAYPOINTS = {
  spawnLeft: { x: -13.5, z: 12.6 },
  spawnRight: { x: 14.5, z: 12.6 },
  spawnSouth: { x: 0.0, z: 16.5 },
  streetWest: { x: -2.4, z: 12.2 },
  streetEast: { x: 2.4, z: 12.2 },
  porch: { x: 0.0, z: 10.4 },
  doorway: { x: 0.0, z: 8.88 },
  foyer: { x: 0.0, z: 6.4 },
  hubCenter: { x: -2.0, z: 2.2 },
  westAisle: { x: -5.2, z: 0.4 },
  eastAisle: { x: 3.0, z: 0.6 },
  northAisle: { x: 2.6, z: -4.2 },
  rackSwordsSpot: { x: -6.55, z: 2.7 },
  rackDaggersSpot: { x: -6.55, z: -1.7 },
  rackHeavySpot: { x: -1.0, z: 0.35 },
  rackWoodClearanceSpot: { x: -5.55, z: 5.6 },
  checkoutQueueSpot: { x: 3.0, z: 2.6 },
  checkoutCounterSpot: { x: 4.55, z: 4.0 },
  // Player & Staff spots
  playerSpawn: { x: -0.5, z: 3.0 },
  cashierPost: { x: 7.45, z: 3.85 },
  forgeOutputPickupSpot: { x: 5.05, z: -5.95 },
  stockerIdleSpot: { x: 3.2, z: -3.6 },
  orderBoardSpot: { x: -1.8, z: -7.55 },
  orderCollectionSpot: { x: 1.85, z: -6.65 },
  specialCustomerWaitSpot: { x: 1.85, z: -4.6 },
  officeDoorSpot: { x: 9.35, z: -0.4 },
  officeDeskSpot: { x: 12.3, z: -2.9 },
} as const;

export function getRackCategoryForWeapon(weaponId: WeaponId): RackCategoryId {
  return WEAPONS[weaponId].category;
}

export function isClearanceWeaponForTier(weaponId: WeaponId, shopTier: ShopTier): boolean {
  const mat = WEAPONS[weaponId].material;
  if (shopTier >= 3) return mat !== 'iron';
  if (shopTier === 2) return mat === 'wood';
  return false;
}

export function getRackLookTarget(weaponId: WeaponId, shopTier: ShopTier = 1): Point2D {
  if (isClearanceWeaponForTier(weaponId, shopTier)) {
    return { x: -7.5, z: 5.6 };
  }
  const cat = getRackCategoryForWeapon(weaponId);
  switch (cat) {
    case 'swords':
      return { x: -8.6, z: 2.7 };
    case 'daggers':
      return { x: -8.6, z: -1.7 };
    case 'heavy':
      return { x: -1.0, z: -1.6 };
  }
}

export type RackBrowseZoneKey = RackCategoryId | 'wood_clearance';

export const RACK_BROWSE_SLOTS: Record<RackBrowseZoneKey, ReadonlyArray<Point2D>> = {
  swords: [
    { x: -6.55, z: 2.7 },
    { x: -6.5, z: 1.85 },
    { x: -6.5, z: 3.55 },
  ],
  daggers: [
    { x: -6.55, z: -1.7 },
    { x: -6.5, z: -2.55 },
    { x: -6.5, z: -0.85 },
  ],
  heavy: [
    { x: -1.0, z: 0.35 },
    { x: -1.85, z: 0.35 },
    { x: -0.15, z: 0.35 },
  ],
  wood_clearance: [
    { x: -5.55, z: 5.6 },
    { x: -5.45, z: 5.05 },
    { x: -5.45, z: 6.05 },
  ],
};

/**
 * Clean, well-spaced standing slots for Transport Employees (Employees 2..5)
 * around the Factory Collection Platform, Sword Display Rack, and Idle Line
 * so workers never overlap each other or collide with browsing customers.
 */
export const FACTORY_WORKER_PICKUP_SLOTS: ReadonlyArray<Point2D> = [
  { x: -9.4, z: -8.15 },
  { x: -8.6, z: -8.18 },
  { x: -7.8, z: -8.18 },
  { x: -7.0, z: -8.15 },
];

export const RACK_WORKER_DROP_SLOTS: ReadonlyArray<Point2D> = [
  { x: -7.12, z: 1.25 },
  { x: -7.12, z: 4.15 },
  { x: -5.55, z: 2.15 },
  { x: -5.55, z: 3.25 },
];

export const WORKER_IDLE_SLOTS: ReadonlyArray<Point2D> = [
  { x: 3.4, z: -3.6 },
  { x: 1.8, z: -3.6 },
  { x: 0.2, z: -3.6 },
  { x: -1.4, z: -3.6 },
];

export function getTycoonFactoryWorkerPickupSlot(
  weaponId: TycoonWeaponId,
  slotIdx: number,
): Point2D {
  if (weaponId === 'woodenSword') {
    const s = FACTORY_WORKER_PICKUP_SLOTS[slotIdx % FACTORY_WORKER_PICKUP_SLOTS.length];
    return { ...s };
  }
  const cfg = WEAPON_CATALOG[weaponId];
  const offsets = [-0.95, -0.32, 0.32, 0.95];
  const dx = offsets[slotIdx % offsets.length];
  return { x: cfg.factoryX + dx, z: cfg.collectionZ + 0.95 };
}

export function getTycoonRackWorkerDropSlot(
  weaponId: TycoonWeaponId,
  slotIdx: number,
): Point2D {
  if (weaponId === 'woodenSword') {
    const s = RACK_WORKER_DROP_SLOTS[slotIdx % RACK_WORKER_DROP_SLOTS.length];
    return { ...s };
  }
  const cfg = WEAPON_CATALOG[weaponId];
  const offsets = [-0.85, -0.28, 0.28, 0.85];
  const dx = offsets[slotIdx % offsets.length];
  return { x: cfg.rackX + dx, z: cfg.rackZ + 1.15 };
}

export function getTycoonRackBrowseSlot(
  weaponId: WeaponId,
  slotIndex = 0,
): Point2D {
  if (weaponId === 'woodenSword') {
    const slots = RACK_BROWSE_SLOTS.swords;
    return { ...slots[Math.max(0, Math.min(slots.length - 1, slotIndex))] };
  }
  if (isTycoonWeaponId(weaponId)) {
    const cfg = WEAPON_CATALOG[weaponId];
    const offsets = [0, -0.82, 0.82];
    const dx = offsets[Math.max(0, Math.min(offsets.length - 1, slotIndex))];
    return { x: cfg.rackX + dx, z: cfg.rackZ + 1.22 };
  }
  return getRackBrowseSlotWaypoint(weaponId, 1, slotIndex);
}

export function getTycoonRackLookTarget(weaponId: WeaponId): Point2D {
  if (isTycoonWeaponId(weaponId)) {
    const cfg = WEAPON_CATALOG[weaponId];
    return { x: cfg.rackX, z: cfg.rackZ };
  }
  return getRackLookTarget(weaponId, 1);
}

export function buildTycoonEnterAndBrowsePath(
  spawnSide: 'left' | 'right' | 'south',
  weaponId: WeaponId,
  rackSlotIndex = 0,
): Point2D[] {
  if (!isTycoonWeaponId(weaponId) || weaponId === 'woodenSword') {
    return buildEnterAndBrowsePath(spawnSide, weaponId, 1, rackSlotIndex);
  }
  const cfg = WEAPON_CATALOG[weaponId];
  const targetSlot = getTycoonRackBrowseSlot(weaponId, rackSlotIndex);
  const hallTransition: Point2D[] =
    cfg.hall === 2
      ? [{ x: -4.2, z: 4.5 }, { x: -13.2, z: 3.4 }, { x: cfg.rackX, z: 3.4 }, targetSlot]
      : [{ ...WAYPOINTS.hubCenter }, targetSlot];

  const entryTail: Point2D[] = [
    { ...WAYPOINTS.porch },
    { ...WAYPOINTS.doorway },
    { ...WAYPOINTS.foyer },
    ...hallTransition,
  ];
  if (spawnSide === 'left') {
    return [{ ...WAYPOINTS.spawnLeft }, { ...WAYPOINTS.streetWest }, ...entryTail];
  }
  if (spawnSide === 'right') {
    return [{ ...WAYPOINTS.spawnRight }, { ...WAYPOINTS.streetEast }, ...entryTail];
  }
  return [{ ...WAYPOINTS.spawnSouth }, ...entryTail];
}

export function selectBestCheckoutCounter(
  fromX: number,
  fromZ: number,
  cashier2Built: boolean,
  queue1Count: number,
  queue2Count: number,
): 1 | 2 {
  if (!cashier2Built) return 1;
  const dist1 = Math.hypot(fromX - CHECKOUT_QUEUE_SLOTS[0].x, fromZ - CHECKOUT_QUEUE_SLOTS[0].z);
  const dist2 = Math.hypot(fromX - CASHIER_2_QUEUE_SLOTS[0].x, fromZ - CASHIER_2_QUEUE_SLOTS[0].z);
  const score1 = dist1 + queue1Count * 5.2;
  const score2 = dist2 + queue2Count * 5.2;
  return score2 < score1 ? 2 : 1;
}

export function getCheckoutQueueSlot(checkoutId: 1 | 2, slotIndex: number): Point2D {
  const list = checkoutId === 2 ? CASHIER_2_QUEUE_SLOTS : CHECKOUT_QUEUE_SLOTS;
  return { ...list[Math.max(0, Math.min(list.length - 1, slotIndex))] };
}

export function buildTycoonBrowseToCheckoutPath(
  fromX: number,
  fromZ: number,
  checkoutId: 1 | 2,
  queueSlotIndex = 0,
): Point2D[] {
  const slot = getCheckoutQueueSlot(checkoutId, queueSlotIndex);
  const fromHall2 = fromX < -12.8;
  if (checkoutId === 2) {
    if (fromHall2) {
      return [{ x: fromX, z: Math.max(fromZ, 3.2) }, { x: slot.x, z: 3.4 }, slot];
    }
    return [{ x: -4.2, z: 4.5 }, { x: -13.2, z: 3.6 }, { x: slot.x, z: 3.6 }, slot];
  }
  // Routing to Cashier #1
  if (fromHall2) {
    return [{ x: -13.2, z: 4.5 }, { x: -4.2, z: 4.5 }, { ...WAYPOINTS.checkoutQueueSpot }, slot];
  }
  return [{ ...WAYPOINTS.checkoutQueueSpot }, slot];
}

export function buildTycoonLeaveShopPath(
  fromX: number,
  exitSide: 'left' | 'right' | 'south',
): Point2D[] {
  const base = buildLeaveShopPath(exitSide);
  if (fromX < -12.8) {
    return [{ x: -13.2, z: 6.0 }, { x: -4.2, z: 6.2 }, ...base];
  }
  return base;
}

export function isPointNearCheckout2Counter(px: number, pz: number): boolean {
  const dStand = Math.hypot(px - CASHIER_2_STAND_SPOT.x, pz - CASHIER_2_STAND_SPOT.z);
  const dPad = Math.hypot(px - CASHIER_2_PAD_POS.x, pz - CASHIER_2_PAD_POS.z);
  return dStand <= 1.85 || dPad <= 2.15;
}

export function getRackBrowseZoneKey(weaponId: WeaponId, shopTier: ShopTier = 1): RackBrowseZoneKey {
  if (isClearanceWeaponForTier(weaponId, shopTier)) {
    return 'wood_clearance';
  }
  return getRackCategoryForWeapon(weaponId);
}

export function getRackBrowseSlotWaypoint(
  weaponId: WeaponId,
  shopTier: ShopTier = 1,
  slotIndex = 0,
): Point2D {
  const zoneKey = getRackBrowseZoneKey(weaponId, shopTier);
  const slots = RACK_BROWSE_SLOTS[zoneKey];
  const clamped = Math.max(0, Math.min(slots.length - 1, slotIndex));
  return { ...slots[clamped] };
}

export function selectFreeRackBrowseSlot(
  weaponId: WeaponId,
  shopTier: ShopTier,
  agents: ReadonlyArray<Pick<CustomerAgent, 'targetWeapon' | 'phase' | 'rackSlotIndex' | 'despawned'>>,
  excludeAgentId?: string,
): number {
  const zoneKey = getRackBrowseZoneKey(weaponId, shopTier);
  const slots = RACK_BROWSE_SLOTS[zoneKey];
  const taken = new Set<number>();

  for (const a of agents) {
    if (a.despawned) continue;
    if ((a as { id?: string }).id && excludeAgentId && (a as { id?: string }).id === excludeAgentId) {
      continue;
    }
    if (
      a.targetWeapon &&
      (a.phase === 'entering' || a.phase === 'walking_to_rack' || a.phase === 'browsing') &&
      getRackBrowseZoneKey(a.targetWeapon, shopTier) === zoneKey
    ) {
      taken.add(a.rackSlotIndex ?? 0);
    }
  }

  for (let i = 0; i < slots.length; i++) {
    if (!taken.has(i)) return i;
  }
  return taken.size % slots.length;
}

export function getRackStandWaypoint(weaponId: WeaponId, shopTier: ShopTier = 1): Point2D {
  if (isClearanceWeaponForTier(weaponId, shopTier)) {
    return { ...WAYPOINTS.rackWoodClearanceSpot };
  }
  const cat = getRackCategoryForWeapon(weaponId);
  return getCategoryStandWaypoint(cat);
}

export function getCategoryStandWaypoint(cat: RackCategoryId): Point2D {
  switch (cat) {
    case 'swords':
      return { ...WAYPOINTS.rackSwordsSpot };
    case 'daggers':
      return { ...WAYPOINTS.rackDaggersSpot };
    case 'heavy':
      return { ...WAYPOINTS.rackHeavySpot };
  }
}

function buildHubToRackWaypoints(cat: RackCategoryId, rackSlotIndex = 0): Point2D[] {
  const slot = RACK_BROWSE_SLOTS[cat][Math.max(0, Math.min(RACK_BROWSE_SLOTS[cat].length - 1, rackSlotIndex))];
  switch (cat) {
    case 'swords':
      return [{ ...slot }];
    case 'daggers':
      return [{ ...WAYPOINTS.westAisle }, { ...slot }];
    case 'heavy':
      return [{ ...slot }];
  }
}

function buildRackToHubWaypoints(cat: RackCategoryId): Point2D[] {
  switch (cat) {
    case 'swords':
      return [{ ...WAYPOINTS.hubCenter }];
    case 'daggers':
      return [{ ...WAYPOINTS.westAisle }, { ...WAYPOINTS.hubCenter }];
    case 'heavy':
      return [{ ...WAYPOINTS.hubCenter }];
  }
}

export function buildEnterAndBrowsePath(
  spawnSide: 'left' | 'right' | 'south',
  weaponId: WeaponId,
  shopTier: ShopTier = 1,
  rackSlotIndex = 0,
): Point2D[] {
  const isWoodClearance = isClearanceWeaponForTier(weaponId, shopTier);
  const cat = getRackCategoryForWeapon(weaponId);
  const woodSlot =
    RACK_BROWSE_SLOTS.wood_clearance[
      Math.max(0, Math.min(RACK_BROWSE_SLOTS.wood_clearance.length - 1, rackSlotIndex))
    ];
  const entryTail = isWoodClearance
    ? [
        { ...WAYPOINTS.porch },
        { ...WAYPOINTS.doorway },
        { ...WAYPOINTS.foyer },
        { ...woodSlot },
      ]
    : [
        { ...WAYPOINTS.porch },
        { ...WAYPOINTS.doorway },
        { ...WAYPOINTS.foyer },
        { ...WAYPOINTS.hubCenter },
        ...buildHubToRackWaypoints(cat, rackSlotIndex),
      ];

  if (spawnSide === 'left') {
    return [{ ...WAYPOINTS.spawnLeft }, { ...WAYPOINTS.streetWest }, ...entryTail];
  }
  if (spawnSide === 'right') {
    return [{ ...WAYPOINTS.spawnRight }, { ...WAYPOINTS.streetEast }, ...entryTail];
  }
  return [{ ...WAYPOINTS.spawnSouth }, ...entryTail];
}

export function buildRackToRackPath(
  fromWeapon: WeaponId,
  toWeapon: WeaponId,
  shopTier: ShopTier = 1,
  targetSlotIndex = 0,
): Point2D[] {
  const fromZone = getRackBrowseZoneKey(fromWeapon, shopTier);
  const toZone = getRackBrowseZoneKey(toWeapon, shopTier);
  const targetSlot = getRackBrowseSlotWaypoint(toWeapon, shopTier, targetSlotIndex);

  if (fromZone === toZone) {
    return [{ ...targetSlot }];
  }

  const toHub: Point2D[] =
    fromZone === 'wood_clearance'
      ? [{ ...WAYPOINTS.foyer }, { ...WAYPOINTS.hubCenter }]
      : buildRackToHubWaypoints(fromZone);

  const fromHub: Point2D[] =
    toZone === 'wood_clearance'
      ? [{ ...WAYPOINTS.foyer }, { ...targetSlot }]
      : buildHubToRackWaypoints(toZone, targetSlotIndex);

  return [...toHub, ...fromHub];
}

export function buildBrowseToCheckoutPath(
  fromWeapon: WeaponId | null,
  queueSlotIndex = 0,
  shopTier: ShopTier = 1,
): Point2D[] {
  const slot =
    CHECKOUT_QUEUE_SLOTS[Math.min(CHECKOUT_QUEUE_SLOTS.length - 1, Math.max(0, queueSlotIndex))];
  if (!fromWeapon) return [{ ...slot }];

  if (isClearanceWeaponForTier(fromWeapon, shopTier)) {
    return [
      { ...WAYPOINTS.foyer },
      { ...WAYPOINTS.checkoutQueueSpot },
      { ...slot },
    ];
  }

  const cat = getRackCategoryForWeapon(fromWeapon);
  return [
    ...buildRackToHubWaypoints(cat),
    { ...WAYPOINTS.checkoutQueueSpot },
    { ...slot },
  ];
}

export function buildLeaveShopPath(exitSide: 'left' | 'right' | 'south'): Point2D[] {
  const base = [
    { ...WAYPOINTS.foyer },
    { ...WAYPOINTS.doorway },
    { ...WAYPOINTS.porch },
  ];
  if (exitSide === 'left') {
    return [...base, { ...WAYPOINTS.streetWest }, { ...WAYPOINTS.spawnLeft }];
  }
  if (exitSide === 'right') {
    return [...base, { ...WAYPOINTS.streetEast }, { ...WAYPOINTS.spawnRight }];
  }
  return [...base, { ...WAYPOINTS.spawnSouth }];
}

export function buildStockerToRackPath(weaponId: WeaponId): Point2D[] {
  const cat = getRackCategoryForWeapon(weaponId);
  return [
    { ...WAYPOINTS.northAisle },
    { ...WAYPOINTS.eastAisle },
    { ...WAYPOINTS.hubCenter },
    ...buildHubToRackWaypoints(cat),
  ];
}

export function buildStockerToOutputPath(fromWeapon: WeaponId | null): Point2D[] {
  if (!fromWeapon) {
    return [{ ...WAYPOINTS.northAisle }, { ...WAYPOINTS.forgeOutputPickupSpot }];
  }
  const cat = getRackCategoryForWeapon(fromWeapon);
  return [
    ...buildRackToHubWaypoints(cat),
    { ...WAYPOINTS.eastAisle },
    { ...WAYPOINTS.northAisle },
    { ...WAYPOINTS.forgeOutputPickupSpot },
  ];
}

export function buildStockerToOrderCollectionPath(): Point2D[] {
  return [{ ...WAYPOINTS.northAisle }, { ...WAYPOINTS.orderCollectionSpot }];
}

export function buildStockerOrderCollectionToOutputPath(): Point2D[] {
  return [{ ...WAYPOINTS.northAisle }, { ...WAYPOINTS.forgeOutputPickupSpot }];
}

export function buildSpecialCustomerEnterPath(
  spawnSide: 'left' | 'right' | 'south',
): Point2D[] {
  const entryTail = [
    { ...WAYPOINTS.porch },
    { ...WAYPOINTS.doorway },
    { ...WAYPOINTS.foyer },
    { ...WAYPOINTS.eastAisle },
    { ...WAYPOINTS.specialCustomerWaitSpot },
  ];
  if (spawnSide === 'left') {
    return [{ ...WAYPOINTS.spawnLeft }, { ...WAYPOINTS.streetWest }, ...entryTail];
  }
  if (spawnSide === 'right') {
    return [{ ...WAYPOINTS.spawnRight }, { ...WAYPOINTS.streetEast }, ...entryTail];
  }
  return [{ ...WAYPOINTS.spawnSouth }, ...entryTail];
}

export function buildSpecialCustomerLeavePath(
  exitSide: 'left' | 'right' | 'south',
): Point2D[] {
  return [{ ...WAYPOINTS.eastAisle }, ...buildLeaveShopPath(exitSide)];
}

// Circle vs AABB sliding collision resolution for the Player character
export function resolveCircleObstacles(
  x: number,
  z: number,
  radius: number,
  officeUnlocked: boolean,
  shopTier: ShopTier = 1,
  hasWoodClearance = false,
  tycoonBuiltPads?: TycoonBuiltObstacleFlags,
): Point2D {
  let px = x;
  let pz = z;

  const minAllowedX = tycoonBuiltPads?.hall_2_expansion ? -34.55 : -12.42;
  const maxAllowedX = officeUnlocked ? 13.63 : 9.66;
  px = Math.max(minAllowedX, Math.min(maxAllowedX, px));
  pz = Math.max(-14.82, Math.min(11.88, pz));

  if (pz > 8.94) {
    px = Math.max(-10.8, Math.min(9.2, px));
  }

  const obstacles = getShopObstacles(
    officeUnlocked,
    shopTier,
    hasWoodClearance,
    tycoonBuiltPads,
  );

  for (let pass = 0; pass < 2; pass++) {
    for (const box of obstacles) {
      const closestX = Math.max(box.minX, Math.min(px, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          const penLeft = Math.abs(px - box.minX);
          const penRight = Math.abs(box.maxX - px);
          const penTop = Math.abs(pz - box.minZ);
          const penBottom = Math.abs(box.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) px = box.minX - radius;
          else if (minPen === penRight) px = box.maxX + radius;
          else if (minPen === penTop) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }
  }

  return { x: px, z: pz };
}

export function detectNearbyZone(params: {
  playerX: number;
  playerZ: number;
  shopTier?: ShopTier;
  officeUnlocked: boolean;
  officeUnlockCost: number;
  playerCarrying: WeaponId | null;
  playerCarryingOrderId?: string | null;
  hasWaitingCustomer: boolean;
  totalReadyCount: number;
  canAffordOffice: boolean;
  blacksmithsUnlocked?: [boolean, boolean, boolean];
  blacksmithUnlockCosts?: [number, number, number];
  gold?: number;
  specialCustomerWaiting?: { x: number; z: number; orderId: string } | null;
  tycoonMode?: boolean;
  factoryBuilt?: boolean;
  factoryCollectionSpot?: Point2D | null;
  builtPads?: TycoonBuiltObstacleFlags;
}): ContextualPrompt | null {
  const {
    playerX,
    playerZ,
    shopTier = 1,
    officeUnlocked,
    officeUnlockCost,
    playerCarrying,
    playerCarryingOrderId = null,
    hasWaitingCustomer,
    totalReadyCount,
    canAffordOffice,
    blacksmithsUnlocked = [true, false, false],
    blacksmithUnlockCosts = [0, 650, 1450],
    gold = 0,
    specialCustomerWaiting = null,
    tycoonMode = false,
    factoryBuilt = false,
    factoryCollectionSpot = null,
    builtPads,
  } = params;

  const distTo = (tx: number, tz: number) => Math.hypot(playerX - tx, playerZ - tz);

  const candidates: Array<{ dist: number; prompt: ContextualPrompt }> = [];

  // 1. Checkout counter zone (Cashier #1 or Cashier #2)
  const checkoutBuilt = !tycoonMode || Boolean(builtPads?.checkout_counter);
  if (checkoutBuilt && isPointNearCheckoutCounter(playerX, playerZ)) {
    const dCheckout = Math.min(
      distanceToCheckoutCounter(playerX, playerZ),
      distTo(CHECKOUT_QUEUE_SLOTS[0].x, CHECKOUT_QUEUE_SLOTS[0].z),
    );
    candidates.push({
      dist: hasWaitingCustomer ? dCheckout * 0.35 : dCheckout,
      prompt: {
        zone: 'checkout',
        enabled: true,
      },
    });
  }
  if (tycoonMode && builtPads?.checkout_counter_2 && isPointNearCheckout2Counter(playerX, playerZ)) {
    const dCheckout2 = distTo(CASHIER_2_STAND_SPOT.x, CASHIER_2_STAND_SPOT.z);
    candidates.push({
      dist: hasWaitingCustomer ? dCheckout2 * 0.35 : dCheckout2,
      prompt: {
        zone: 'checkout',
        enabled: true,
      },
    });
  }

  // 2. Office Door (if locked) or Office Desk (if unlocked)
  if (!officeUnlocked) {
    if (!tycoonMode) {
      const dDoor = distTo(WAYPOINTS.officeDoorSpot.x, WAYPOINTS.officeDoorSpot.z);
      if (dDoor <= 1.8) {
        candidates.push({
          dist: dDoor,
          prompt: {
            zone: 'office_door',
            enabled: canAffordOffice,
            cost: officeUnlockCost,
          },
        });
      }
    }
  } else {
    const dDesk = distTo(WAYPOINTS.officeDeskSpot.x, WAYPOINTS.officeDeskSpot.z);
    if (dDesk <= 2.2) {
      candidates.push({
        dist: dDesk,
        prompt: {
          zone: 'office_desk',
          enabled: true,
        },
      });
    }
  }

  // 3. Category Weapon Racks (strict material separation: wood vs stone vs iron; skip if carrying for an order)
  const expectedRackMat = getRackTypeForShopTier(shopTier);
  const rackEntries: Array<{
    zone: InteractionZoneId;
    category: RackCategoryId;
    pt: Point2D;
    minTier: ShopTier;
  }> = tycoonMode
    ? builtPads?.rack_wooden_sword
      ? [{ zone: 'rack_swords', category: 'swords', pt: WAYPOINTS.rackSwordsSpot, minTier: 1 }]
      : []
    : [
        { zone: 'rack_swords', category: 'swords', pt: WAYPOINTS.rackSwordsSpot, minTier: 1 },
        { zone: 'rack_daggers', category: 'daggers', pt: WAYPOINTS.rackDaggersSpot, minTier: 1 },
        { zone: 'rack_heavy', category: 'heavy', pt: WAYPOINTS.rackHeavySpot, minTier: 2 },
      ];
  for (const r of rackEntries) {
    if (shopTier < r.minTier) continue;
    const carryingMatches =
      playerCarrying !== null &&
      !playerCarryingOrderId &&
      WEAPONS[playerCarrying].category === r.category &&
      WEAPONS[playerCarrying].material === expectedRackMat;
    if (!carryingMatches) continue;
    const d = distTo(r.pt.x, r.pt.z);
    if (d <= 1.85) {
      candidates.push({
        dist: d * 0.4,
        prompt: {
          zone: r.zone,
          weaponId: playerCarrying ?? undefined,
          enabled: true,
        },
      });
    }
  }

  // Tier 2/3 Clearance Rack accepts leftover discontinued weapons only
  if (
    !tycoonMode &&
    playerCarrying !== null &&
    !playerCarryingOrderId &&
    isClearanceWeaponForTier(playerCarrying, shopTier)
  ) {
    const dWood = distTo(WAYPOINTS.rackWoodClearanceSpot.x, WAYPOINTS.rackWoodClearanceSpot.z);
    if (dWood <= 1.85) {
      candidates.push({
        dist: dWood * 0.4,
        prompt: {
          zone: 'rack_wood_clearance',
          weaponId: playerCarrying,
          enabled: true,
        },
      });
    }
  }

  // 4. Ready Weapon Pickup Zone
  // In Tycoon Mode, players may ONLY pick up ready weapons inside an actual built Factory Weapon Collection Platform trigger zone,
  // never near decorative barrels or the old back-right bench!
  if (tycoonMode) {
    if (totalReadyCount > 0 && !playerCarrying) {
      // Check Wooden Sword primary collection spot
      if (factoryBuilt && factoryCollectionSpot) {
        const dFactoryCol = distTo(factoryCollectionSpot.x, factoryCollectionSpot.z);
        if (dFactoryCol <= 1.65) {
          candidates.push({
            dist: dFactoryCol * 0.72,
            prompt: {
              zone: 'forge_pickup',
              weaponId: 'woodenSword',
              enabled: true,
            },
          });
        }
      }
      // Check built Factories #2..#6 collection platforms
      if (builtPads) {
        for (const wid of TYCOON_WEAPON_ORDER) {
          if (wid === 'woodenSword') continue;
          const cfg = WEAPON_CATALOG[wid];
          if (!builtPads[cfg.factoryPadId]) continue;
          const dCol = distTo(cfg.factoryX, cfg.collectionZ + 0.65);
          if (dCol <= 1.65) {
            candidates.push({
              dist: dCol * 0.72,
              prompt: {
                zone: 'forge_pickup',
                weaponId: wid,
                enabled: true,
              },
            });
          }
        }
      }
    }
  } else if (totalReadyCount > 0 && !playerCarrying) {
    const dOut = distTo(WAYPOINTS.forgeOutputPickupSpot.x, WAYPOINTS.forgeOutputPickupSpot.z);
    if (dOut <= 1.85) {
      candidates.push({
        dist: dOut * 0.72,
        prompt: {
          zone: 'forge_pickup',
          enabled: true,
        },
      });
    }
  }

  // 4b. Legacy Order Board & Order Collection Zone (disabled in unified Tycoon Mode where those props are hidden)
  if (!tycoonMode) {
    const dBoard = distTo(WAYPOINTS.orderBoardSpot.x, WAYPOINTS.orderBoardSpot.z);
    if (dBoard <= 1.95) {
      candidates.push({
        dist: dBoard * 0.8,
        prompt: {
          zone: 'order_board',
          enabled: true,
        },
      });
    }

    const dCollection = distTo(WAYPOINTS.orderCollectionSpot.x, WAYPOINTS.orderCollectionSpot.z);
    if (dCollection <= 1.95) {
      candidates.push({
        dist: playerCarryingOrderId ? dCollection * 0.35 : dCollection * 0.82,
        prompt: {
          zone: 'order_collection',
          enabled: true,
          weaponId: playerCarryingOrderId ? playerCarrying ?? undefined : undefined,
          orderId: playerCarryingOrderId ?? undefined,
        },
      });
    }
  }

  if (specialCustomerWaiting) {
    const dSpec = distTo(specialCustomerWaiting.x, specialCustomerWaiting.z);
    if (dSpec <= 2.15) {
      candidates.push({
        dist: dSpec * 0.55,
        prompt: {
          zone: 'special_customer',
          enabled: true,
          orderId: specialCustomerWaiting.orderId,
        },
      });
    }
  }

  // 5. Legacy Blacksmith Stations (disabled in unified Tycoon Mode where Automated Factory replaces smith bays)
  if (!tycoonMode) {
    const visibleSmiths = getVisibleBlacksmithCount(shopTier);
    for (let i = 0; i < visibleSmiths; i++) {
      const bay = SMITH_BAY_POSITIONS[i];
      const dSmith = distTo(bay.standSpot.x, bay.standSpot.z);
      if (dSmith <= 1.95) {
        const unlocked = blacksmithsUnlocked[bay.id];
        const unlockCost = blacksmithUnlockCosts[bay.id];
        const zoneId: InteractionZoneId =
          bay.id === 0 ? 'smith_0' : bay.id === 1 ? 'smith_1' : 'smith_2';
        candidates.push({
          dist: dSmith,
          prompt: {
            zone: zoneId,
            smithIndex: bay.id,
            smithLocked: !unlocked,
            cost: unlocked ? undefined : unlockCost,
            enabled: unlocked || gold >= unlockCost,
          },
        });
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0].prompt;
}

export function segmentIntersectsBox(a: Point2D, b: Point2D, box: ObstacleBox, padding = 0.2): boolean {
  const minX = box.minX - padding;
  const maxX = box.maxX + padding;
  const minZ = box.minZ - padding;
  const maxZ = box.maxZ + padding;

  const dx = b.x - a.x;
  const dz = b.z - a.z;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (a.x < minX || a.x > maxX) return false;
  } else {
    const invDx = 1 / dx;
    let t1 = (minX - a.x) * invDx;
    let t2 = (maxX - a.x) * invDx;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (a.z < minZ || a.z > maxZ) return false;
  } else {
    const invDz = 1 / dz;
    let t1 = (minZ - a.z) * invDz;
    let t2 = (maxZ - a.z) * invDz;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return true;
}

export function isPathCollisionFree(
  points: Point2D[],
  padding = 0.2,
  officeUnlocked = false,
  shopTier: ShopTier = 2,
  hasWoodClearance = false,
): boolean {
  const obstacles = getShopObstacles(officeUnlocked, shopTier, hasWoodClearance);
  for (let i = 0; i < points.length - 1; i++) {
    for (const box of obstacles) {
      if (segmentIntersectsBox(points[i], points[i + 1], box, padding)) {
        return false;
      }
    }
  }
  return true;
}

export function advanceAgentAlongPath(
  agent: { x: number; z: number; rotY: number; walkCycle: number; waypoints: Point2D[] },
  speed: number,
  dt: number,
): boolean {
  let remainingMove = speed * dt;
  while (agent.waypoints.length > 0 && remainingMove > 0) {
    const target = agent.waypoints[0];
    const dx = target.x - agent.x;
    const dz = target.z - agent.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= 0.02 || remainingMove >= dist) {
      agent.x = target.x;
      agent.z = target.z;
      if (dist > 0.001) {
        agent.rotY = Math.atan2(dx, dz);
        agent.walkCycle += dist * 3.5;
      }
      remainingMove -= dist;
      agent.waypoints.shift();
    } else {
      const ratio = remainingMove / dist;
      agent.x += dx * ratio;
      agent.z += dz * ratio;
      agent.rotY = Math.atan2(dx, dz);
      agent.walkCycle += remainingMove * 3.5;
      remainingMove = 0;
    }
  }
  return agent.waypoints.length === 0;
}

export function applyCustomerPersonalSpace(
  agents: CustomerAgent[],
  dt: number,
  options: {
    playerPos?: Point2D;
    workerPositions?: ReadonlyArray<Point2D>;
    officeUnlocked?: boolean;
    shopTier?: ShopTier;
    hasWoodClearance?: boolean;
    tycoonBuiltPads?: TycoonBuiltObstacleFlags;
    minCustomerSpacing?: number;
    minPlayerSpacing?: number;
    minWorkerSpacing?: number;
  } = {},
): void {
  const minCustDist = options.minCustomerSpacing ?? 0.78;
  const minPlayerDist = options.minPlayerSpacing ?? 0.74;
  const minWorkerDist = options.minWorkerSpacing ?? 0.74;
  const officeUnlocked = options.officeUnlocked ?? false;
  const shopTier = options.shopTier ?? 1;
  const hasWoodClearance = options.hasWoodClearance ?? false;

  const hall2Open = Boolean(options.tycoonBuiltPads?.hall_2_expansion);
  const minCustX = hall2Open ? -34.2 : -10.5;

  const active = agents.filter(
    (a) =>
      !a.despawned &&
      a.z <= 7.2 &&
      a.z >= -6.2 &&
      a.x >= minCustX &&
      a.x <= 8.0 &&
      a.phase !== 'paying' &&
      a.phase !== 'waiting_golden_decision',
  );

  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    let pushX = 0;
    let pushZ = 0;

    for (let j = 0; j < active.length; j++) {
      if (i === j) continue;
      const b = active[j];
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minCustDist) {
        if (dist > 1e-4) {
          const overlap = (minCustDist - dist) / minCustDist;
          pushX += (dx / dist) * overlap * 1.55;
          pushZ += (dz / dist) * overlap * 1.55;
        } else {
          const angle = ((i - j) * 1.7) % (Math.PI * 2);
          pushX += Math.cos(angle) * 0.65;
          pushZ += Math.sin(angle) * 0.65;
        }
      }
    }

    if (options.workerPositions && a.phase !== 'waiting_checkout') {
      for (let w = 0; w < options.workerPositions.length; w++) {
        const wp = options.workerPositions[w];
        const wdx = a.x - wp.x;
        const wdz = a.z - wp.z;
        const wDist = Math.hypot(wdx, wdz);
        if (wDist < minWorkerDist && wDist > 1e-4) {
          const overlap = (minWorkerDist - wDist) / minWorkerDist;
          pushX += (wdx / wDist) * overlap * 1.25;
          pushZ += (wdz / wDist) * overlap * 1.25;
        }
      }
    }

    if (options.playerPos && a.phase !== 'waiting_checkout') {
      const pdx = a.x - options.playerPos.x;
      const pdz = a.z - options.playerPos.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < minPlayerDist && pDist > 1e-4) {
        const overlap = (minPlayerDist - pDist) / minPlayerDist;
        pushX += (pdx / pDist) * overlap * 1.6;
        pushZ += (pdz / pDist) * overlap * 1.6;
      }
    }

    if (Math.abs(pushX) > 1e-4 || Math.abs(pushZ) > 1e-4) {
      const maxStep = Math.min(0.18, dt * 1.85);
      const stepX = Math.max(-maxStep, Math.min(maxStep, pushX * dt));
      const stepZ = Math.max(-maxStep, Math.min(maxStep, pushZ * dt));
      const resolved = resolveCircleObstacles(
        a.x + stepX,
        a.z + stepZ,
        0.34,
        officeUnlocked,
        shopTier,
        hasWoodClearance,
        options.tycoonBuiltPads,
      );
      // Keep customers strictly out of back work zone (Z < -6.0) and office annex (X > 8.0)
      a.x = Math.max(hall2Open ? -34.0 : -10.4, Math.min(7.9, resolved.x));
      a.z = Math.max(-6.0, Math.min(7.2, resolved.z));
    }
  }
}

/**
 * Mild personal-space separation steering for hired Transport Employees (Employees 2..5)
 * so they never stack or clip through each other, customers, or the player while working
 * around the Factory Collection Platform, Display Rack, and shop aisles.
 */
export function applyWorkerSeparationSteering(
  workers: Array<{ x: number; z: number }>,
  dt: number,
  options: {
    playerPos?: Point2D;
    customerPositions?: ReadonlyArray<Point2D>;
    officeUnlocked?: boolean;
    shopTier?: ShopTier;
    hasWoodClearance?: boolean;
    tycoonBuiltPads?: TycoonBuiltObstacleFlags;
    minWorkerSpacing?: number;
    minOtherSpacing?: number;
  } = {},
): void {
  const minWorkerDist = options.minWorkerSpacing ?? 0.78;
  const minOtherDist = options.minOtherSpacing ?? 0.72;
  const officeUnlocked = options.officeUnlocked ?? false;
  const shopTier = options.shopTier ?? 1;
  const hasWoodClearance = options.hasWoodClearance ?? false;

  for (let i = 0; i < workers.length; i++) {
    const a = workers[i];
    let pushX = 0;
    let pushZ = 0;

    // 1. Separate from other hired employees
    for (let j = 0; j < workers.length; j++) {
      if (i === j) continue;
      const b = workers[j];
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minWorkerDist) {
        if (dist > 1e-4) {
          const overlap = (minWorkerDist - dist) / minWorkerDist;
          pushX += (dx / dist) * overlap * 1.65;
          pushZ += (dz / dist) * overlap * 1.65;
        } else {
          const angle = ((i - j) * 1.9 + 0.5) % (Math.PI * 2);
          pushX += Math.cos(angle) * 0.7;
          pushZ += Math.sin(angle) * 0.7;
        }
      }
    }

    // 2. Mildly yield around browsing/walking customers
    if (options.customerPositions) {
      for (let c = 0; c < options.customerPositions.length; c++) {
        const cp = options.customerPositions[c];
        const cdx = a.x - cp.x;
        const cdz = a.z - cp.z;
        const cDist = Math.hypot(cdx, cdz);
        if (cDist < minOtherDist && cDist > 1e-4) {
          const overlap = (minOtherDist - cDist) / minOtherDist;
          pushX += (cdx / cDist) * overlap * 1.1;
          pushZ += (cdz / cDist) * overlap * 1.1;
        }
      }
    }

    // 3. Mildly yield around player so workers don't clip through the player
    if (options.playerPos) {
      const pdx = a.x - options.playerPos.x;
      const pdz = a.z - options.playerPos.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < minOtherDist && pDist > 1e-4) {
        const overlap = (minOtherDist - pDist) / minOtherDist;
        pushX += (pdx / pDist) * overlap * 1.25;
        pushZ += (pdz / pDist) * overlap * 1.25;
      }
    }

    if (Math.abs(pushX) > 1e-4 || Math.abs(pushZ) > 1e-4) {
      const maxStep = Math.min(0.16, dt * 1.75);
      const stepX = Math.max(-maxStep, Math.min(maxStep, pushX * dt));
      const stepZ = Math.max(-maxStep, Math.min(maxStep, pushZ * dt));
      const resolved = resolveCircleObstacles(
        a.x + stepX,
        a.z + stepZ,
        0.34,
        officeUnlocked,
        shopTier,
        hasWoodClearance,
        options.tycoonBuiltPads,
      );
      a.x = resolved.x;
      a.z = resolved.z;
    }
  }
}
