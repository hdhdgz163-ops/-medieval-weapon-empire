import type { ShopSaveState } from './types';
import type { TycoonRackPadId, TycoonWeaponId } from './weaponCatalog';

export interface Vec2XZ {
  x: number;
  z: number;
}

export interface RectBoundsXZ {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type RackOrientation = 'wall_east' | 'wall_west' | 'wall_south' | 'center';

export interface StandaloneRackLayout {
  padId: TycoonRackPadId;
  weaponId: TycoonWeaponId;
  counterId: 1 | 2;
  /** 1 = primary wall-flush rack, 2 = secondary center-plaza rack */
  rackSlot: 1 | 2;
  /** 0..5 index within this hall */
  bayIndex: 0 | 1 | 2 | 3 | 4 | 5;
  orientation: RackOrientation;
  /** Y rotation of the 3D rack mesh in radians */
  rotY: number;
  /** Center X of this standalone display rack */
  x: number;
  /** Center Z of this standalone display rack */
  z: number;
  /** Local tabletop width (long axis of rack before rotation) */
  width: number;
  /** Local tabletop depth (short axis of rack before rotation) */
  depth: number;
  /** World-space solid collision footprint (accounts for orientation) */
  obstacle: RectBoundsXZ;
  /** World-space position where player/staff stand on the open side to restock */
  standSpot: Vec2XZ;
  /** World-space position where customers browse & pick up on the open side */
  customerFrontSpot: Vec2XZ;
  /** World-space position of the progressive unlock pad for this rack */
  padPos: Vec2XZ;
}

/** Back-compat alias kept for existing imports */
export type UnifiedCounterBayLayout = StandaloneRackLayout;

export interface StandaloneCashierLayout {
  id: 1 | 2;
  hall: 1 | 2;
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  bounds: RectBoundsXZ;
  /** Kept for back-compat; matches behind-cashier stand zone */
  unloadZone: RectBoundsXZ;
  cashierX: number;
  cashierZ: number;
  cashierPadPos: Vec2XZ;
  cashierStandSpot: Vec2XZ;
  cashPilePos: Vec2XZ;
  queueSlots: readonly Vec2XZ[];
  /** All 6 standalone display racks belonging to this hall (3 primary wall-flush + 3 center plaza) */
  bays: readonly StandaloneRackLayout[];
}

export type UnifiedCounterLayout = StandaloneCashierLayout;

export interface FactorySlotLayout {
  weaponId: TycoonWeaponId;
  hall: 1 | 2;
  factoryX: number;
  machineZ: number;
  collectionZ: number;
  padPos: Vec2XZ;
  pickupSpot: Vec2XZ;
  footprintScale: number;
  obstacle: RectBoundsXZ;
}

/**
 * Bumped to v4 for the 12-Rack Progression & Rebalance Overhaul:
 * - 6 racks in Hall 1 (Racks 1-3 flush against East & South walls; Racks 4-6 in center plaza)
 * - 6 racks in Hall 2 (mirroring Hall 1: Racks 1-3 flush against West & South walls; Racks 4-6 in center plaza)
 * - Real 3D evolving rack meshes (Lv.1 = 2 slots -> Lv.2 = 4 slots -> Lv.3 = 6 slots)
 * - All 12 racks start locked on New Game (Starter 100 + 50 gift = 150 gold -> Factory 50 -> Rack 1 75 -> Cashier 25)
 * - Strict Hall 1 completion gate before Hall 2 Expansion + HR Room Hall-1 lock (only Cashier #1 + Delivery #1)
 */
export const SHOP_LAYOUT_VERSION = 4 as const;

const COUNTER_Z = 0.4;
const COUNTER_DEPTH = 1.28;
const COUNTER_WIDTH = 2.45;
const COUNTER_MIN_Z = COUNTER_Z - COUNTER_DEPTH * 0.5; // -0.24
const COUNTER_MAX_Z = COUNTER_Z + COUNTER_DEPTH * 0.5; // +1.04
const CASHIER_STAND_Z = -1.02;

const FACTORY_MACHINE_Z = -8.45;
const FACTORY_COLLECTION_Z = -5.85;
const FACTORY_PAD_Z = -7.0;
const FACTORY_PICKUP_Z = -4.65;
const FACTORY_FOOTPRINT_SCALE = 0.78;

const RACK_WIDTH = 2.4;
const RACK_DEPTH = 1.08;

function makeFactorySlot(
  weaponId: TycoonWeaponId,
  hall: 1 | 2,
  factoryX: number,
): FactorySlotLayout {
  return {
    weaponId,
    hall,
    factoryX,
    machineZ: FACTORY_MACHINE_Z,
    collectionZ: FACTORY_COLLECTION_Z,
    padPos: { x: factoryX, z: FACTORY_PAD_Z },
    pickupSpot: { x: factoryX, z: FACTORY_PICKUP_Z },
    footprintScale: FACTORY_FOOTPRINT_SCALE,
    obstacle: {
      minX: factoryX - 1.02,
      maxX: factoryX + 1.02,
      minZ: FACTORY_MACHINE_Z - 0.92,
      maxZ: FACTORY_COLLECTION_Z + 0.58,
    },
  };
}

function makeStandaloneRack(
  padId: TycoonRackPadId,
  weaponId: TycoonWeaponId,
  counterId: 1 | 2,
  rackSlot: 1 | 2,
  bayIndex: 0 | 1 | 2 | 3 | 4 | 5,
  orientation: RackOrientation,
  x: number,
  z: number,
): StandaloneRackLayout {
  const halfLong = RACK_WIDTH * 0.5;
  const halfShort = RACK_DEPTH * 0.5;

  if (orientation === 'wall_east') {
    return {
      padId,
      weaponId,
      counterId,
      rackSlot,
      bayIndex,
      orientation,
      rotY: -Math.PI / 2,
      x,
      z,
      width: RACK_WIDTH,
      depth: RACK_DEPTH,
      obstacle: {
        minX: x - halfShort,
        maxX: x + halfShort,
        minZ: z - halfLong,
        maxZ: z + halfLong,
      },
      standSpot: { x: x - halfShort - 0.76, z: z - 0.44 },
      customerFrontSpot: { x: x - halfShort - 0.76, z: z + 0.44 },
      padPos: { x: x - 0.52, z },
    };
  }

  if (orientation === 'wall_west') {
    return {
      padId,
      weaponId,
      counterId,
      rackSlot,
      bayIndex,
      orientation,
      rotY: Math.PI / 2,
      x,
      z,
      width: RACK_WIDTH,
      depth: RACK_DEPTH,
      obstacle: {
        minX: x - halfShort,
        maxX: x + halfShort,
        minZ: z - halfLong,
        maxZ: z + halfLong,
      },
      standSpot: { x: x + halfShort + 0.76, z: z - 0.44 },
      customerFrontSpot: { x: x + halfShort + 0.76, z: z + 0.44 },
      padPos: { x: x + 0.52, z },
    };
  }

  if (orientation === 'wall_south') {
    return {
      padId,
      weaponId,
      counterId,
      rackSlot,
      bayIndex,
      orientation,
      rotY: Math.PI,
      x,
      z,
      width: RACK_WIDTH,
      depth: RACK_DEPTH,
      obstacle: {
        minX: x - halfLong,
        maxX: x + halfLong,
        minZ: z - halfShort,
        maxZ: z + halfShort,
      },
      standSpot: { x: x - 0.45, z: z - halfShort - 0.72 },
      customerFrontSpot: { x: x + 0.45, z: z - halfShort - 0.72 },
      padPos: { x, z: z - 0.32 },
    };
  }

  // Center plaza island rack (open on all sides: staff north, customers south)
  return {
    padId,
    weaponId,
    counterId,
    rackSlot,
    bayIndex,
    orientation: 'center',
    rotY: 0,
    x,
    z,
    width: RACK_WIDTH,
    depth: RACK_DEPTH,
    obstacle: {
      minX: x - halfLong,
      maxX: x + halfLong,
      minZ: z - halfShort,
      maxZ: z + halfShort,
    },
    standSpot: { x, z: z - halfShort - 0.72 },
    customerFrontSpot: { x, z: z + halfShort + 0.72 },
    padPos: { x, z },
  };
}

/**
 * SINGLE SOURCE OF TRUTH for the entire Medieval Weapon Empire shop floorplan.
 * Drives all walls, floor zones, HR Room Annex, compact back-wall factories,
 * standalone cashiers, 12 distributed display racks (6 Hall 1 + 6 Hall 2),
 * compact entrance door, straight customer queues, staff slots, camera bounds,
 * and Army Drive-Thru alignment.
 */
export const SHOP_LAYOUT = {
  version: SHOP_LAYOUT_VERSION,

  // Interior floor boundaries (1:1 world units)
  // Hall 1 (Starter Wing, Right): first 3 basic factories, Cashier #1, 6 warm-wood racks, HR Room
  hall1: {
    minX: 4.0,
    maxX: 19.0,
    minZ: -10.0,
    maxZ: 8.0,
    width: 15.0,
    depth: 18.0,
    centerX: 11.5,
    centerZ: -1.0,
  },
  // Hall 2 (Royal Expansion Wing, Left): 3 expansion factories, Cashier #2, 6 royal racks, Army Drive-Thru
  hall2: {
    minX: -11.0,
    maxX: 4.0,
    minZ: -10.0,
    maxZ: 8.0,
    width: 15.0,
    depth: 18.0,
    centerX: -3.5,
    centerZ: -1.0,
  },
  expandedBounds: {
    minX: -11.0,
    maxX: 19.0,
    minZ: -10.0,
    maxZ: 8.0,
  } as RectBoundsXZ,

  // Restored HR Room Annex cleanly integrated on the East wall of Starter Wing (Hall 1)
  hrRoom: {
    minX: 19.2,
    maxX: 23.4,
    minZ: -6.8,
    maxZ: 0.2,
    width: 4.2,
    depth: 7.0,
    centerX: 21.3,
    centerZ: -3.3,
    doorMinZ: -4.4,
    doorMaxZ: -2.2,
    doorCenterZ: -3.3,
    doorWallX: 19.2,
    insideStandSpot: { x: 20.6, z: -3.3 } as Vec2XZ,
    deskPos: { x: 22.1, z: -4.8 } as Vec2XZ,
    triggerSpot: { x: 18.1, z: -3.3 } as Vec2XZ,
  },

  // Two-zone floor seam (Work & Production tiled back half vs. Customer sandy front half)
  floorZones: {
    dividerZ: COUNTER_Z,
    workMinZ: -10.0,
    workMaxZ: COUNTER_Z,
    customerMinZ: COUNTER_Z,
    customerMaxZ: 8.0,
    colors: {
      workTileBase: '#F3EFE9',
      workTileGrid: 'rgba(178, 166, 150, 0.24)',
      workTileDot: 'rgba(210, 174, 146, 0.42)',
      customerFloor: '#F1D6B5',
      customerFloorSubtle: '#ECCEA9',
      exteriorGrass: '#72B452',
      exteriorGrassLight: '#7EC05C',
      wallIvory: 0xf7f3ec,
      wallBaseTrim: 0xe7dfd2,
      wallTopTrimOak: 0x8b5a2b,
      wallTopTrimGold: 0xc99a3b,
    },
  },

  walls: {
    thickness: 0.42,
    backHeight: 3.1,
    sideHeight: 3.1,
    frontParapetHeight: 0.86,
    backZ: -10.2,
    frontZ: 8.2,
    leftX: -11.2,
    dividingX: 4.0,
    rightX: 19.2,
  },

  // Compact Main Entrance Door placed directly beside the golden divider (X = 4.0)
  // with a clear 0.85m margin completely inside Starter Wing (Hall 1, X in [4.85, 7.05])
  entrance: {
    centerX: 5.95,
    doorZ: 8.2,
    openingMinX: 4.85,
    openingMaxX: 7.05,
    openingWidth: 2.2,
    outsideSpawn: { x: 5.95, z: 11.4 } as Vec2XZ,
    foyerInside: { x: 5.95, z: 6.45 } as Vec2XZ,
    exitLeft: { x: -4.5, z: 12.2 } as Vec2XZ,
    exitRight: { x: 16.5, z: 12.2 } as Vec2XZ,
  },

  // Player spawns cleanly in the open breathing aisle of Starter Wing (Hall 1)
  playerSpawn: { x: 11.4, z: -2.4 } as Vec2XZ,

  // Wide unobstructed Breathing Room aisle between back-wall factories and cashiers/plaza
  breathingAisle: {
    minZ: -5.1,
    maxZ: -0.4,
    centerZ: -2.75,
  },

  // Compact 6 Back-Wall Factories:
  // Starter 3 in Hall 1 (Left -> Right): Wooden Sword -> Iron Sword -> Shield Press
  // Expansion 3 in Hall 2 (Right -> Left from Hall 1 divider): Spear Forge -> Bow Workshop -> Arcane Reactor
  factories: {
    woodenSword: makeFactorySlot('woodenSword', 1, 7.4),
    ironSword: makeFactorySlot('ironSword', 1, 11.4),
    knightShield: makeFactorySlot('knightShield', 1, 15.4),
    battleAxe: makeFactorySlot('battleAxe', 2, 0.4),
    royalBow: makeFactorySlot('royalBow', 2, -3.6),
    arcaneStaff: makeFactorySlot('arcaneStaff', 2, -7.6),
  } as Record<TycoonWeaponId, FactorySlotLayout>,

  // Two Standalone Cashiers (green felt + oak frame, ZERO floor circles)
  // + 12 Distributed Display Racks (6 in Hall 1 + 6 in Hall 2)
  counters: {
    1: {
      id: 1 as const,
      hall: 1 as const,
      centerX: 15.6,
      centerZ: COUNTER_Z,
      width: COUNTER_WIDTH,
      depth: COUNTER_DEPTH,
      bounds: {
        minX: 15.6 - COUNTER_WIDTH * 0.5,
        maxX: 15.6 + COUNTER_WIDTH * 0.5,
        minZ: COUNTER_MIN_Z,
        maxZ: COUNTER_MAX_Z,
      },
      unloadZone: {
        minX: 14.2,
        maxX: 17.0,
        minZ: -2.1,
        maxZ: COUNTER_MIN_Z + 0.15,
      },
      cashierX: 15.6,
      cashierZ: COUNTER_Z,
      cashierPadPos: { x: 15.6, z: CASHIER_STAND_Z },
      cashierStandSpot: { x: 15.6, z: CASHIER_STAND_Z },
      cashPilePos: { x: 17.7, z: -0.45 },
      queueSlots: [
        { x: 15.6, z: 1.92 },
        { x: 15.6, z: 2.84 },
        { x: 15.6, z: 3.76 },
        { x: 15.6, z: 4.68 },
        { x: 15.6, z: 5.6 },
      ],
      // 6 Unified Workshop Racks in Hall 1 (2 per factory, Left-to-Right matching factories):
      // Row 1 (North Plaza Z = 2.55, facing factories): Wooden Sword #1 -> Iron Sword #1
      // Row 2 (South Wall Z = 7.25, leaving 3.6m promenade & open Entrance Foyer): Wooden Sword #2 -> Iron Sword #2
      // East Wall Pair (X = 18.28, wide clear of Cashier #1 queue at X = 15.6): Knight Shield #1 & #2
      bays: [
        makeStandaloneRack('rack_wooden_sword', 'woodenSword', 1, 1, 0, 'center', 7.2, 2.55),
        makeStandaloneRack('rack_iron_sword', 'ironSword', 1, 1, 1, 'center', 11.4, 2.55),
        makeStandaloneRack('rack_knight_shield', 'knightShield', 1, 1, 2, 'wall_east', 18.28, 2.65),
        makeStandaloneRack('rack_wooden_sword_2', 'woodenSword', 1, 2, 3, 'wall_south', 9.0, 7.25),
        makeStandaloneRack('rack_iron_sword_2', 'ironSword', 1, 2, 4, 'wall_south', 12.6, 7.25),
        makeStandaloneRack('rack_knight_shield_2', 'knightShield', 1, 2, 5, 'wall_east', 18.28, 6.25),
      ],
    } satisfies StandaloneCashierLayout,

    2: {
      id: 2 as const,
      hall: 2 as const,
      centerX: -6.8,
      centerZ: COUNTER_Z,
      width: COUNTER_WIDTH,
      depth: COUNTER_DEPTH,
      bounds: {
        minX: -6.8 - COUNTER_WIDTH * 0.5,
        maxX: -6.8 + COUNTER_WIDTH * 0.5,
        minZ: COUNTER_MIN_Z,
        maxZ: COUNTER_MAX_Z,
      },
      unloadZone: {
        minX: -8.2,
        maxX: -5.4,
        minZ: -2.1,
        maxZ: COUNTER_MIN_Z + 0.15,
      },
      cashierX: -6.8,
      cashierZ: COUNTER_Z,
      cashierPadPos: { x: -6.8, z: CASHIER_STAND_Z },
      cashierStandSpot: { x: -6.8, z: CASHIER_STAND_Z },
      cashPilePos: { x: -4.65, z: -0.45 },
      queueSlots: [
        { x: -6.8, z: 1.92 },
        { x: -6.8, z: 2.84 },
        { x: -6.8, z: 3.76 },
        { x: -6.8, z: 4.68 },
        { x: -6.8, z: 5.6 },
      ],
      // 6 Unified Royal Stone & Gold Racks in Hall 2 (2 per factory, strict Right-to-Left mirror of Hall 1):
      // Row 1 (North Plaza Z = 2.55, facing factories): Royal Spear #1 -> Royal Bow #1
      // Row 2 (South Wall Z = 7.25, directly paired across 3.6m promenade): Royal Spear #2 -> Royal Bow #2
      // West Wall Pair (X = -10.28, wide clear of Cashier #2 queue at X = -6.8 & Army Drive-Thru): Arcane Staff #1 & #2
      bays: [
        makeStandaloneRack('rack_battle_axe', 'battleAxe', 2, 1, 0, 'center', 1.4, 2.55),
        makeStandaloneRack('rack_royal_bow', 'royalBow', 2, 1, 1, 'center', -2.8, 2.55),
        makeStandaloneRack('rack_arcane_staff', 'arcaneStaff', 2, 1, 2, 'wall_west', -10.28, 2.65),
        makeStandaloneRack('rack_battle_axe_2', 'battleAxe', 2, 2, 3, 'wall_south', 1.4, 7.25),
        makeStandaloneRack('rack_royal_bow_2', 'royalBow', 2, 2, 4, 'wall_south', -2.8, 7.25),
        makeStandaloneRack('rack_arcane_staff_2', 'arcaneStaff', 2, 2, 5, 'wall_west', -10.28, 6.25),
      ],
    } satisfies StandaloneCashierLayout,
  },

  // Utility Unlock Pads (HR Room Doorway on East wall + Hall 2 Left Expansion on Dividing wall)
  pads: {
    hrRoom: { x: 18.0, z: -3.3 } as Vec2XZ,
    hall2Expansion: { x: 5.45, z: -2.6 } as Vec2XZ,
  },

  // Staff Idle & Staging Slots cleanly parked in Hall 1's open breathing corridor
  staffSlots: {
    workerIdle: [
      { x: 8.6, z: -2.8 },
      { x: 10.6, z: -2.8 },
      { x: 12.6, z: -2.8 },
      { x: 14.4, z: -2.8 },
    ] as readonly Vec2XZ[],
    treasurerIdle: { x: 17.4, z: -2.0 } as Vec2XZ,
    factoryPickupOffsets: [
      { x: -0.55, z: 0.0 },
      { x: 0.55, z: 0.0 },
      { x: -0.55, z: 0.85 },
      { x: 0.55, z: 0.85 },
    ] as readonly Vec2XZ[],
    rackDropOffsets: [
      { x: -0.55, z: 0.0 },
      { x: 0.55, z: 0.0 },
      { x: -0.55, z: -0.82 },
      { x: 0.55, z: -0.82 },
    ] as readonly Vec2XZ[],
  },

  // Army Drive-Thru aligned cleanly along the LEFT exterior wall of Hall 2 (X = -11.2)
  // Unchanged so armyDriveThruSystem.ts continues working 100% untouched!
  armyDriveThru: {
    windowCenter: { x: -11.2, z: -2.2 } as Vec2XZ,
    roadX: -14.2,
    counterPos: { x: -10.25, z: -2.2 } as Vec2XZ,
    cashierStandSpot: { x: -9.3, z: -2.2 } as Vec2XZ,
    supplyRackPos: { x: -10.05, z: -5.2 } as Vec2XZ,
    supplyRackStandSpot: { x: -8.9, z: -5.2 } as Vec2XZ,
    cashPilePos: { x: -9.6, z: -0.15 } as Vec2XZ,
    padPos: { x: -9.35, z: -2.2 } as Vec2XZ,
    cartSpawnZ: -29.0,
    cartWindowZ: -2.2,
    cartExitZ: 15.0,
    cartQueueZ: [-2.2, -11.6, -21.0] as readonly [number, number, number],
  },

  // Fixed Isometric Camera Configuration (manual zoom & rotation disabled)
  camera: {
    isoOffset: { x: 8.2, y: 19.8, z: 15.8 } as const,
    eyeY: 0.85,
    followSmoothRate: 11.5,
    /** Camera target bounds so the outer map void is never shown while framing the Royal Portal Plaza */
    boundsHall1: {
      minX: 8.4,
      maxX: 23.4,
      minZ: -5.2,
      maxZ: 10.2,
    } as RectBoundsXZ,
    boundsHall2: {
      minX: -6.2,
      maxX: 23.4,
      minZ: -5.2,
      maxZ: 10.2,
    } as RectBoundsXZ,
    driveThruMinX: -11.4,
  },
} as const;

export function getAllStandaloneRackLayouts(): StandaloneRackLayout[] {
  return [...SHOP_LAYOUT.counters[1].bays, ...SHOP_LAYOUT.counters[2].bays];
}

export function getStandaloneRackLayoutsForWeapon(
  weaponId: TycoonWeaponId,
): StandaloneRackLayout[] {
  return getAllStandaloneRackLayouts().filter((b) => b.weaponId === weaponId);
}

export function getStandaloneRackLayoutByPadId(
  padId: TycoonRackPadId,
): StandaloneRackLayout | undefined {
  return getAllStandaloneRackLayouts().find((b) => b.padId === padId);
}

/**
 * Returns the primary (rackSlot === 1) layout for a weapon (or secondary if rackSlot === 2).
 */
export function getUnifiedCounterBayLayout(
  weaponId: TycoonWeaponId,
  rackSlot: 1 | 2 = 1,
): StandaloneRackLayout {
  for (const counterId of [1, 2] as const) {
    const found = SHOP_LAYOUT.counters[counterId].bays.find(
      (b) => b.weaponId === weaponId && b.rackSlot === rackSlot,
    );
    if (found) return found;
  }
  return SHOP_LAYOUT.counters[1].bays[0];
}

export function getUnifiedCounterForWeapon(weaponId: TycoonWeaponId): 1 | 2 {
  return getUnifiedCounterBayLayout(weaponId, 1).counterId;
}

export function isPointInRectXZ(x: number, z: number, rect: RectBoundsXZ, pad = 0): boolean {
  return (
    x >= rect.minX - pad &&
    x <= rect.maxX + pad &&
    z >= rect.minZ - pad &&
    z <= rect.maxZ + pad
  );
}

/**
 * Checks whether a point is within smart auto-unload proximity of any standalone display rack.
 */
export function getUnifiedCounterUnloadZoneAt(x: number, z: number, pad = 0.25): 1 | 2 | null {
  for (const counterId of [1, 2] as const) {
    for (const rack of SHOP_LAYOUT.counters[counterId].bays) {
      if (isPointInRectXZ(x, z, rack.obstacle, 0.95 + pad)) {
        return counterId;
      }
    }
  }
  return null;
}

/**
 * Finds the closest matching standalone display rack (across all 12 racks) within auto-unload range.
 */
export function getStandaloneRackAt(
  x: number,
  z: number,
  radius = 1.95,
): StandaloneRackLayout | null {
  let best: StandaloneRackLayout | null = null;
  let bestDist = Infinity;
  for (const counterId of [1, 2] as const) {
    for (const rack of SHOP_LAYOUT.counters[counterId].bays) {
      const dCenter = Math.hypot(x - rack.x, z - rack.z);
      const dStand = Math.hypot(x - rack.standSpot.x, z - rack.standSpot.z);
      const dFront = Math.hypot(x - rack.customerFrontSpot.x, z - rack.customerFrontSpot.z);
      const d = Math.min(dCenter, dStand, dFront);
      if (d <= radius && d < bestDist) {
        bestDist = d;
        best = rack;
      }
    }
  }
  return best;
}

/**
 * Clamps the fixed isometric camera target inside the active shop wing so the player
 * always sees a crisp, framed view of the shop without exposing outer map void.
 */
export function clampCameraTargetToShopBounds(
  targetX: number,
  targetZ: number,
  options: { hall2Open: boolean; armyDriveThruOpen: boolean },
): Vec2XZ {
  const base = options.hall2Open
    ? SHOP_LAYOUT.camera.boundsHall2
    : SHOP_LAYOUT.camera.boundsHall1;
  const minX =
    options.hall2Open && options.armyDriveThruOpen
      ? Math.min(base.minX, SHOP_LAYOUT.camera.driveThruMinX)
      : base.minX;
  return {
    x: Math.max(minX, Math.min(base.maxX, targetX)),
    z: Math.max(base.minZ, Math.min(base.maxZ, targetZ)),
  };
}

/**
 * Migrates any saved game state onto the current unified shop layout (`SHOP_LAYOUT_VERSION`).
 * Preserves 100% of player progress (gold, level, XP, unlocks, factories, rack levels,
 * employees, and Army Drive-Thru Military Banner reputation), while resetting stale
 * coordinates (`playerPos`, transient carts' stale posZ) so the player spawns cleanly
 * inside Starter Wing Hall 1 with zero stuck positions.
 */
export function migrateSaveToUnifiedLayout(state: ShopSaveState): boolean {
  const rec = state as ShopSaveState & { layoutVersion?: number };
  const currentVersion = rec.layoutVersion ?? 1;
  const needsMigration = currentVersion < SHOP_LAYOUT_VERSION;

  const hall2Open = Boolean(state.tycoon?.builtPads?.hall_2_expansion);
  const validBounds = hall2Open ? SHOP_LAYOUT.expandedBounds : SHOP_LAYOUT.hall1;
  const px = state.playerPos?.x ?? NaN;
  const pz = state.playerPos?.z ?? NaN;
  const inValidInterior =
    px >= validBounds.minX + 0.6 &&
    px <= validBounds.maxX - 0.6 &&
    pz >= validBounds.minZ + 0.6 &&
    pz <= validBounds.maxZ - 0.6;
  const inValidExteriorPromenade =
    px >= validBounds.minX + 0.4 &&
    px <= 27.6 &&
    pz >= SHOP_LAYOUT.walls.frontZ + 0.1 &&
    pz <= 13.8;
  const inValidPortalPlaza =
    px >= SHOP_LAYOUT.walls.rightX + 0.35 &&
    px <= 27.6 &&
    pz >= 5.6 &&
    pz <= 13.8;
  const outOfBounds =
    !Number.isFinite(px) ||
    !Number.isFinite(pz) ||
    (!inValidInterior && !inValidExteriorPromenade && !inValidPortalPlaza);

  // Ensure player never spawns embedded inside either standalone cashier or any of the 12 display racks
  let insideFurniture =
    isPointInRectXZ(px, pz, SHOP_LAYOUT.counters[1].bounds, 0.35) ||
    isPointInRectXZ(px, pz, SHOP_LAYOUT.counters[2].bounds, 0.35);
  if (!insideFurniture) {
    for (const counterId of [1, 2] as const) {
      for (const rack of SHOP_LAYOUT.counters[counterId].bays) {
        if (isPointInRectXZ(px, pz, rack.obstacle, 0.35)) {
          insideFurniture = true;
          break;
        }
      }
    }
  }

  if (needsMigration || outOfBounds || insideFurniture) {
    state.playerPos = {
      x: SHOP_LAYOUT.playerSpawn.x,
      z: SHOP_LAYOUT.playerSpawn.z,
      rotY: 0,
    };
  }

  // Migrate legacy extra_rack_hall_1 / extra_rack_hall_2 unlocks onto the new 12-rack secondary slots
  // so existing players lose zero purchased capacity when upgrading from v1/v2/v3 -> v4.
  if (needsMigration && state.tycoon?.builtPads) {
    const pads = state.tycoon.builtPads as Record<string, boolean>;
    if (pads.extra_rack_hall_1) {
      if (pads.rack_wooden_sword) pads.rack_wooden_sword_2 = true;
      pads.extra_rack_hall_1 = false;
    }
    if (pads.extra_rack_hall_2) {
      if (pads.rack_battle_axe) pads.rack_battle_axe_2 = true;
      pads.extra_rack_hall_2 = false;
    }
  }

  // Clamp any saved Army Drive-Thru cart positions to the road range while preserving progress/reputation
  const ad = state.tycoon?.armyDriveThru;
  if (needsMigration && ad && Array.isArray(ad.carts)) {
    for (const cart of ad.carts) {
      if (!cart) continue;
      if (cart.phase === 'waiting' && cart.queueIndex === 0) {
        cart.posZ = SHOP_LAYOUT.armyDriveThru.cartWindowZ;
      } else if (cart.queueIndex >= 0 && cart.queueIndex < SHOP_LAYOUT.armyDriveThru.cartQueueZ.length) {
        cart.posZ = SHOP_LAYOUT.armyDriveThru.cartQueueZ[cart.queueIndex];
      }
    }
  }

  rec.layoutVersion = SHOP_LAYOUT_VERSION;
  return needsMigration;
}
