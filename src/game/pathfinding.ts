import { distanceToCheckoutCounter, isPointNearCheckoutCounter } from './checkout';
import { getRackTypeForShopTier, getVisibleBlacksmithCount, WEAPONS } from './economy';
import {
  ContextualPrompt,
  CustomerAgent,
  InteractionZoneId,
  RackCategoryId,
  ShopTier,
  WeaponId,
  WorldStageId,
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
} from './armyDriveThru';
import {
  SHOP_LAYOUT,
  getAllStandaloneRackLayouts,
  getUnifiedCounterBayLayout,
} from './shopLayoutConfig';

export interface Point2D {
  x: number;
  z: number;
}

/**
 * Relocated Royal Portal Gate landmark ("بوابة الانتقال الملكية"):
 * Placed in its own dedicated stone plaza east of Shop #1 (5.2m east of Hall 1 wall,
 * 5.6m south of HR Room Annex, completely clear of staff/customer paths & Army Drive-Thru),
 * facing South (+Z) directly toward the royal approach avenue and isometric camera.
 */
export const GRAND_MARKET_GATE_POS: Point2D = { x: 24.4, z: 6.8 };
export const GRAND_MARKET_GATE_STAND_SPOT: Point2D = { x: 24.4, z: 9.2 };
export const ROYAL_PORTAL_ACTIVATION_CENTER: Point2D = { x: 24.4, z: 7.35 };
export const ROYAL_PORTAL_PROXIMITY_RADIUS = 4.8;
export const ROYAL_PORTAL_CROSS_TRIGGER_RADIUS = 1.25;

export const ROYAL_PORTAL_OBSTACLES: readonly ObstacleBox[] = [
  // Massive Left Sandstone Column + stepped plinth base
  { id: 'royal_portal_pillar_left', minX: 21.65, maxX: 23.05, minZ: 5.75, maxZ: 7.85 },
  // Massive Right Sandstone Column + stepped plinth base
  { id: 'royal_portal_pillar_right', minX: 25.75, maxX: 27.15, minZ: 5.75, maxZ: 7.85 },
  // Solid rear architectural backing wall behind portal threshold (leaves 2.7m center arch walkable from south)
  { id: 'royal_portal_back_wall', minX: 21.65, maxX: 27.15, minZ: 5.25, maxZ: 6.15 },
] as const;

/** Unified calm walking speed for ALL customers — balanced fast-arcade pacing. */
export const CUSTOMER_WALK_SPEED = 1.95;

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
  // Outer walls covering both legacy west wing and v3 right wing: X in [-12.90, +19.0], Z in [-15.30, +8.64]
  { id: 'wall_left', minX: -13.56, maxX: -12.90, minZ: -15.95, maxZ: 9.3 },
  { id: 'wall_back', minX: -13.56, maxX: 19.62, minZ: -15.95, maxZ: -15.30 },
  // Right wall split around HR Room Doorway (Z in [-4.4, -2.2])
  { id: 'wall_right_back', minX: 19.0, maxX: 19.62, minZ: -15.95, maxZ: -4.4 },
  { id: 'wall_right_front', minX: 19.0, maxX: 19.62, minZ: -2.2, maxZ: 9.3 },
  // Front cutaway wall split around compact v3 entrance doorway (X in [4.85, 7.05])
  { id: 'wall_front_left', minX: -13.56, maxX: 4.65, minZ: 8.64, maxZ: 9.3 },
  { id: 'wall_front_right', minX: 7.25, maxX: 19.62, minZ: 8.64, maxZ: 9.3 },
  // HR Room Annex walls & desk
  { id: 'office_wall_back', minX: 19.2, maxX: 23.6, minZ: -7.1, maxZ: -6.6 },
  { id: 'office_wall_right', minX: 23.2, maxX: 23.6, minZ: -7.1, maxZ: 0.5 },
  { id: 'office_wall_front', minX: 19.2, maxX: 23.6, minZ: 0.0, maxZ: 0.5 },
  { id: 'office_desk', minX: 21.3, maxX: 22.9, minZ: -5.4, maxZ: -4.2 },
  // Blacksmith Bay #0 along Back Forge Wing
  { id: 'smith_bay_0', minX: -8.5, maxX: -5.1, minZ: -10.8, maxZ: -8.15 },
  // Central Forge Output Bench & Back-Right Storage Wing
  { id: 'forge_output_bench', minX: 4.2, maxX: 5.9, minZ: -10.5, maxZ: -8.65 },
  { id: 'storage_zone', minX: 7.45, maxX: 9.65, minZ: -15.15, maxZ: -13.6 },
  // Legacy Weapons Display Racks
  { id: 'rack_swords', minX: -9.45, maxX: -7.65, minZ: 1.15, maxZ: 4.25 },
  { id: 'rack_daggers', minX: -9.45, maxX: -7.65, minZ: -3.25, maxZ: -0.15 },
  // Medieval Order Board & Order Collection Zone
  { id: 'order_board', minX: -2.6, maxX: -1.0, minZ: -11.15, maxZ: -10.35 },
  { id: 'order_collection', minX: 0.95, maxX: 2.75, minZ: -10.95, maxZ: -9.55 },
  // Standalone Checkout counter #1
  { id: 'checkout_counter', ...SHOP_LAYOUT.counters[1].bounds },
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
  minX: 15.8,
  maxX: 16.6,
  minZ: -1.65,
  maxZ: -0.95,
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
  ...SHOP_LAYOUT.factories.woodenSword.obstacle,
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
  rack_wooden_sword_2?: boolean;
  rack_iron_sword_2?: boolean;
  rack_knight_shield_2?: boolean;
  hall_2_expansion?: boolean;
  factory_battle_axe?: boolean;
  rack_battle_axe?: boolean;
  checkout_counter_2?: boolean;
  factory_royal_bow?: boolean;
  rack_royal_bow?: boolean;
  factory_arcane_staff?: boolean;
  rack_arcane_staff?: boolean;
  rack_battle_axe_2?: boolean;
  rack_royal_bow_2?: boolean;
  rack_arcane_staff_2?: boolean;
  extra_rack_hall_1?: boolean;
  extra_rack_hall_2?: boolean;
  army_drive_thru?: boolean;
}

export const HALL_2_OUTER_WALL_OBSTACLES: ObstacleBox[] = [
  {
    id: 'hall2_wall_west',
    minX: SHOP_LAYOUT.walls.leftX - 0.35,
    maxX: SHOP_LAYOUT.hall2.minX,
    minZ: SHOP_LAYOUT.walls.backZ - 0.25,
    maxZ: SHOP_LAYOUT.walls.frontZ + 0.25,
  },
  {
    id: 'hall2_wall_back',
    minX: SHOP_LAYOUT.walls.leftX - 0.35,
    maxX: SHOP_LAYOUT.hall2.maxX,
    minZ: SHOP_LAYOUT.walls.backZ - 0.25,
    maxZ: SHOP_LAYOUT.hall2.minZ,
  },
  {
    id: 'hall2_wall_front',
    minX: SHOP_LAYOUT.walls.leftX - 0.35,
    maxX: SHOP_LAYOUT.hall2.maxX,
    minZ: SHOP_LAYOUT.hall2.maxZ,
    maxZ: SHOP_LAYOUT.walls.frontZ + 0.25,
  },
];

export const CASHIER_2_OBSTACLE: ObstacleBox = {
  id: 'checkout_counter_2',
  minX: SHOP_LAYOUT.counters[2].bounds.minX,
  maxX: SHOP_LAYOUT.counters[2].bounds.maxX,
  minZ: SHOP_LAYOUT.counters[2].bounds.minZ,
  maxZ: SHOP_LAYOUT.counters[2].bounds.maxZ,
};

export function getShopObstacles(
  officeUnlocked: boolean,
  shopTier: ShopTier = 1,
  hasWoodClearance = false,
  tycoonBuiltPads?: TycoonBuiltObstacleFlags,
): ObstacleBox[] {
  if (tycoonBuiltPads) {
    const hall2Open = Boolean(tycoonBuiltPads.hall_2_expansion);
    const hrOpen = Boolean(tycoonBuiltPads.hr_room);
    const w = SHOP_LAYOUT.walls;
    const h1 = SHOP_LAYOUT.hall1;
    const hr = SHOP_LAYOUT.hrRoom;
    const ent = SHOP_LAYOUT.entrance;

    // Unified single-source Tycoon Mode walls, HR Room Annex, standalone cashiers & 6 standalone racks
    const tycoonList: ObstacleBox[] = [
      { id: 'wall_back', minX: w.dividingX - 0.25, maxX: w.rightX + 0.35, minZ: w.backZ - 0.25, maxZ: h1.minZ },
      { id: 'wall_right_north', minX: h1.maxX, maxX: w.rightX + 0.35, minZ: w.backZ - 0.25, maxZ: hr.doorMinZ },
      { id: 'wall_right_south', minX: h1.maxX, maxX: w.rightX + 0.35, minZ: hr.doorMaxZ, maxZ: w.frontZ + 0.25 },
      { id: 'wall_front_left', minX: w.dividingX - 0.25, maxX: ent.openingMinX, minZ: h1.maxZ, maxZ: w.frontZ + 0.25 },
      { id: 'wall_front_right', minX: ent.openingMaxX, maxX: w.rightX + 0.35, minZ: h1.maxZ, maxZ: w.frontZ + 0.25 },
      // Restored HR Room Annex walls & management desk
      { id: 'hr_wall_back', minX: hr.minX, maxX: hr.maxX + 0.35, minZ: hr.minZ - 0.35, maxZ: hr.minZ + 0.22 },
      { id: 'hr_wall_east', minX: hr.maxX - 0.22, maxX: hr.maxX + 0.35, minZ: hr.minZ - 0.35, maxZ: hr.maxZ + 0.35 },
      { id: 'hr_wall_south', minX: hr.minX, maxX: hr.maxX + 0.35, minZ: hr.maxZ - 0.22, maxZ: hr.maxZ + 0.35 },
      {
        id: 'hr_desk',
        minX: hr.deskPos.x - 0.82,
        maxX: hr.deskPos.x + 0.82,
        minZ: hr.deskPos.z - 0.54,
        maxZ: hr.deskPos.z + 0.54,
      },
    ];

    if (!hrOpen) {
      tycoonList.push({
        id: 'hr_door_locked',
        minX: h1.maxX,
        maxX: w.rightX + 0.35,
        minZ: hr.doorMinZ,
        maxZ: hr.doorMaxZ,
      });
    }

    if (tycoonBuiltPads.checkout_counter) {
      tycoonList.push({ id: 'unified_counter_1', ...SHOP_LAYOUT.counters[1].bounds });
    }

    if (!hall2Open) {
      tycoonList.push({
        id: 'wall_dividing_left',
        minX: w.dividingX - 0.35,
        maxX: h1.minX,
        minZ: w.backZ - 0.25,
        maxZ: w.frontZ + 0.25,
      });
    } else {
      tycoonList.push(...HALL_2_OUTER_WALL_OBSTACLES);
      if (tycoonBuiltPads.checkout_counter_2) {
        tycoonList.push({ id: 'unified_counter_2', ...SHOP_LAYOUT.counters[2].bounds });
      }
    }

    // Add built compact back-wall factory footprints (#1..#6)
    for (const wid of TYCOON_WEAPON_ORDER) {
      const cfg = WEAPON_CATALOG[wid];
      if (tycoonBuiltPads[cfg.factoryPadId]) {
        tycoonList.push({
          id: cfg.factoryPadId,
          ...SHOP_LAYOUT.factories[wid].obstacle,
        });
      }
    }

    // Add all built standalone display racks (up to 6 in Hall 1 + 6 in Hall 2 = 12 total)
    for (const rack of getAllStandaloneRackLayouts()) {
      if (tycoonBuiltPads[rack.padId] && (rack.counterId === 1 || hall2Open)) {
        tycoonList.push({
          id: rack.padId,
          ...rack.obstacle,
        });
      }
    }

    if (tycoonBuiltPads.army_drive_thru) {
      tycoonList.push({
        id: 'army_drive_thru_counter',
        minX: ARMY_COUNTER_POS.x - 0.55,
        maxX: ARMY_COUNTER_POS.x + 0.55,
        minZ: ARMY_COUNTER_POS.z - 1.55,
        maxZ: ARMY_COUNTER_POS.z + 1.55,
      });
      tycoonList.push({
        id: 'army_supply_rack',
        minX: ARMY_SUPPLY_RACK_POS.x - 0.6,
        maxX: ARMY_SUPPLY_RACK_POS.x + 0.6,
        minZ: ARMY_SUPPLY_RACK_POS.z - 1.05,
        maxZ: ARMY_SUPPLY_RACK_POS.z + 1.05,
      });
    }
    // Relocated Royal Portal Gate solid masonry columns + rear parapet (2.7m center arch walkable)
    tycoonList.push(...ROYAL_PORTAL_OBSTACLES);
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

export const CHECKOUT_QUEUE_SLOTS: Point2D[] = SHOP_LAYOUT.counters[1].queueSlots.map((p) => ({
  x: p.x,
  z: p.z,
}));

export const WAYPOINTS = {
  spawnLeft: { ...SHOP_LAYOUT.entrance.exitLeft },
  spawnRight: { ...SHOP_LAYOUT.entrance.exitRight },
  spawnSouth: { ...SHOP_LAYOUT.entrance.outsideSpawn },
  streetWest: { x: SHOP_LAYOUT.entrance.centerX - 2.2, z: 10.9 },
  streetEast: { x: SHOP_LAYOUT.entrance.centerX + 2.2, z: 10.9 },
  porch: { x: SHOP_LAYOUT.entrance.centerX, z: 9.8 },
  doorway: { x: SHOP_LAYOUT.entrance.centerX, z: SHOP_LAYOUT.entrance.doorZ },
  foyer: { ...SHOP_LAYOUT.entrance.foyerInside },
  hubCenter: { x: SHOP_LAYOUT.entrance.centerX, z: 4.4 },
  westAisle: { x: 6.2, z: 4.4 },
  eastAisle: { x: 14.4, z: 4.4 },
  northAisle: { x: 11.4, z: -2.8 },
  rackSwordsSpot: { ...SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot },
  rackDaggersSpot: { ...SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot },
  rackHeavySpot: { ...SHOP_LAYOUT.counters[1].bays[2].customerFrontSpot },
  rackWoodClearanceSpot: { ...SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot },
  checkoutQueueSpot: { x: SHOP_LAYOUT.counters[1].cashierX, z: 4.5 },
  checkoutCounterSpot: { ...SHOP_LAYOUT.counters[1].queueSlots[0] },
  // Player & Staff spots
  playerSpawn: { ...SHOP_LAYOUT.playerSpawn },
  cashierPost: { ...SHOP_LAYOUT.counters[1].cashierStandSpot },
  forgeOutputPickupSpot: { ...SHOP_LAYOUT.factories.woodenSword.pickupSpot },
  stockerIdleSpot: { ...SHOP_LAYOUT.staffSlots.workerIdle[1] },
  orderBoardSpot: { x: -1.8, z: -7.55 },
  orderCollectionSpot: { x: 1.85, z: -6.65 },
  specialCustomerWaitSpot: { x: 14.0, z: 4.4 },
  officeDoorSpot: { ...SHOP_LAYOUT.pads.hrRoom },
  officeDeskSpot: { ...SHOP_LAYOUT.hrRoom.insideStandSpot },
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
    { ...SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot },
    { x: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.x - 0.55, z: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.z + 0.12 },
    { x: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.x + 0.55, z: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.z + 0.12 },
  ],
  daggers: [
    { ...SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot },
    { x: SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot.x - 0.55, z: SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot.z + 0.12 },
    { x: SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot.x + 0.55, z: SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot.z + 0.12 },
  ],
  heavy: [
    { ...SHOP_LAYOUT.counters[1].bays[2].customerFrontSpot },
    { x: SHOP_LAYOUT.counters[1].bays[2].customerFrontSpot.x - 0.55, z: SHOP_LAYOUT.counters[1].bays[2].customerFrontSpot.z + 0.12 },
    { x: SHOP_LAYOUT.counters[1].bays[2].customerFrontSpot.x + 0.55, z: SHOP_LAYOUT.counters[1].bays[2].customerFrontSpot.z + 0.12 },
  ],
  wood_clearance: [
    { ...SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot },
    { x: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.x - 0.45, z: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.z + 0.3 },
    { x: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.x + 0.45, z: SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot.z + 0.3 },
  ],
};

/**
 * Clean, well-spaced standing slots for Transport Employees (Employees 2..5)
 * around the Factory Collection Platform, Sword Display Rack, and Idle Line
 * so workers never overlap each other or collide with browsing customers.
 */
export const FACTORY_WORKER_PICKUP_SLOTS: ReadonlyArray<Point2D> =
  SHOP_LAYOUT.staffSlots.factoryPickupOffsets.map((off) => ({
    x: SHOP_LAYOUT.factories.woodenSword.pickupSpot.x + off.x,
    z: SHOP_LAYOUT.factories.woodenSword.pickupSpot.z + off.z,
  }));

export const RACK_WORKER_DROP_SLOTS: ReadonlyArray<Point2D> =
  SHOP_LAYOUT.staffSlots.rackDropOffsets.map((off) => ({
    x: SHOP_LAYOUT.counters[1].bays[0].standSpot.x + off.x,
    z: SHOP_LAYOUT.counters[1].bays[0].standSpot.z + off.z,
  }));

export const WORKER_IDLE_SLOTS: ReadonlyArray<Point2D> = SHOP_LAYOUT.staffSlots.workerIdle.map((p) => ({
  x: p.x,
  z: p.z,
}));

export function getTycoonFactoryWorkerPickupSlot(
  weaponId: TycoonWeaponId,
  slotIdx: number,
): Point2D {
  const f = SHOP_LAYOUT.factories[weaponId];
  const offsets = SHOP_LAYOUT.staffSlots.factoryPickupOffsets;
  const off = offsets[Math.abs(slotIdx) % offsets.length];
  return { x: f.pickupSpot.x + off.x, z: f.pickupSpot.z + off.z };
}

export function getTycoonRackWorkerDropSlot(
  weaponId: TycoonWeaponId,
  slotIdx: number,
  rackSlot: 1 | 2 = 1,
): Point2D {
  const bay = getUnifiedCounterBayLayout(weaponId, rackSlot);
  const lateralOffsets = [0, -0.45, 0.45, -0.25];
  const off = lateralOffsets[Math.abs(slotIdx) % lateralOffsets.length];
  if (bay.orientation === 'wall_east' || bay.orientation === 'wall_west') {
    return { x: bay.standSpot.x, z: bay.standSpot.z + off };
  }
  return { x: bay.standSpot.x + off, z: bay.standSpot.z };
}

export function getTycoonRackBrowseSlot(
  weaponId: WeaponId,
  slotIndex = 0,
  rackSlot: 1 | 2 = 1,
): Point2D {
  if (isTycoonWeaponId(weaponId)) {
    const bay = getUnifiedCounterBayLayout(weaponId, rackSlot);
    const offsets = [0, -0.52, 0.52];
    const d = offsets[Math.max(0, Math.min(offsets.length - 1, slotIndex))];
    if (bay.orientation === 'wall_east' || bay.orientation === 'wall_west') {
      return { x: bay.customerFrontSpot.x, z: bay.customerFrontSpot.z + d };
    }
    return { x: bay.customerFrontSpot.x + d, z: bay.customerFrontSpot.z };
  }
  return getRackBrowseSlotWaypoint(weaponId, 1, slotIndex);
}

export function getTycoonRackLookTarget(weaponId: WeaponId, rackSlot: 1 | 2 = 1): Point2D {
  if (isTycoonWeaponId(weaponId)) {
    const bay = getUnifiedCounterBayLayout(weaponId, rackSlot);
    return { x: bay.x, z: bay.z };
  }
  return getRackLookTarget(weaponId, 1);
}

export function buildTycoonEnterAndBrowsePath(
  spawnSide: 'left' | 'right' | 'south',
  weaponId: WeaponId,
  rackSlotIndex = 0,
  rackSlot: 1 | 2 = 1,
): Point2D[] {
  const targetSlot = getTycoonRackBrowseSlot(weaponId, rackSlotIndex, rackSlot);
  const inHall2 = isTycoonWeaponId(weaponId) && WEAPON_CATALOG[weaponId].hall === 2;
  const hallTransition: Point2D[] = inHall2
    ? [
        { x: SHOP_LAYOUT.entrance.centerX, z: 6.2 },
        { x: 3.2, z: 6.2 },
        { x: targetSlot.x, z: targetSlot.z > 5.4 ? 6.2 : 3.8 },
        targetSlot,
      ]
    : [
        { x: SHOP_LAYOUT.entrance.centerX, z: targetSlot.z > 5.4 ? 6.2 : 3.8 },
        { x: targetSlot.x, z: targetSlot.z > 5.4 ? 6.2 : 3.8 },
        targetSlot,
      ];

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
  const laneZ = fromZ > 5.8 ? 7.05 : 4.4;
  return [{ x: fromX, z: laneZ }, { x: slot.x, z: laneZ }, slot];
}

export function buildTycoonLeaveShopPath(
  fromX: number,
  exitSide: 'left' | 'right' | 'south',
): Point2D[] {
  const base = buildLeaveShopPath(exitSide);
  if (fromX < SHOP_LAYOUT.hall1.minX) {
    return [{ x: fromX, z: 7.05 }, { x: 4.2, z: 7.05 }, ...base];
  }
  if (fromX > 13.0) {
    return [{ x: 14.2, z: 7.05 }, ...base];
  }
  return base;
}

export function isPointNearCheckout2Counter(px: number, pz: number): boolean {
  const dStand = Math.hypot(px - CASHIER_2_STAND_SPOT.x, pz - CASHIER_2_STAND_SPOT.z);
  const dPad = Math.hypot(px - CASHIER_2_PAD_POS.x, pz - CASHIER_2_PAD_POS.z);
  const q0 = CASHIER_2_QUEUE_SLOTS[0];
  const dQueue = Math.hypot(px - q0.x, pz - q0.z);
  return dStand <= 1.85 || dPad <= 2.15 || dQueue <= 2.15;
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

  if (tycoonBuiltPads) {
    const hall2Open = Boolean(tycoonBuiltPads.hall_2_expansion);
    const hrOpen = Boolean(tycoonBuiltPads.hr_room);
    const hr = SHOP_LAYOUT.hrRoom;
    const frontZ = SHOP_LAYOUT.walls.frontZ;
    const rightWallX = SHOP_LAYOUT.walls.rightX;

    const isOutsideFront = pz > frontZ + 0.15;
    const isInRoyalPortalPlaza = px > rightWallX + 0.35 && pz >= 5.5 && pz <= 14.0;

    if (isInRoyalPortalPlaza) {
      // Dedicated eastern Royal Portal Plaza (south of HR Room, east of Hall 1)
      px = Math.max(rightWallX + 0.55, Math.min(27.6, px));
      pz = Math.max(5.6, Math.min(13.8, pz));
    } else if (isOutsideFront) {
      // Front village promenade & stone avenue leading straight east to the Royal Portal Plaza
      px = Math.max(hall2Open ? -10.2 : 4.4, Math.min(27.6, px));
      pz = Math.max(frontZ + 0.15, Math.min(13.8, pz));
    } else {
      const minAllowedX = hall2Open
        ? SHOP_LAYOUT.hall2.minX + 0.45
        : SHOP_LAYOUT.hall1.minX + 0.45;
      const inHrZ = pz >= hr.minZ + 0.35 && pz <= hr.maxZ - 0.35;
      const maxAllowedX = hrOpen && inHrZ
        ? hr.maxX - 0.55
        : SHOP_LAYOUT.hall1.maxX - 0.45;
      px = Math.max(minAllowedX, Math.min(maxAllowedX, px));
      pz = Math.max(SHOP_LAYOUT.hall1.minZ + 0.45, Math.min(13.8, pz));
    }
  } else {
    const minAllowedX = -12.42;
    const maxAllowedX = officeUnlocked ? 13.63 : 9.66;
    px = Math.max(minAllowedX, Math.min(maxAllowedX, px));
    pz = Math.max(-14.82, Math.min(11.88, pz));

    if (pz > 8.94) {
      px = Math.max(-10.8, Math.min(9.2, px));
    }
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
  stage1Completed?: boolean;
  activeWorldStage?: WorldStageId;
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
    stage1Completed = false,
    activeWorldStage = 'stage1',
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

  // 6. Outer Courtyard Royal Portal Gate (Stage 1 -> Stage 2 portal)
  if (tycoonMode && activeWorldStage !== 'stage2_market') {
    const dStand = distTo(GRAND_MARKET_GATE_STAND_SPOT.x, GRAND_MARKET_GATE_STAND_SPOT.z);
    const dCenter = distTo(ROYAL_PORTAL_ACTIVATION_CENTER.x, ROYAL_PORTAL_ACTIVATION_CENTER.z);
    const dGate = Math.min(dStand, dCenter);
    const inExteriorOrPlaza =
      playerZ >= SHOP_LAYOUT.walls.frontZ + 0.1 || playerX >= SHOP_LAYOUT.walls.rightX + 0.15;
    if (dGate <= 2.75 && inExteriorOrPlaza) {
      candidates.push({
        dist: dGate * 0.72,
        prompt: {
          zone: 'grand_market_gate',
          enabled: Boolean(stage1Completed),
        },
      });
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

/**
 * Lightweight 2D Circle-vs-AABB sliding collision push-out against an explicit obstacle list.
 * Used to keep walking customers and staff cleanly clear of racks, counters, tables, and factories.
 */
export function clampAgentCircleAgainstObstacles(
  x: number,
  z: number,
  radius: number,
  obstacles: ReadonlyArray<ObstacleBox>,
): Point2D {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const box = obstacles[i];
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

function isSegmentClearOfObstacles(
  a: Point2D,
  b: Point2D,
  obstacles: ReadonlyArray<ObstacleBox>,
  padding: number,
): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    if (segmentIntersectsBox(a, b, obstacles[i], padding)) {
      return false;
    }
  }
  return true;
}

/**
 * Lightweight 2D grid A* pathfinder with 8-directional movement, no diagonal corner-cutting,
 * and greedy line-of-sight string pulling. Keeps customers and staff routing smoothly around
 * display racks, counters, tables, and factories along open aisles.
 */
export function buildObstacleAwarePath(
  from: Point2D,
  to: Point2D,
  obstacles: ReadonlyArray<ObstacleBox>,
  options?: {
    agentRadius?: number;
    cellSize?: number;
    hall2Open?: boolean;
    officeUnlocked?: boolean;
  },
): Point2D[] {
  const distDirect = Math.hypot(to.x - from.x, to.z - from.z);
  if (distDirect < 0.08) {
    return [{ x: to.x, z: to.z }];
  }

  const radius = options?.agentRadius ?? 0.34;
  // Fast-path: straight line is already completely clear of obstacles
  if (isSegmentClearOfObstacles(from, to, obstacles, radius)) {
    return [{ x: to.x, z: to.z }];
  }

  const cellSize = options?.cellSize ?? 0.55;
  const minX = Math.min(
    options?.hall2Open ? SHOP_LAYOUT.hall2.minX - 0.8 : SHOP_LAYOUT.hall1.minX - 0.8,
    from.x - 1.2,
    to.x - 1.2,
  );
  const maxX = Math.max(
    SHOP_LAYOUT.hrRoom.maxX + 0.8,
    from.x + 1.2,
    to.x + 1.2,
  );
  const minZ = Math.min(SHOP_LAYOUT.hall1.minZ - 0.8, from.z - 1.2, to.z - 1.2);
  const maxZ = Math.max(12.2, from.z + 1.2, to.z + 1.2);

  const cols = Math.max(4, Math.ceil((maxX - minX) / cellSize));
  const rows = Math.max(4, Math.ceil((maxZ - minZ) / cellSize));
  const totalCells = cols * rows;
  if (totalCells > 16000) {
    return [{ x: to.x, z: to.z }];
  }

  const blocked = new Uint8Array(totalCells);
  const cellCenterX = (cx: number) => minX + (cx + 0.5) * cellSize;
  const cellCenterZ = (cz: number) => minZ + (cz + 0.5) * cellSize;

  for (let i = 0; i < obstacles.length; i++) {
    const b = obstacles[i];
    const cMinX = Math.max(0, Math.floor((b.minX - radius - minX) / cellSize));
    const cMaxX = Math.min(cols - 1, Math.floor((b.maxX + radius - minX) / cellSize));
    const cMinZ = Math.max(0, Math.floor((b.minZ - radius - minZ) / cellSize));
    const cMaxZ = Math.min(rows - 1, Math.floor((b.maxZ + radius - minZ) / cellSize));
    for (let cz = cMinZ; cz <= cMaxZ; cz++) {
      const pz = cellCenterZ(cz);
      if (pz < b.minZ - radius || pz > b.maxZ + radius) continue;
      const rowOff = cz * cols;
      for (let cx = cMinX; cx <= cMaxX; cx++) {
        const px = cellCenterX(cx);
        if (px >= b.minX - radius && px <= b.maxX + radius) {
          blocked[rowOff + cx] = 1;
        }
      }
    }
  }

  const clampCol = (x: number) => Math.max(0, Math.min(cols - 1, Math.floor((x - minX) / cellSize)));
  const clampRow = (z: number) => Math.max(0, Math.min(rows - 1, Math.floor((z - minZ) / cellSize)));

  const snapWalkable = (sx: number, sz: number): number => {
    const baseIdx = sz * cols + sx;
    if (!blocked[baseIdx]) return baseIdx;
    let bestIdx = baseIdx;
    let bestDistSq = Infinity;
    for (let r = 1; r <= 4; r++) {
      for (let dz = -r; dz <= r; dz++) {
        const nz = sz + dz;
        if (nz < 0 || nz >= rows) continue;
        for (let dx = -r; dx <= r; dx++) {
          const nx = sx + dx;
          if (nx < 0 || nx >= cols) continue;
          const idx = nz * cols + nx;
          if (!blocked[idx]) {
            const dSq = dx * dx + dz * dz;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestIdx = idx;
            }
          }
        }
      }
      if (bestDistSq < Infinity) return bestIdx;
    }
    blocked[baseIdx] = 0;
    return baseIdx;
  };

  const startIdx = snapWalkable(clampCol(from.x), clampRow(from.z));
  const goalIdx = snapWalkable(clampCol(to.x), clampRow(to.z));
  if (startIdx === goalIdx) {
    return [{ x: to.x, z: to.z }];
  }

  const goalX = goalIdx % cols;
  const goalZ = Math.floor(goalIdx / cols);

  const gScore = new Float32Array(totalCells);
  gScore.fill(Infinity);
  const fScore = new Float32Array(totalCells);
  fScore.fill(Infinity);
  const cameFrom = new Int32Array(totalCells);
  cameFrom.fill(-1);
  const closed = new Uint8Array(totalCells);
  const inOpen = new Uint8Array(totalCells);

  // Compact binary min-heap on open set
  const heap: number[] = [];
  const heapPush = (node: number) => {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (fScore[heap[parent]] <= fScore[heap[i]]) break;
      const tmp = heap[parent];
      heap[parent] = heap[i];
      heap[i] = tmp;
      i = parent;
    }
  };
  const heapPop = (): number => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      const len = heap.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < len && fScore[heap[l]] < fScore[heap[smallest]]) smallest = l;
        if (r < len && fScore[heap[r]] < fScore[heap[smallest]]) smallest = r;
        if (smallest === i) break;
        const tmp = heap[i];
        heap[i] = heap[smallest];
        heap[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  };

  const startX = startIdx % cols;
  const startZ = Math.floor(startIdx / cols);
  const octile = (x: number, z: number) => {
    const dx = Math.abs(x - goalX);
    const dz = Math.abs(z - goalZ);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = octile(startX, startZ);
  inOpen[startIdx] = 1;
  heapPush(startIdx);

  const dirs: ReadonlyArray<readonly [number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let found = false;
  let iterations = 0;
  const maxIterations = totalCells * 2;

  while (heap.length > 0 && iterations < maxIterations) {
    iterations++;
    const cur = heapPop();
    if (closed[cur]) continue;
    if (cur === goalIdx) {
      found = true;
      break;
    }
    closed[cur] = 1;

    const cx = cur % cols;
    const cz = Math.floor(cur / cols);
    const curG = gScore[cur];

    for (let d = 0; d < dirs.length; d++) {
      const [dx, dz, stepCost] = dirs[d];
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
      const nIdx = nz * cols + nx;
      if (closed[nIdx] || blocked[nIdx]) continue;
      // Forbid diagonal corner-cutting across obstacle corners
      if (dx !== 0 && dz !== 0) {
        if (blocked[cz * cols + nx] || blocked[nz * cols + cx]) continue;
      }
      const tentativeG = curG + stepCost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = cur;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + octile(nx, nz);
        if (!inOpen[nIdx]) {
          inOpen[nIdx] = 1;
        }
        heapPush(nIdx);
      }
    }
  }

  if (!found) {
    return [{ x: to.x, z: to.z }];
  }

  // Reconstruct path from start -> goal
  const rawPts: Point2D[] = [];
  let trace = goalIdx;
  while (trace !== -1) {
    const tx = trace % cols;
    const tz = Math.floor(trace / cols);
    rawPts.push({ x: cellCenterX(tx), z: cellCenterZ(tz) });
    trace = cameFrom[trace];
  }
  rawPts.reverse();
  rawPts[0] = { x: from.x, z: from.z };
  rawPts[rawPts.length - 1] = { x: to.x, z: to.z };

  // Greedy line-of-sight string pulling for crisp, natural aisle turns
  const smoothed: Point2D[] = [];
  const smoothPad = Math.max(0.28, radius * 0.96);
  let anchorIdx = 0;
  while (anchorIdx < rawPts.length - 1) {
    let farthest = anchorIdx + 1;
    for (let probe = rawPts.length - 1; probe > anchorIdx + 1; probe--) {
      if (isSegmentClearOfObstacles(rawPts[anchorIdx], rawPts[probe], obstacles, smoothPad)) {
        farthest = probe;
        break;
      }
    }
    smoothed.push(rawPts[farthest]);
    anchorIdx = farthest;
  }

  if (smoothed.length === 0) {
    return [{ x: to.x, z: to.z }];
  }
  smoothed[smoothed.length - 1] = { x: to.x, z: to.z };
  return smoothed;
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
  const minCustX = options.tycoonBuiltPads ? SHOP_LAYOUT.hall1.minX + 0.55 : -10.5;
  const maxCustX = options.tycoonBuiltPads
    ? hall2Open
      ? SHOP_LAYOUT.hall2.maxX - 0.55
      : SHOP_LAYOUT.hall1.maxX - 0.55
    : 8.0;
  const minCustZ = options.tycoonBuiltPads ? SHOP_LAYOUT.counters[1].bounds.maxZ + 0.45 : -6.2;

  const active = agents.filter(
    (a) =>
      !a.despawned &&
      a.z <= 7.4 &&
      a.z >= minCustZ &&
      a.x >= minCustX &&
      a.x <= maxCustX &&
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
        0.38,
        officeUnlocked,
        shopTier,
        hasWoodClearance,
        options.tycoonBuiltPads,
      );
      // Keep customers strictly in the clean Customer Hall front zone (never crossing behind counters)
      a.x = Math.max(minCustX, Math.min(maxCustX, resolved.x));
      a.z = Math.max(minCustZ, Math.min(7.4, resolved.z));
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
