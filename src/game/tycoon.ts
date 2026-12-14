import { ShopSaveState, WeaponId, WorldStageId } from './types';
import {
  CASHIER_2_COST,
  CASHIER_2_PAD_POS,
  HALL_1_EXPANSION_REQUIRED_FACTORY_LEVEL,
  HALL_1_EXPANSION_REQUIRED_RACK_LEVEL,
  HALL_1_WEAPONS,
  HALL_2_EXPANSION_COST,
  HALL_2_EXPANSION_PAD_POS,
  HALL_2_UNLOCK_LEVEL,
  TYCOON_WEAPON_ORDER,
  TycoonFactoryPadId,
  TycoonRackPadId,
  TycoonWeaponId,
  WEAPON_CATALOG,
  getWeaponFactoryLevelStats,
  getWeaponIdForFactoryPad,
} from './weaponCatalog';

import {
  ARMY_CASHIER_HIRE_COST,
  ARMY_CASHIER_UNLOCK_LEVEL,
  ARMY_DRIVE_THRU_COST,
  ARMY_DRIVE_THRU_PAD_POS,
  ArmyDriveThruState,
  createInitialArmyDriveThruState,
  createInitialExtraDisplayShelvesState,
  ensureArmyDriveThruState,
  ensureExtraDisplayShelvesState,
  EXTRA_RACK_HALL1_COST,
  EXTRA_RACK_HALL1_STAND_SPOT,
  EXTRA_RACK_HALL2_COST,
  EXTRA_RACK_HALL2_STAND_SPOT,
  ExtraDisplayShelvesState,
} from './armyDriveThru';
import {
  createInitialGrandMarketWorldState,
  GRAND_MARKET_STREET_SPAWN_LOCAL,
  GrandMarketWorldState,
  sanitizeGrandMarketWorldState,
} from './grandMarketWorld';
import {
  getUnifiedCounterBayLayout,
  SHOP_LAYOUT,
  SHOP_LAYOUT_VERSION,
  migrateSaveToUnifiedLayout,
} from './shopLayoutConfig';

export type TycoonPadId =
  | TycoonFactoryPadId
  | TycoonRackPadId
  | 'checkout_counter'
  | 'hr_room'
  | 'hall_2_expansion'
  | 'checkout_counter_2'
  | 'extra_rack_hall_1'
  | 'extra_rack_hall_2'
  | 'army_drive_thru';

export type CarryLevel = 1 | 2 | 3 | 4;
export type FactoryLevel = 1 | 2 | 3 | 4 | 5;
export type RackLevel = 1 | 2 | 3;
export type PlayerSpeedUpgradeLevel = 0 | 1 | 2 | 3;
export type EmployeeId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type EmployeeUpgradeLevel = 0 | 1 | 2;

export const MAX_PLAYER_SPEED_UPGRADE_LEVEL = 3 as const;
export const MAX_EMPLOYEE_UPGRADE_LEVEL = 2 as const;
export const PLAYER_ENDGAME_SPEED_UNLOCK_LEVEL = 48 as const;
/** Legacy Lv.45 lock removed: Employee Speed upgrades unlock immediately upon hire */
export const EMPLOYEE_ENDGAME_SPEED_UNLOCK_LEVEL = 1 as const;

export const RACK_CAPACITY_BY_LEVEL: Record<RackLevel, number> = {
  1: 2,
  2: 4,
  3: 6,
};

/** Right-side belt in a Mechanically Upgraded Dual-Line factory runs 28% faster than Level 5 base speed (within 25%–30%) */
export const MECHANICAL_LANE2_SPEED_MULTIPLIER = 1.28;
/** Duration (in seconds) of the visual belt glide embedded inside each weapon's exact productionSeconds cycle */
export const FACTORY_CONVEYOR_DURATION_SEC = 0.72;

export interface FactoryLevelStats {
  level: FactoryLevel;
  requiredPlayerLevel: number;
  buildOrUpgradeCost: number; // cost to unlock/reach this level
  productionSeconds: number;
  bufferCapacity: number;
  upgradeCost: number; // cost to upgrade FROM this level to next (0 for level 5 MAX)
  nextRequiredPlayerLevel: number; // required player level for next upgrade
  labelAr: string;
  labelEn: string;
}

export interface TycoonPadDef {
  id: TycoonPadId;
  cost: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  titleAr: string;
  titleEn: string;
  prerequisitePad?: TycoonPadId;
  prerequisitePads?: TycoonPadId[];
  requiredPlayerLevel?: number;
  weaponId?: TycoonWeaponId;
  hall?: 1 | 2;
  isExpansion?: boolean;
}

export interface TycoonFactoryInstance {
  id: TycoonFactoryPadId;
  weaponId: TycoonWeaponId;
  built: boolean;
  level: FactoryLevel;
  elapsed: number;
  conveyorProgress: number; // 0..1 while a finished weapon glides along Lane 1 (or single center belt)
  conveyorActive: boolean;
  readyCount: number; // weapons waiting at the collection point
  /** Mechanical Dual-Line upgrade (unlocked ONLY at Lv.5) */
  mechanicalDual?: boolean;
  /** Independent timer & belt state for the faster right-side conveyor (Lane 2) */
  lane2Elapsed?: number;
  lane2ConveyorActive?: boolean;
  lane2ConveyorProgress?: number;
}

export interface EmployeeHireDef {
  id: EmployeeId;
  name: string;
  unlockLevel: number;
  hireCost: number;
  requiredPad?: TycoonPadId;
}

export interface EmployeeUpgradeStats {
  upgradeLevel: EmployeeUpgradeLevel;
  speed: number;
  carry: number;
}

export type EmployeeUpgradeTrack = 'speed' | 'carry';

export interface EmployeeInstanceState {
  id: EmployeeId;
  hired: boolean;
  speedLevel?: EmployeeUpgradeLevel; // 0..10 independent Speed track
  carryLevel?: EmployeeUpgradeLevel; // 0..10 independent Carry Capacity track
  upgrades: EmployeeUpgradeLevel; // 0..10 synced (max of speedLevel, carryLevel) for legacy compatibility
}

export interface PlayerSpeedUpgradeDef {
  upgradeLevel: PlayerSpeedUpgradeLevel;
  speed: number;
  cost: number; // cost to purchase this upgrade level (0 for level 0 start)
  requiredPlayerLevel: number;
}

export interface PlayerCarryTierDef {
  level: CarryLevel;
  upgradeNumber: 0 | 1 | 2 | 3;
  capacity: number;
  requiredPlayerLevel: number;
  cost: number; // cost to reach this tier (0 for level 1 start)
}

export type TycoonXpGrantedFlags = Partial<Record<TycoonPadId, boolean>>;

export interface TycoonSaveExtension {
  tycoonModeInitialized: boolean;
  starterBonusClaimed: boolean;
  builtPads: Record<TycoonPadId, boolean>;
  factory: TycoonFactoryInstance;
  factories?: Record<TycoonWeaponId, TycoonFactoryInstance>;
  /** Per-weapon Display Rack capacity level (1 -> 2 slots, 2 -> 4 slots, 3 -> 6 slots) */
  rackLevels?: Record<TycoonWeaponId, RackLevel>;
  playerXp: number;
  playerLevel: number;
  xpGrantedFlags: TycoonXpGrantedFlags;
  playerCarryLevel: CarryLevel;
  playerSpeedLevel: PlayerSpeedUpgradeLevel;
  stockerCarryLevel: CarryLevel; // kept for legacy save compatibility
  employees: Record<EmployeeId, EmployeeInstanceState>;
  cashPileGold: number;
  cashPile2Gold?: number;
  armyDriveThru?: ArmyDriveThruState;
  extraShelves?: ExtraDisplayShelvesState;
  lastDailyLoginDate: string | null; // YYYY-MM-DD
  dailyStreak: number;
  lastActiveTimestampMs: number;
  pendingOfflineGold: number;
  pendingOfflineSeconds: number;
  /** World 1 Stage 1 completion & World Map travel state (backward-compatible) */
  world1Stage1Completed?: boolean;
  world1CoronationShown?: boolean;
  world1MapBadgeDismissed?: boolean;
  activeWorldStage?: WorldStageId;
  grandMarketVisited?: boolean;
  stage2PlayerPos?: { x: number; z: number; rotY: number };
  /** Modular Grand Market world state (shops, 3-factory Shop 1, cinematic/quest flags) */
  grandMarket?: GrandMarketWorldState;
  /** Temporary Sandbox/Test Boost backup storing ONLY pre-boost gold & player level/XP */
  sandboxBoostBackup?: SandboxBoostBackup;
}

export interface SandboxBoostBackup {
  gold: number;
  playerXp: number;
  playerLevel: number;
}

// ============================================================================
// SECTION 2: GAME START & INITIAL BUILD PRICES (100 BASE + 50 BONUS = 150)
// ============================================================================
export const TYCOON_INITIAL_GOLD = 100;
export const TYCOON_FIRST_LOGIN_BONUS = 50;
export const TYCOON_DAILY_LOGIN_REWARD = 75;
export const TYCOON_FIRST_FACTORY_COST = WEAPON_CATALOG.woodenSword.factoryPadCost;

export const TYCOON_STORE_EXPANSION_FACTOR = 1.2; // +20% physical 3D store expansion

function getRackPadFootprint(
  weaponId: TycoonWeaponId,
  rackSlot: 1 | 2,
): { width: number; depth: number } {
  const bay = getUnifiedCounterBayLayout(weaponId, rackSlot);
  if (bay.orientation === 'wall_east' || bay.orientation === 'wall_west') {
    return { width: 1.45, depth: 2.2 };
  }
  return { width: 2.15, depth: 1.35 };
}

export const TYCOON_BUILD_PADS: Record<TycoonPadId, TycoonPadDef> = {
  factory_wooden_sword: {
    id: 'factory_wooden_sword',
    cost: WEAPON_CATALOG.woodenSword.factoryPadCost, // 50 gold
    x: WEAPON_CATALOG.woodenSword.factoryPadPos.x,
    z: WEAPON_CATALOG.woodenSword.factoryPadPos.z,
    width: 2.35,
    depth: 1.85,
    titleAr: 'مصنع السيوف الخشبية',
    titleEn: 'Wooden Sword Factory',
    weaponId: 'woodenSword',
    hall: 1,
  },
  rack_wooden_sword: {
    id: 'rack_wooden_sword',
    cost: WEAPON_CATALOG.woodenSword.rackPadCost, // 75 gold
    x: WEAPON_CATALOG.woodenSword.rackPadPos.x,
    z: WEAPON_CATALOG.woodenSword.rackPadPos.z,
    ...getRackPadFootprint('woodenSword', 1),
    titleAr: 'رف السيوف الخشبية (1)',
    titleEn: 'Wooden Sword Rack #1',
    prerequisitePad: 'factory_wooden_sword',
    weaponId: 'woodenSword',
    hall: 1,
  },
  checkout_counter: {
    id: 'checkout_counter',
    cost: 25, // 150 - 50 - 75 = 25 gold left -> zero soft-lock!
    x: SHOP_LAYOUT.counters[1].cashierPadPos.x,
    z: SHOP_LAYOUT.counters[1].cashierPadPos.z,
    width: 2.05,
    depth: 1.5,
    titleAr: 'طاولة الكاشير #1',
    titleEn: 'Checkout Counter #1',
    prerequisitePad: 'rack_wooden_sword',
    hall: 1,
  },
  hr_room: {
    id: 'hr_room',
    cost: 150,
    x: SHOP_LAYOUT.pads.hrRoom.x,
    z: SHOP_LAYOUT.pads.hrRoom.z,
    width: 2.1,
    depth: 1.75,
    titleAr: 'غرفة الموظفين',
    titleEn: 'HR Room',
    prerequisitePad: 'checkout_counter',
    hall: 1,
  },
  factory_iron_sword: {
    id: 'factory_iron_sword',
    cost: WEAPON_CATALOG.ironSword.factoryPadCost,
    x: WEAPON_CATALOG.ironSword.factoryPadPos.x,
    z: WEAPON_CATALOG.ironSword.factoryPadPos.z,
    width: 2.35,
    depth: 1.85,
    titleAr: 'مصنع السيوف الحديدية',
    titleEn: 'Iron Sword Forge',
    prerequisitePads: ['factory_wooden_sword', 'rack_wooden_sword', 'checkout_counter'],
    requiredPlayerLevel: WEAPON_CATALOG.ironSword.unlockLevel,
    weaponId: 'ironSword',
    hall: 1,
  },
  rack_iron_sword: {
    id: 'rack_iron_sword',
    cost: WEAPON_CATALOG.ironSword.rackPadCost,
    x: WEAPON_CATALOG.ironSword.rackPadPos.x,
    z: WEAPON_CATALOG.ironSword.rackPadPos.z,
    ...getRackPadFootprint('ironSword', 1),
    titleAr: 'رف السيوف الحديدية (1)',
    titleEn: 'Iron Sword Rack #1',
    prerequisitePad: 'factory_iron_sword',
    requiredPlayerLevel: WEAPON_CATALOG.ironSword.unlockLevel,
    weaponId: 'ironSword',
    hall: 1,
  },
  factory_knight_shield: {
    id: 'factory_knight_shield',
    cost: WEAPON_CATALOG.knightShield.factoryPadCost,
    x: WEAPON_CATALOG.knightShield.factoryPadPos.x,
    z: WEAPON_CATALOG.knightShield.factoryPadPos.z,
    width: 2.35,
    depth: 1.85,
    titleAr: 'مكبس دروع الفرسان',
    titleEn: 'Knight Shield Press',
    prerequisitePads: ['factory_iron_sword', 'rack_iron_sword'],
    requiredPlayerLevel: WEAPON_CATALOG.knightShield.unlockLevel,
    weaponId: 'knightShield',
    hall: 1,
  },
  rack_knight_shield: {
    id: 'rack_knight_shield',
    cost: WEAPON_CATALOG.knightShield.rackPadCost,
    x: WEAPON_CATALOG.knightShield.rackPadPos.x,
    z: WEAPON_CATALOG.knightShield.rackPadPos.z,
    ...getRackPadFootprint('knightShield', 1),
    titleAr: 'رف دروع الفرسان (1)',
    titleEn: 'Knight Shield Rack #1',
    prerequisitePad: 'factory_knight_shield',
    requiredPlayerLevel: WEAPON_CATALOG.knightShield.unlockLevel,
    weaponId: 'knightShield',
    hall: 1,
  },
  // Hall 1 Secondary Racks (2nd rack per Hall 1 factory — sequential after Racks 1–3)
  rack_wooden_sword_2: {
    id: 'rack_wooden_sword_2',
    cost: WEAPON_CATALOG.woodenSword.secondaryRackPadCost,
    x: WEAPON_CATALOG.woodenSword.secondaryRackPadPos.x,
    z: WEAPON_CATALOG.woodenSword.secondaryRackPadPos.z,
    ...getRackPadFootprint('woodenSword', 2),
    titleAr: 'رف السيوف الخشبية (2)',
    titleEn: 'Wooden Sword Rack #2',
    prerequisitePads: ['rack_wooden_sword', 'rack_iron_sword', 'rack_knight_shield'],
    requiredPlayerLevel: WEAPON_CATALOG.woodenSword.secondaryRackUnlockLevel,
    weaponId: 'woodenSword',
    hall: 1,
  },
  rack_iron_sword_2: {
    id: 'rack_iron_sword_2',
    cost: WEAPON_CATALOG.ironSword.secondaryRackPadCost,
    x: WEAPON_CATALOG.ironSword.secondaryRackPadPos.x,
    z: WEAPON_CATALOG.ironSword.secondaryRackPadPos.z,
    ...getRackPadFootprint('ironSword', 2),
    titleAr: 'رف السيوف الحديدية (2)',
    titleEn: 'Iron Sword Rack #2',
    prerequisitePads: ['rack_wooden_sword_2', 'rack_iron_sword'],
    requiredPlayerLevel: WEAPON_CATALOG.ironSword.secondaryRackUnlockLevel,
    weaponId: 'ironSword',
    hall: 1,
  },
  rack_knight_shield_2: {
    id: 'rack_knight_shield_2',
    cost: WEAPON_CATALOG.knightShield.secondaryRackPadCost,
    x: WEAPON_CATALOG.knightShield.secondaryRackPadPos.x,
    z: WEAPON_CATALOG.knightShield.secondaryRackPadPos.z,
    ...getRackPadFootprint('knightShield', 2),
    titleAr: 'رف دروع الفرسان (2)',
    titleEn: 'Knight Shield Rack #2',
    prerequisitePads: ['rack_iron_sword_2', 'rack_knight_shield'],
    requiredPlayerLevel: WEAPON_CATALOG.knightShield.secondaryRackUnlockLevel,
    weaponId: 'knightShield',
    hall: 1,
  },
  hall_2_expansion: {
    id: 'hall_2_expansion',
    cost: HALL_2_EXPANSION_COST,
    x: HALL_2_EXPANSION_PAD_POS.x,
    z: HALL_2_EXPANSION_PAD_POS.z,
    width: 2.4,
    depth: 2.2,
    titleAr: 'توسعة المتجر',
    titleEn: 'Expand Shop (Royal Wing)',
    prerequisitePads: [
      'factory_wooden_sword',
      'rack_wooden_sword',
      'checkout_counter',
      'hr_room',
      'factory_iron_sword',
      'rack_iron_sword',
      'factory_knight_shield',
      'rack_knight_shield',
      'rack_wooden_sword_2',
      'rack_iron_sword_2',
      'rack_knight_shield_2',
    ],
    requiredPlayerLevel: HALL_2_UNLOCK_LEVEL,
    hall: 1,
    isExpansion: true,
  },
  factory_battle_axe: {
    id: 'factory_battle_axe',
    cost: WEAPON_CATALOG.battleAxe.factoryPadCost,
    x: WEAPON_CATALOG.battleAxe.factoryPadPos.x,
    z: WEAPON_CATALOG.battleAxe.factoryPadPos.z,
    width: 2.35,
    depth: 1.85,
    titleAr: 'ورشة الرماح الملكية',
    titleEn: 'Royal Spear Workshop',
    prerequisitePad: 'hall_2_expansion',
    requiredPlayerLevel: WEAPON_CATALOG.battleAxe.unlockLevel,
    weaponId: 'battleAxe',
    hall: 2,
  },
  rack_battle_axe: {
    id: 'rack_battle_axe',
    cost: WEAPON_CATALOG.battleAxe.rackPadCost,
    x: WEAPON_CATALOG.battleAxe.rackPadPos.x,
    z: WEAPON_CATALOG.battleAxe.rackPadPos.z,
    ...getRackPadFootprint('battleAxe', 1),
    titleAr: 'رف الرماح الملكية (1)',
    titleEn: 'Royal Spear Rack #1',
    prerequisitePad: 'factory_battle_axe',
    requiredPlayerLevel: WEAPON_CATALOG.battleAxe.unlockLevel,
    weaponId: 'battleAxe',
    hall: 2,
  },
  checkout_counter_2: {
    id: 'checkout_counter_2',
    cost: CASHIER_2_COST,
    x: CASHIER_2_PAD_POS.x,
    z: CASHIER_2_PAD_POS.z,
    width: 2.05,
    depth: 1.5,
    titleAr: 'طاولة الكاشير #2',
    titleEn: 'Checkout Counter #2',
    prerequisitePads: ['hall_2_expansion', 'factory_battle_axe'],
    requiredPlayerLevel: HALL_2_UNLOCK_LEVEL,
    hall: 2,
  },
  factory_royal_bow: {
    id: 'factory_royal_bow',
    cost: WEAPON_CATALOG.royalBow.factoryPadCost,
    x: WEAPON_CATALOG.royalBow.factoryPadPos.x,
    z: WEAPON_CATALOG.royalBow.factoryPadPos.z,
    width: 2.35,
    depth: 1.85,
    titleAr: 'ورشة الأقواس الملكية',
    titleEn: 'Royal Bow Workshop',
    prerequisitePads: ['hall_2_expansion', 'factory_battle_axe', 'rack_battle_axe'],
    requiredPlayerLevel: WEAPON_CATALOG.royalBow.unlockLevel,
    weaponId: 'royalBow',
    hall: 2,
  },
  rack_royal_bow: {
    id: 'rack_royal_bow',
    cost: WEAPON_CATALOG.royalBow.rackPadCost,
    x: WEAPON_CATALOG.royalBow.rackPadPos.x,
    z: WEAPON_CATALOG.royalBow.rackPadPos.z,
    ...getRackPadFootprint('royalBow', 1),
    titleAr: 'رف الأقواس الملكية (1)',
    titleEn: 'Royal Bow Rack #1',
    prerequisitePad: 'factory_royal_bow',
    requiredPlayerLevel: WEAPON_CATALOG.royalBow.unlockLevel,
    weaponId: 'royalBow',
    hall: 2,
  },
  factory_arcane_staff: {
    id: 'factory_arcane_staff',
    cost: WEAPON_CATALOG.arcaneStaff.factoryPadCost,
    x: WEAPON_CATALOG.arcaneStaff.factoryPadPos.x,
    z: WEAPON_CATALOG.arcaneStaff.factoryPadPos.z,
    width: 2.35,
    depth: 1.85,
    titleAr: 'مفاعل العصي السحرية',
    titleEn: 'Arcane Staff Reactor',
    prerequisitePads: ['hall_2_expansion', 'factory_royal_bow', 'rack_royal_bow'],
    requiredPlayerLevel: WEAPON_CATALOG.arcaneStaff.unlockLevel,
    weaponId: 'arcaneStaff',
    hall: 2,
  },
  rack_arcane_staff: {
    id: 'rack_arcane_staff',
    cost: WEAPON_CATALOG.arcaneStaff.rackPadCost,
    x: WEAPON_CATALOG.arcaneStaff.rackPadPos.x,
    z: WEAPON_CATALOG.arcaneStaff.rackPadPos.z,
    ...getRackPadFootprint('arcaneStaff', 1),
    titleAr: 'رف العصي السحرية (1)',
    titleEn: 'Arcane Staff Rack #1',
    prerequisitePad: 'factory_arcane_staff',
    requiredPlayerLevel: WEAPON_CATALOG.arcaneStaff.unlockLevel,
    weaponId: 'arcaneStaff',
    hall: 2,
  },
  // Hall 2 Secondary Royal Racks (2nd rack per Hall 2 factory — sequential after Racks 1–3)
  rack_battle_axe_2: {
    id: 'rack_battle_axe_2',
    cost: WEAPON_CATALOG.battleAxe.secondaryRackPadCost,
    x: WEAPON_CATALOG.battleAxe.secondaryRackPadPos.x,
    z: WEAPON_CATALOG.battleAxe.secondaryRackPadPos.z,
    ...getRackPadFootprint('battleAxe', 2),
    titleAr: 'رف الرماح الملكية (2)',
    titleEn: 'Royal Spear Rack #2',
    prerequisitePads: ['hall_2_expansion', 'rack_battle_axe', 'rack_royal_bow', 'rack_arcane_staff'],
    requiredPlayerLevel: WEAPON_CATALOG.battleAxe.secondaryRackUnlockLevel,
    weaponId: 'battleAxe',
    hall: 2,
  },
  rack_royal_bow_2: {
    id: 'rack_royal_bow_2',
    cost: WEAPON_CATALOG.royalBow.secondaryRackPadCost,
    x: WEAPON_CATALOG.royalBow.secondaryRackPadPos.x,
    z: WEAPON_CATALOG.royalBow.secondaryRackPadPos.z,
    ...getRackPadFootprint('royalBow', 2),
    titleAr: 'رف الأقواس الملكية (2)',
    titleEn: 'Royal Bow Rack #2',
    prerequisitePads: ['rack_battle_axe_2', 'rack_royal_bow'],
    requiredPlayerLevel: WEAPON_CATALOG.royalBow.secondaryRackUnlockLevel,
    weaponId: 'royalBow',
    hall: 2,
  },
  rack_arcane_staff_2: {
    id: 'rack_arcane_staff_2',
    cost: WEAPON_CATALOG.arcaneStaff.secondaryRackPadCost,
    x: WEAPON_CATALOG.arcaneStaff.secondaryRackPadPos.x,
    z: WEAPON_CATALOG.arcaneStaff.secondaryRackPadPos.z,
    ...getRackPadFootprint('arcaneStaff', 2),
    titleAr: 'رف العصي السحرية (2)',
    titleEn: 'Arcane Staff Rack #2',
    prerequisitePads: ['rack_royal_bow_2', 'rack_arcane_staff'],
    requiredPlayerLevel: WEAPON_CATALOG.arcaneStaff.secondaryRackUnlockLevel,
    weaponId: 'arcaneStaff',
    hall: 2,
  },
  // Legacy keys retained strictly for v1..v3 save-schema compatibility (retired from active pad order)
  extra_rack_hall_1: {
    id: 'extra_rack_hall_1',
    cost: EXTRA_RACK_HALL1_COST,
    x: EXTRA_RACK_HALL1_STAND_SPOT.x,
    z: EXTRA_RACK_HALL1_STAND_SPOT.z,
    width: 2.0,
    depth: 1.5,
    titleAr: 'رف عرض إضافي (قديم)',
    titleEn: 'Legacy Extra Shelf 1',
    prerequisitePad: 'rack_iron_sword',
    hall: 1,
  },
  extra_rack_hall_2: {
    id: 'extra_rack_hall_2',
    cost: EXTRA_RACK_HALL2_COST,
    x: EXTRA_RACK_HALL2_STAND_SPOT.x,
    z: EXTRA_RACK_HALL2_STAND_SPOT.z,
    width: 2.0,
    depth: 1.5,
    titleAr: 'رف ملكي إضافي (قديم)',
    titleEn: 'Legacy Royal Shelf 2',
    prerequisitePads: ['hall_2_expansion', 'rack_battle_axe'],
    requiredPlayerLevel: HALL_2_UNLOCK_LEVEL,
    hall: 2,
  },
  army_drive_thru: {
    id: 'army_drive_thru',
    cost: ARMY_DRIVE_THRU_COST,
    x: ARMY_DRIVE_THRU_PAD_POS.x,
    z: ARMY_DRIVE_THRU_PAD_POS.z,
    width: 2.35,
    depth: 2.25,
    titleAr: 'إمداد الجيش (درايف ثرو)',
    titleEn: 'Army Supply Drive-Thru',
    prerequisitePad: 'hall_2_expansion',
    requiredPlayerLevel: HALL_2_UNLOCK_LEVEL,
    hall: 2,
    isExpansion: true,
  },
};

export const TYCOON_PAD_ORDER: TycoonPadId[] = [
  'factory_wooden_sword',
  'rack_wooden_sword',
  'checkout_counter',
  'hr_room',
  'factory_iron_sword',
  'rack_iron_sword',
  'factory_knight_shield',
  'rack_knight_shield',
  'rack_wooden_sword_2',
  'rack_iron_sword_2',
  'rack_knight_shield_2',
  'hall_2_expansion',
  'factory_battle_axe',
  'rack_battle_axe',
  'checkout_counter_2',
  'army_drive_thru',
  'factory_royal_bow',
  'rack_royal_bow',
  'factory_arcane_staff',
  'rack_arcane_staff',
  'rack_battle_axe_2',
  'rack_royal_bow_2',
  'rack_arcane_staff_2',
];

// ============================================================================
// SECTION 3: PLAYER LEVEL & XP SYSTEM (LEVEL 1 TO LEVEL 50 — EXACT TABLE)
// ============================================================================
export const MAX_PLAYER_LEVEL = 50;

export const XP_REWARD_SALE = 20;
export const XP_REWARD_FIRST_FACTORY = 50;
export const XP_REWARD_FIRST_RACK = 20;
export const XP_REWARD_FIRST_CHECKOUT = 20;
export const XP_REWARD_FIRST_HR = 30;

export const PLAYER_LEVEL_XP_TABLE: Record<number, number> = {
  1: 0,
  2: 100,
  3: 250,
  4: 450,
  5: 700,
  6: 1000,
  7: 1350,
  8: 1750,
  9: 2200,
  10: 2700,
  11: 3250,
  12: 3850,
  13: 4500,
  14: 5200,
  15: 5950,
  16: 6750,
  17: 7600,
  18: 8500,
  19: 9450,
  20: 10450,
  21: 11500,
  22: 12600,
  23: 13750,
  24: 14950,
  25: 16200,
  26: 17500,
  27: 18850,
  28: 20250,
  29: 21700,
  30: 23200,
  31: 24750,
  32: 26350,
  33: 28000,
  34: 29700,
  35: 31450,
  36: 33250,
  37: 35100,
  38: 37000,
  39: 38950,
  40: 40950,
  41: 43000,
  42: 45100,
  43: 47250,
  44: 49450,
  45: 51700,
  46: 54000,
  47: 56350,
  48: 58750,
  49: 61200,
  50: 63700,
};

export function getPlayerLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  for (let lvl = 1; lvl <= MAX_PLAYER_LEVEL; lvl++) {
    if (safeXp >= PLAYER_LEVEL_XP_TABLE[lvl]) {
      level = lvl;
    } else {
      break;
    }
  }
  return level;
}

export interface PlayerXpProgress {
  level: number;
  totalXp: number;
  currentLevelFloorXp: number;
  nextLevelCeilingXp: number;
  xpIntoLevel: number;
  xpRequiredForNextLevel: number;
  progress01: number;
  isMaxLevel: boolean;
}

export function getXpProgressForLevel(xp: number): PlayerXpProgress {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = getPlayerLevelFromXp(safeXp);
  if (level >= MAX_PLAYER_LEVEL) {
    const floorXp = PLAYER_LEVEL_XP_TABLE[MAX_PLAYER_LEVEL];
    return {
      level: MAX_PLAYER_LEVEL,
      totalXp: safeXp,
      currentLevelFloorXp: floorXp,
      nextLevelCeilingXp: floorXp,
      xpIntoLevel: 0,
      xpRequiredForNextLevel: 0,
      progress01: 1,
      isMaxLevel: true,
    };
  }
  const currentFloor = PLAYER_LEVEL_XP_TABLE[level];
  const nextCeiling = PLAYER_LEVEL_XP_TABLE[level + 1];
  const span = Math.max(1, nextCeiling - currentFloor);
  const into = Math.max(0, safeXp - currentFloor);
  return {
    level,
    totalXp: safeXp,
    currentLevelFloorXp: currentFloor,
    nextLevelCeilingXp: nextCeiling,
    xpIntoLevel: into,
    xpRequiredForNextLevel: span,
    progress01: Math.max(0, Math.min(1, into / span)),
    isMaxLevel: false,
  };
}

export function awardTycoonXp(
  ext: TycoonSaveExtension,
  amount: number,
): { newXp: number; newLevel: number; leveledUp: boolean } {
  if (amount <= 0) {
    const lvl = getPlayerLevelFromXp(ext.playerXp);
    ext.playerLevel = lvl;
    return { newXp: ext.playerXp, newLevel: lvl, leveledUp: false };
  }
  const prevLevel = getPlayerLevelFromXp(ext.playerXp);
  ext.playerXp = Math.max(0, Math.floor(ext.playerXp + amount));
  const nextLevel = getPlayerLevelFromXp(ext.playerXp);
  ext.playerLevel = nextLevel;
  // Section 3: Reaching a new level does NOT grant extra bonus XP (+0 XP)
  return {
    newXp: ext.playerXp,
    newLevel: nextLevel,
    leveledUp: nextLevel > prevLevel,
  };
}

// ============================================================================
// SECTION 4 & 5: EMPLOYEES (8 EMPLOYEES — HALL 1 HAS ONLY CASHIER #1 + DELIVERY #1)
// ============================================================================
export const EMPLOYEE_IDS: EmployeeId[] = [1, 2, 3, 8, 4, 5, 6, 7];

export const EMPLOYEE_HIRE_TABLE: Record<EmployeeId, EmployeeHireDef> = {
  1: { id: 1, name: 'Cashier #1', unlockLevel: 1, hireCost: 180 },
  2: { id: 2, name: 'Delivery #1', unlockLevel: 3, hireCost: 320 },
  3: {
    id: 3,
    name: 'Delivery #2',
    unlockLevel: HALL_2_UNLOCK_LEVEL,
    hireCost: 2500,
    requiredPad: 'hall_2_expansion',
  },
  8: {
    id: 8,
    name: 'Cashier #2',
    unlockLevel: 16,
    hireCost: 4500,
    requiredPad: 'hall_2_expansion',
  },
  4: {
    id: 4,
    name: 'Delivery #3',
    unlockLevel: 20,
    hireCost: 8000,
    requiredPad: 'hall_2_expansion',
  },
  5: {
    id: 5,
    name: 'Delivery #4',
    unlockLevel: 26,
    hireCost: 18000,
    requiredPad: 'hall_2_expansion',
  },
  6: {
    id: 6,
    name: 'Treasurer',
    unlockLevel: 32,
    hireCost: 32000,
    requiredPad: 'hall_2_expansion',
  },
  7: {
    id: 7,
    name: 'Army Cashier',
    unlockLevel: ARMY_CASHIER_UNLOCK_LEVEL,
    hireCost: ARMY_CASHIER_HIRE_COST,
    requiredPad: 'army_drive_thru',
  },
};

/**
 * Real in-game employee movement speed (meters/second) — single source of truth
 * shared by 3D movement in ShopSceneController and HR Room UI cards.
 * Lowered base speed (1.70 m/s) for a calm, balanced arcade pace; each Speed upgrade
 * delivers an immediately noticeable real-world speed boost.
 */
export const EMPLOYEE_BASE_MOVE_SPEED = 1.7 as const;
export const EMPLOYEE_MOVE_SPEED_BY_LEVEL: Record<EmployeeUpgradeLevel, number> = {
  0: 1.7,
  1: 2.15,
  2: 2.65,
};

/**
 * Real in-game cashier checkout duration (seconds/customer) driven strictly by the
 * cashier's own Speed upgrade level (independent of legacy serviceSpeed/register formulas).
 */
export const EMPLOYEE_CASHIER_CHECKOUT_SECONDS_BY_LEVEL: Record<EmployeeUpgradeLevel, number> = {
  0: 1.7,
  1: 1.2,
  2: 0.75,
};

// Real relative speed multiplier derived directly from EMPLOYEE_MOVE_SPEED_BY_LEVEL / BASE
export const EMPLOYEE_SPEED_BY_LEVEL: Record<EmployeeUpgradeLevel, number> = {
  0: 1.0,
  1: Number((EMPLOYEE_MOVE_SPEED_BY_LEVEL[1] / EMPLOYEE_BASE_MOVE_SPEED).toFixed(2)), // 1.26x
  2: Number((EMPLOYEE_MOVE_SPEED_BY_LEVEL[2] / EMPLOYEE_BASE_MOVE_SPEED).toFixed(2)), // 1.56x
};

// Compact 2-upgrade Carry track: 2 -> 5 -> 8
export const EMPLOYEE_CARRY_BY_LEVEL: Record<EmployeeUpgradeLevel, number> = {
  0: 2,
  1: 5,
  2: 8,
};

// Compact 2-upgrade Treasurer Collection Efficiency track (pickup radius & suction speed)
export interface TreasurerCollectionStats {
  pickupRadius: number;
  suctionRate: number;
}

export const TREASURER_COLLECTION_BY_LEVEL: Record<
  EmployeeUpgradeLevel,
  TreasurerCollectionStats
> = {
  0: { pickupRadius: 1.5, suctionRate: 1.0 },
  1: { pickupRadius: 2.3, suctionRate: 1.45 },
  2: { pickupRadius: 3.2, suctionRate: 2.0 },
};

export function getTreasurerCollectionStats(
  carryLevel: EmployeeUpgradeLevel,
): TreasurerCollectionStats {
  const clamped = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(carryLevel)),
  ) as EmployeeUpgradeLevel;
  return TREASURER_COLLECTION_BY_LEVEL[clamped] ?? TREASURER_COLLECTION_BY_LEVEL[0];
}

export const EMPLOYEE_UPGRADE_STATS_TABLE: Record<EmployeeUpgradeLevel, EmployeeUpgradeStats> = {
  0: { upgradeLevel: 0, speed: EMPLOYEE_SPEED_BY_LEVEL[0], carry: 2 },
  1: { upgradeLevel: 1, speed: EMPLOYEE_SPEED_BY_LEVEL[1], carry: 5 },
  2: { upgradeLevel: 2, speed: EMPLOYEE_SPEED_BY_LEVEL[2], carry: 8 },
};

// Compact 2 escalating upgrade costs per employee (indices 0..1 correspond to Upgrade 1..2 per track)
export const EMPLOYEE_UPGRADE_COSTS_TABLE: Record<EmployeeId, readonly number[]> = {
  1: [140, 480],
  2: [320, 1100],
  3: [2200, 5800],
  8: [3600, 9200],
  4: [6500, 16000],
  5: [16000, 38000],
  6: [26000, 62000],
  7: [45000, 95000],
};

export function getEmployeeMoveSpeedForLevel(speedLevel: EmployeeUpgradeLevel): number {
  const clamped = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(speedLevel)),
  ) as EmployeeUpgradeLevel;
  return EMPLOYEE_MOVE_SPEED_BY_LEVEL[clamped] ?? EMPLOYEE_BASE_MOVE_SPEED;
}

export function getEmployeeCheckoutSecondsForLevel(speedLevel: EmployeeUpgradeLevel): number {
  const clamped = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(speedLevel)),
  ) as EmployeeUpgradeLevel;
  return EMPLOYEE_CASHIER_CHECKOUT_SECONDS_BY_LEVEL[clamped] ?? 1.7;
}

export function getEmployeeSpeedForLevel(speedLevel: EmployeeUpgradeLevel): number {
  const clamped = Math.max(0, Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(speedLevel))) as EmployeeUpgradeLevel;
  return EMPLOYEE_SPEED_BY_LEVEL[clamped] ?? 1.0;
}

export function getEmployeeCarryForLevel(carryLevel: EmployeeUpgradeLevel): number {
  const clamped = Math.max(0, Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(carryLevel))) as EmployeeUpgradeLevel;
  return EMPLOYEE_CARRY_BY_LEVEL[clamped] ?? 2;
}

export function getEmployeeStats(
  empOrLevel:
    | EmployeeUpgradeLevel
    | (Pick<EmployeeInstanceState, 'upgrades'> &
        Partial<Pick<EmployeeInstanceState, 'speedLevel' | 'carryLevel'>>),
): EmployeeUpgradeStats {
  if (typeof empOrLevel === 'number') {
    const clamped = Math.max(0, Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(empOrLevel))) as EmployeeUpgradeLevel;
    return EMPLOYEE_UPGRADE_STATS_TABLE[clamped] ?? EMPLOYEE_UPGRADE_STATS_TABLE[0];
  }
  const speedLv = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(empOrLevel.speedLevel ?? empOrLevel.upgrades ?? 0)),
  ) as EmployeeUpgradeLevel;
  const carryLv = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(empOrLevel.carryLevel ?? empOrLevel.upgrades ?? 0)),
  ) as EmployeeUpgradeLevel;
  const maxLv = Math.max(speedLv, carryLv) as EmployeeUpgradeLevel;
  return {
    upgradeLevel: maxLv,
    speed: getEmployeeSpeedForLevel(speedLv),
    carry: getEmployeeCarryForLevel(carryLv),
  };
}

export interface EmployeeDualStatsSnapshot {
  speedLevel: EmployeeUpgradeLevel;
  carryLevel: EmployeeUpgradeLevel;
  /** Relative speed ratio (moveSpeed / EMPLOYEE_BASE_MOVE_SPEED) */
  speed: number;
  nextSpeed: number | null;
  /** Actual in-game movement speed in meters/second */
  moveSpeed: number;
  nextMoveSpeed: number | null;
  maxMoveSpeed: number;
  /** Normalized 0..1 progress reflecting actual moveSpeed relative to maxMoveSpeed */
  speedProgress01: number;
  /** Actual in-game cashier checkout duration in seconds/customer */
  checkoutSeconds: number;
  nextCheckoutSeconds: number | null;
  /** Normalized 0..1 progress reflecting actual checkout speed (faster -> higher) */
  checkoutProgress01: number;
  carry: number;
  nextCarry: number | null;
  speedCost: number;
  carryCost: number;
}

export function getEmployeeDualStats(
  empId: EmployeeId,
  emp: Pick<EmployeeInstanceState, 'upgrades'> &
    Partial<Pick<EmployeeInstanceState, 'speedLevel' | 'carryLevel'>>,
): EmployeeDualStatsSnapshot {
  const speedLevel = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(emp.speedLevel ?? emp.upgrades ?? 0)),
  ) as EmployeeUpgradeLevel;
  const carryLevel = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(emp.carryLevel ?? emp.upgrades ?? 0)),
  ) as EmployeeUpgradeLevel;
  const nextSpeedLv = Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, speedLevel + 1) as EmployeeUpgradeLevel;
  const nextCarryLv = Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, carryLevel + 1) as EmployeeUpgradeLevel;
  const moveSpeed = getEmployeeMoveSpeedForLevel(speedLevel);
  const maxMoveSpeed = EMPLOYEE_MOVE_SPEED_BY_LEVEL[MAX_EMPLOYEE_UPGRADE_LEVEL];
  const checkoutSeconds = getEmployeeCheckoutSecondsForLevel(speedLevel);
  const minCheckoutSeconds = EMPLOYEE_CASHIER_CHECKOUT_SECONDS_BY_LEVEL[MAX_EMPLOYEE_UPGRADE_LEVEL];
  return {
    speedLevel,
    carryLevel,
    speed: getEmployeeSpeedForLevel(speedLevel),
    nextSpeed: speedLevel < MAX_EMPLOYEE_UPGRADE_LEVEL ? getEmployeeSpeedForLevel(nextSpeedLv) : null,
    moveSpeed,
    nextMoveSpeed:
      speedLevel < MAX_EMPLOYEE_UPGRADE_LEVEL ? getEmployeeMoveSpeedForLevel(nextSpeedLv) : null,
    maxMoveSpeed,
    speedProgress01: Math.min(1, Math.max(0, moveSpeed / maxMoveSpeed)),
    checkoutSeconds,
    nextCheckoutSeconds:
      speedLevel < MAX_EMPLOYEE_UPGRADE_LEVEL
        ? getEmployeeCheckoutSecondsForLevel(nextSpeedLv)
        : null,
    checkoutProgress01: Math.min(1, Math.max(0, minCheckoutSeconds / checkoutSeconds)),
    carry: getEmployeeCarryForLevel(carryLevel),
    nextCarry: carryLevel < MAX_EMPLOYEE_UPGRADE_LEVEL ? getEmployeeCarryForLevel(nextCarryLv) : null,
    speedCost: getEmployeeNextUpgradeCost(empId, speedLevel),
    carryCost: getEmployeeNextUpgradeCost(empId, carryLevel),
  };
}

export function getEmployeeNextUpgradeCost(
  empId: EmployeeId,
  currentTrackLevel: EmployeeUpgradeLevel,
): number {
  if (currentTrackLevel >= MAX_EMPLOYEE_UPGRADE_LEVEL) return 0;
  return EMPLOYEE_UPGRADE_COSTS_TABLE[empId][currentTrackLevel] ?? 0;
}

export function canHireEmployee(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
  empId: EmployeeId,
): {
  ok: boolean;
  cost: number;
  requiredLevel: number;
  requiredPad?: TycoonPadId;
  reason?: 'already_hired' | 'pad_locked' | 'level_locked' | 'no_gold';
} {
  const def = EMPLOYEE_HIRE_TABLE[empId];
  const inst = ext.employees[empId];
  const playerLevel = getPlayerLevelFromXp(ext.playerXp);
  if (inst && inst.hired) {
    return { ok: false, cost: 0, requiredLevel: def.unlockLevel, reason: 'already_hired' };
  }
  if (def.requiredPad && !ext.builtPads?.[def.requiredPad]) {
    return {
      ok: false,
      cost: def.hireCost,
      requiredLevel: def.unlockLevel,
      requiredPad: def.requiredPad,
      reason: 'pad_locked',
    };
  }
  if (playerLevel < def.unlockLevel) {
    return { ok: false, cost: def.hireCost, requiredLevel: def.unlockLevel, reason: 'level_locked' };
  }
  if (state.gold < def.hireCost) {
    return { ok: false, cost: def.hireCost, requiredLevel: def.unlockLevel, reason: 'no_gold' };
  }
  return { ok: true, cost: def.hireCost, requiredLevel: def.unlockLevel };
}

export function hireEmployee(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  empId: EmployeeId,
): boolean {
  const check = canHireEmployee(state, ext, empId);
  if (!check.ok) return false;
  state.gold -= check.cost;
  ext.employees[empId] = {
    id: empId,
    hired: true,
    speedLevel: 0,
    carryLevel: 0,
    upgrades: 0,
  };
  syncLegacyStaffFromEmployees(state, ext);
  return true;
}

export function canUpgradeEmployee(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
  empId: EmployeeId,
  track: EmployeeUpgradeTrack = 'speed',
): {
  ok: boolean;
  track: EmployeeUpgradeTrack;
  cost: number;
  currentTrackLevel: EmployeeUpgradeLevel;
  nextUpgradeLevel: EmployeeUpgradeLevel;
  currentValue: number;
  nextValue: number;
  nextStats: EmployeeUpgradeStats;
  requiredPlayerLevel?: number;
  reason?: 'not_hired' | 'maxed' | 'level_locked' | 'no_gold';
} {
  const inst = ext.employees[empId];
  if (!inst || !inst.hired) {
    return {
      ok: false,
      track,
      cost: 0,
      currentTrackLevel: 0,
      nextUpgradeLevel: 0,
      currentValue:
        track === 'speed' ? EMPLOYEE_MOVE_SPEED_BY_LEVEL[0] : EMPLOYEE_CARRY_BY_LEVEL[0],
      nextValue:
        track === 'speed' ? EMPLOYEE_MOVE_SPEED_BY_LEVEL[0] : EMPLOYEE_CARRY_BY_LEVEL[0],
      nextStats: EMPLOYEE_UPGRADE_STATS_TABLE[0],
      reason: 'not_hired',
    };
  }
  const speedLv = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(inst.speedLevel ?? inst.upgrades ?? 0)),
  ) as EmployeeUpgradeLevel;
  const carryLv = Math.max(
    0,
    Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(inst.carryLevel ?? inst.upgrades ?? 0)),
  ) as EmployeeUpgradeLevel;
  const currentTrackLevel = track === 'speed' ? speedLv : carryLv;

  if (currentTrackLevel >= MAX_EMPLOYEE_UPGRADE_LEVEL) {
    return {
      ok: false,
      track,
      cost: 0,
      currentTrackLevel: MAX_EMPLOYEE_UPGRADE_LEVEL,
      nextUpgradeLevel: MAX_EMPLOYEE_UPGRADE_LEVEL,
      currentValue:
        track === 'speed'
          ? EMPLOYEE_MOVE_SPEED_BY_LEVEL[MAX_EMPLOYEE_UPGRADE_LEVEL]
          : EMPLOYEE_CARRY_BY_LEVEL[MAX_EMPLOYEE_UPGRADE_LEVEL],
      nextValue:
        track === 'speed'
          ? EMPLOYEE_MOVE_SPEED_BY_LEVEL[MAX_EMPLOYEE_UPGRADE_LEVEL]
          : EMPLOYEE_CARRY_BY_LEVEL[MAX_EMPLOYEE_UPGRADE_LEVEL],
      nextStats: {
        upgradeLevel: MAX_EMPLOYEE_UPGRADE_LEVEL,
        speed: getEmployeeSpeedForLevel(track === 'speed' ? MAX_EMPLOYEE_UPGRADE_LEVEL : speedLv),
        carry: getEmployeeCarryForLevel(track === 'carry' ? MAX_EMPLOYEE_UPGRADE_LEVEL : carryLv),
      },
      reason: 'maxed',
    };
  }

  const nextUpgradeLevel = (currentTrackLevel + 1) as EmployeeUpgradeLevel;
  const cost = getEmployeeNextUpgradeCost(empId, currentTrackLevel);
  const nextSpeedLv = track === 'speed' ? nextUpgradeLevel : speedLv;
  const nextCarryLv = track === 'carry' ? nextUpgradeLevel : carryLv;
  const nextStats: EmployeeUpgradeStats = {
    upgradeLevel: Math.max(nextSpeedLv, nextCarryLv) as EmployeeUpgradeLevel,
    speed: getEmployeeSpeedForLevel(nextSpeedLv),
    carry: getEmployeeCarryForLevel(nextCarryLv),
  };
  const currentValue =
    track === 'speed'
      ? getEmployeeMoveSpeedForLevel(speedLv)
      : getEmployeeCarryForLevel(carryLv);
  const nextValue =
    track === 'speed'
      ? getEmployeeMoveSpeedForLevel(nextSpeedLv)
      : getEmployeeCarryForLevel(nextCarryLv);

  // Speed & Carry upgrades are directly purchasable with gold once the employee is hired
  const requiredPlayerLevel = 1;

  if (state.gold < cost) {
    return {
      ok: false,
      track,
      cost,
      currentTrackLevel,
      nextUpgradeLevel,
      currentValue,
      nextValue,
      nextStats,
      requiredPlayerLevel,
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    track,
    cost,
    currentTrackLevel,
    nextUpgradeLevel,
    currentValue,
    nextValue,
    nextStats,
    requiredPlayerLevel,
  };
}

export function upgradeEmployee(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  empId: EmployeeId,
  track: EmployeeUpgradeTrack = 'speed',
): boolean {
  const check = canUpgradeEmployee(state, ext, empId, track);
  if (!check.ok) return false;
  state.gold -= check.cost;
  const inst = ext.employees[empId];
  const prevSpeed = (inst.speedLevel ?? inst.upgrades ?? 0) as EmployeeUpgradeLevel;
  const prevCarry = (inst.carryLevel ?? inst.upgrades ?? 0) as EmployeeUpgradeLevel;
  if (track === 'speed') {
    inst.speedLevel = check.nextUpgradeLevel;
    inst.carryLevel = prevCarry;
  } else {
    inst.carryLevel = check.nextUpgradeLevel;
    inst.speedLevel = prevSpeed;
  }
  inst.upgrades = Math.max(inst.speedLevel, inst.carryLevel) as EmployeeUpgradeLevel;
  syncLegacyStaffFromEmployees(state, ext);
  return true;
}

export function syncLegacyStaffFromEmployees(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
): void {
  const emp1 = ext.employees[1];
  const emp2 = ext.employees[2];
  const emp3 = ext.employees[3];
  if (emp1) {
    const lv = emp1.speedLevel ?? emp1.upgrades ?? 0;
    state.staff.cashier.hired = emp1.hired;
    state.staff.cashier.level = Math.max(1, lv + 1);
    state.staff.cashier.autoActive = emp1.hired;
  }
  if (emp2) {
    const lv = Math.max(emp2.speedLevel ?? 0, emp2.carryLevel ?? 0, emp2.upgrades ?? 0);
    state.staff.stocker.hired = emp2.hired;
    state.staff.stocker.level = Math.max(1, lv + 1);
    state.staff.stocker.autoActive = emp2.hired;
  }
  if (emp3) {
    const lv = Math.max(emp3.speedLevel ?? 0, emp3.carryLevel ?? 0, emp3.upgrades ?? 0);
    state.staff.producer.hired = emp3.hired;
    state.staff.producer.level = Math.max(1, lv + 1);
    state.staff.producer.autoActive = emp3.hired;
  }
}

// ============================================================================
// SECTION 6: FIRST FACTORY (WOODEN SWORD FACTORY — 5 LEVELS, SYNCED WITH CATALOG)
// ============================================================================
export const FACTORY_LEVEL_TABLE: Record<FactoryLevel, FactoryLevelStats> = {
  1: {
    level: 1,
    requiredPlayerLevel: 1,
    buildOrUpgradeCost: 50,
    productionSeconds: 8.0,
    bufferCapacity: 3,
    upgradeCost: 120,
    nextRequiredPlayerLevel: 2,
    labelAr: 'Lv.1',
    labelEn: 'Lv.1',
  },
  2: {
    level: 2,
    requiredPlayerLevel: 2,
    buildOrUpgradeCost: 120,
    productionSeconds: 7.0,
    bufferCapacity: 4,
    upgradeCost: 320,
    nextRequiredPlayerLevel: 5,
    labelAr: 'Lv.2',
    labelEn: 'Lv.2',
  },
  3: {
    level: 3,
    requiredPlayerLevel: 5,
    buildOrUpgradeCost: 320,
    productionSeconds: 5.0,
    bufferCapacity: 5,
    upgradeCost: 700,
    nextRequiredPlayerLevel: 9,
    labelAr: 'Lv.3',
    labelEn: 'Lv.3',
  },
  4: {
    level: 4,
    requiredPlayerLevel: 9,
    buildOrUpgradeCost: 700,
    productionSeconds: 4.0,
    bufferCapacity: 5,
    upgradeCost: 1500,
    nextRequiredPlayerLevel: 14,
    labelAr: 'Lv.4',
    labelEn: 'Lv.4',
  },
  5: {
    level: 5,
    requiredPlayerLevel: 14,
    buildOrUpgradeCost: 1500,
    productionSeconds: 3.0,
    bufferCapacity: 6,
    upgradeCost: 0,
    nextRequiredPlayerLevel: 14,
    labelAr: 'Lv.5 MAX',
    labelEn: 'Lv.5 MAX',
  },
};

// ============================================================================
// SECTION 7: PLAYER SPEED UPGRADES (3 COMPACT UPGRADES — LV.3 LOCKED AT LV.48)
// ============================================================================
export const PLAYER_SPEED_UPGRADE_TABLE: Record<PlayerSpeedUpgradeLevel, PlayerSpeedUpgradeDef> = {
  0: { upgradeLevel: 0, speed: 1.0, cost: 0, requiredPlayerLevel: 1 },
  1: { upgradeLevel: 1, speed: 1.1, cost: 150, requiredPlayerLevel: 2 },
  2: { upgradeLevel: 2, speed: 1.2, cost: 650, requiredPlayerLevel: 10 },
  3: {
    upgradeLevel: 3,
    speed: 1.32,
    cost: 15000,
    requiredPlayerLevel: PLAYER_ENDGAME_SPEED_UNLOCK_LEVEL,
  },
};

export function getPlayerSpeedMultiplier(level: PlayerSpeedUpgradeLevel): number {
  const clamped = Math.max(0, Math.min(MAX_PLAYER_SPEED_UPGRADE_LEVEL, Math.floor(level))) as PlayerSpeedUpgradeLevel;
  return PLAYER_SPEED_UPGRADE_TABLE[clamped]?.speed ?? 1.0;
}

export function canUpgradePlayerSpeed(
  gold: number,
  currentSpeedLevel: PlayerSpeedUpgradeLevel,
  playerLevel = 1,
): {
  ok: boolean;
  cost: number;
  nextSpeedLevel: PlayerSpeedUpgradeLevel;
  nextSpeed: number;
  requiredPlayerLevel: number;
  reason?: 'maxed' | 'level_locked' | 'no_gold';
} {
  if (currentSpeedLevel >= MAX_PLAYER_SPEED_UPGRADE_LEVEL) {
    return {
      ok: false,
      cost: 0,
      nextSpeedLevel: MAX_PLAYER_SPEED_UPGRADE_LEVEL,
      nextSpeed: PLAYER_SPEED_UPGRADE_TABLE[MAX_PLAYER_SPEED_UPGRADE_LEVEL].speed,
      requiredPlayerLevel:
        PLAYER_SPEED_UPGRADE_TABLE[MAX_PLAYER_SPEED_UPGRADE_LEVEL].requiredPlayerLevel,
      reason: 'maxed',
    };
  }
  const nextSpeedLevel = (currentSpeedLevel + 1) as PlayerSpeedUpgradeLevel;
  const def = PLAYER_SPEED_UPGRADE_TABLE[nextSpeedLevel];
  if (playerLevel < def.requiredPlayerLevel) {
    return {
      ok: false,
      cost: def.cost,
      nextSpeedLevel,
      nextSpeed: def.speed,
      requiredPlayerLevel: def.requiredPlayerLevel,
      reason: 'level_locked',
    };
  }
  if (gold < def.cost) {
    return {
      ok: false,
      cost: def.cost,
      nextSpeedLevel,
      nextSpeed: def.speed,
      requiredPlayerLevel: def.requiredPlayerLevel,
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    cost: def.cost,
    nextSpeedLevel,
    nextSpeed: def.speed,
    requiredPlayerLevel: def.requiredPlayerLevel,
  };
}

export function upgradePlayerSpeed(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
): boolean {
  const playerLevel = getPlayerLevelFromXp(ext.playerXp);
  const check = canUpgradePlayerSpeed(state.gold, ext.playerSpeedLevel, playerLevel);
  if (!check.ok) return false;
  state.gold -= check.cost;
  ext.playerSpeedLevel = check.nextSpeedLevel;
  return true;
}

// ============================================================================
// SECTION 8: PLAYER CARRY CAPACITY UPGRADES (START + 3 UPGRADES — BALANCED)
// ============================================================================
export const PLAYER_CARRY_TIER_TABLE: Record<CarryLevel, PlayerCarryTierDef> = {
  1: { level: 1, upgradeNumber: 0, capacity: 2, requiredPlayerLevel: 1, cost: 0 },
  2: { level: 2, upgradeNumber: 1, capacity: 5, requiredPlayerLevel: 3, cost: 120 },
  3: { level: 3, upgradeNumber: 2, capacity: 8, requiredPlayerLevel: 8, cost: 380 },
  4: { level: 4, upgradeNumber: 3, capacity: 12, requiredPlayerLevel: 15, cost: 950 },
};

export const PLAYER_CARRY_CAPACITIES: Record<CarryLevel, number> = {
  1: 2,
  2: 5,
  3: 8,
  4: 12,
};

export const PLAYER_CARRY_UPGRADE_COSTS: Record<CarryLevel, number> = {
  1: 120, // 2 -> 5 (requires Level 3)
  2: 380, // 5 -> 8 (requires Level 8)
  3: 950, // 8 -> 12 (requires Level 15)
  4: 0,   // MAX
};

function createEmptyBuiltPadsMap(): Record<TycoonPadId, boolean> {
  return {
    // New Game starts from zero: ALL factories, ALL 12 racks, cashiers & HR room are LOCKED
    factory_wooden_sword: false,
    rack_wooden_sword: false,
    checkout_counter: false,
    hr_room: false,
    factory_iron_sword: false,
    rack_iron_sword: false,
    factory_knight_shield: false,
    rack_knight_shield: false,
    rack_wooden_sword_2: false,
    rack_iron_sword_2: false,
    rack_knight_shield_2: false,
    hall_2_expansion: false,
    factory_battle_axe: false,
    rack_battle_axe: false,
    checkout_counter_2: false,
    factory_royal_bow: false,
    rack_royal_bow: false,
    factory_arcane_staff: false,
    rack_arcane_staff: false,
    rack_battle_axe_2: false,
    rack_royal_bow_2: false,
    rack_arcane_staff_2: false,
    extra_rack_hall_1: false,
    extra_rack_hall_2: false,
    army_drive_thru: false,
  };
}

function createFactoryInstance(weaponId: TycoonWeaponId): TycoonFactoryInstance {
  return {
    id: WEAPON_CATALOG[weaponId].factoryPadId,
    weaponId,
    built: false,
    level: 1,
    elapsed: 0,
    conveyorProgress: 0,
    conveyorActive: false,
    readyCount: 0,
    mechanicalDual: false,
    lane2Elapsed: 0,
    lane2ConveyorActive: false,
    lane2ConveyorProgress: 0,
  };
}

function createInitialRackLevelsMap(): Record<TycoonWeaponId, RackLevel> {
  return {
    woodenSword: 1,
    ironSword: 1,
    knightShield: 1,
    battleAxe: 1,
    royalBow: 1,
    arcaneStaff: 1,
  };
}

export function createInitialTycoonExtension(nowMs = Date.now()): TycoonSaveExtension {
  const woodenFactory = createFactoryInstance('woodenSword');
  const factories: Record<TycoonWeaponId, TycoonFactoryInstance> = {
    woodenSword: woodenFactory,
    ironSword: createFactoryInstance('ironSword'),
    knightShield: createFactoryInstance('knightShield'),
    battleAxe: createFactoryInstance('battleAxe'),
    royalBow: createFactoryInstance('royalBow'),
    arcaneStaff: createFactoryInstance('arcaneStaff'),
  };

  return {
    tycoonModeInitialized: true,
    starterBonusClaimed: false,
    builtPads: createEmptyBuiltPadsMap(),
    factory: woodenFactory,
    factories,
    rackLevels: createInitialRackLevelsMap(),
    playerXp: 0,
    playerLevel: 1,
    xpGrantedFlags: {
      factory_wooden_sword: false,
      rack_wooden_sword: false,
      checkout_counter: false,
      hr_room: false,
    },
    playerCarryLevel: 1,
    playerSpeedLevel: 0,
    stockerCarryLevel: 1,
    employees: {
      1: { id: 1, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      2: { id: 2, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      3: { id: 3, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      4: { id: 4, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      5: { id: 5, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      6: { id: 6, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      7: { id: 7, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      8: { id: 8, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
    },
    cashPileGold: 0,
    cashPile2Gold: 0,
    armyDriveThru: createInitialArmyDriveThruState(),
    extraShelves: createInitialExtraDisplayShelvesState(),
    lastDailyLoginDate: null,
    dailyStreak: 0,
    lastActiveTimestampMs: nowMs,
    pendingOfflineGold: 0,
    pendingOfflineSeconds: 0,
    world1Stage1Completed: false,
    world1CoronationShown: false,
    world1MapBadgeDismissed: false,
    activeWorldStage: 'stage1',
    grandMarketVisited: false,
    stage2PlayerPos: { ...GRAND_MARKET_STREET_SPAWN_LOCAL },
    grandMarket: createInitialGrandMarketWorldState(),
  };
}

export function getPlayerCarryCapacity(level: CarryLevel): number {
  return PLAYER_CARRY_CAPACITIES[level] ?? 2;
}

export function getStockerCarryCapacity(stockerLevel: number): number {
  const clamped = Math.max(0, Math.min(10, Math.round(stockerLevel))) as EmployeeUpgradeLevel;
  return EMPLOYEE_UPGRADE_STATS_TABLE[clamped]?.carry ?? 2;
}

export function getPlayerCarryUpgradeCost(currentLevel: CarryLevel): number {
  return PLAYER_CARRY_UPGRADE_COSTS[currentLevel] ?? 0;
}

export function canUpgradePlayerCarry(
  gold: number,
  currentLevel: CarryLevel,
  playerLevel = 1,
): {
  ok: boolean;
  cost: number;
  nextCapacity: number;
  requiredPlayerLevel: number;
  reason?: 'maxed' | 'level_locked' | 'no_gold';
} {
  if (currentLevel >= 4) {
    return {
      ok: false,
      cost: 0,
      nextCapacity: PLAYER_CARRY_CAPACITIES[4],
      requiredPlayerLevel: PLAYER_CARRY_TIER_TABLE[4].requiredPlayerLevel,
      reason: 'maxed',
    };
  }
  const nextLevel = (currentLevel + 1) as CarryLevel;
  const tierDef = PLAYER_CARRY_TIER_TABLE[nextLevel];
  const cost = tierDef.cost;
  if (playerLevel < tierDef.requiredPlayerLevel) {
    return {
      ok: false,
      cost,
      nextCapacity: tierDef.capacity,
      requiredPlayerLevel: tierDef.requiredPlayerLevel,
      reason: 'level_locked',
    };
  }
  if (gold < cost) {
    return {
      ok: false,
      cost,
      nextCapacity: tierDef.capacity,
      requiredPlayerLevel: tierDef.requiredPlayerLevel,
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    cost,
    nextCapacity: tierDef.capacity,
    requiredPlayerLevel: tierDef.requiredPlayerLevel,
  };
}

export function upgradePlayerCarry(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
): boolean {
  const playerLevel = getPlayerLevelFromXp(ext.playerXp);
  const check = canUpgradePlayerCarry(state.gold, ext.playerCarryLevel, playerLevel);
  if (!check.ok) return false;
  state.gold -= check.cost;
  ext.playerCarryLevel = (ext.playerCarryLevel + 1) as CarryLevel;
  return true;
}

export function ensureTycoonFactoriesMap(
  ext: TycoonSaveExtension,
): Record<TycoonWeaponId, TycoonFactoryInstance> {
  if (!ext.factories) {
    ext.factories = {
      woodenSword: ext.factory,
      ironSword: createFactoryInstance('ironSword'),
      knightShield: createFactoryInstance('knightShield'),
      battleAxe: createFactoryInstance('battleAxe'),
      royalBow: createFactoryInstance('royalBow'),
      arcaneStaff: createFactoryInstance('arcaneStaff'),
    };
  }
  // Keep legacy ext.factory aliased to ext.factories.woodenSword
  ext.factories.woodenSword = ext.factory;
  for (const wid of TYCOON_WEAPON_ORDER) {
    if (!ext.factories[wid]) {
      ext.factories[wid] = createFactoryInstance(wid);
    }
    const inst = ext.factories[wid];
    inst.weaponId = wid;
    const padId = WEAPON_CATALOG[wid].factoryPadId;
    if (ext.builtPads?.[padId] && !inst.built) {
      inst.built = true;
    }
    if (typeof inst.mechanicalDual !== 'boolean') {
      inst.mechanicalDual = false;
    }
    if (typeof inst.lane2Elapsed !== 'number' || Number.isNaN(inst.lane2Elapsed)) {
      inst.lane2Elapsed = 0;
    }
    if (typeof inst.lane2ConveyorActive !== 'boolean') {
      inst.lane2ConveyorActive = false;
    }
    if (typeof inst.lane2ConveyorProgress !== 'number' || Number.isNaN(inst.lane2ConveyorProgress)) {
      inst.lane2ConveyorProgress = 0;
    }
  }
  return ext.factories;
}

export function ensureTycoonRackLevelsMap(
  ext: TycoonSaveExtension,
): Record<TycoonWeaponId, RackLevel> {
  if (!ext.rackLevels) {
    ext.rackLevels = createInitialRackLevelsMap();
  }
  for (const wid of TYCOON_WEAPON_ORDER) {
    const raw = ext.rackLevels[wid];
    if (typeof raw !== 'number' || Number.isNaN(raw)) {
      ext.rackLevels[wid] = 1;
    } else {
      ext.rackLevels[wid] = Math.max(1, Math.min(3, Math.floor(raw))) as RackLevel;
    }
  }
  return ext.rackLevels;
}

export function getWeaponRackLevel(
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
): RackLevel {
  return ensureTycoonRackLevelsMap(ext)[weaponId] ?? 1;
}

export function getPerRackCapacityForWeapon(
  ext: TycoonSaveExtension | undefined,
  weaponId: TycoonWeaponId,
): number {
  if (!ext) return RACK_CAPACITY_BY_LEVEL[1];
  const lv = getWeaponRackLevel(ext, weaponId);
  return RACK_CAPACITY_BY_LEVEL[lv] ?? 2;
}

export function getBuiltRackCountForWeapon(
  ext: TycoonSaveExtension | undefined,
  weaponId: TycoonWeaponId,
): 0 | 1 | 2 {
  if (!ext?.builtPads) return 0;
  const cfg = WEAPON_CATALOG[weaponId];
  const count =
    (ext.builtPads[cfg.rackPadId] ? 1 : 0) +
    (ext.builtPads[cfg.secondaryRackPadId] ? 1 : 0);
  return count as 0 | 1 | 2;
}

export function getRackCapacityForWeapon(
  ext: TycoonSaveExtension | undefined,
  weaponId: TycoonWeaponId,
): number {
  const perRack = getPerRackCapacityForWeapon(ext, weaponId);
  if (!ext) return perRack;
  const builtCount = getBuiltRackCountForWeapon(ext, weaponId);
  return Math.max(1, builtCount) * perRack;
}

/**
 * Resolves whether a given 0-based weapon inventory slot resides on Rack #1 or Rack #2.
 */
export function resolveRackSlotForInventoryIndex(
  ext: TycoonSaveExtension | undefined,
  weaponId: TycoonWeaponId,
  slotIndex: number,
): 1 | 2 {
  if (!ext?.builtPads) return 1;
  const cfg = WEAPON_CATALOG[weaponId];
  const primaryBuilt = Boolean(ext.builtPads[cfg.rackPadId]);
  const secondaryBuilt = Boolean(ext.builtPads[cfg.secondaryRackPadId]);
  if (!primaryBuilt && secondaryBuilt) return 2;
  if (!secondaryBuilt) return 1;
  const perRackCap = getPerRackCapacityForWeapon(ext, weaponId);
  return slotIndex >= perRackCap ? 2 : 1;
}

/**
 * Chooses which of a weapon's 2 racks (Rack #1 or Rack #2) a delivery worker should
 * walk toward, factoring in both current displayed stock and incoming deliveries so
 * staff naturally fill Rack #1 first and route overflow cleanly to Rack #2.
 */
export function resolveTargetRackSlotForDeposit(
  ext: TycoonSaveExtension | undefined,
  weaponId: TycoonWeaponId,
  currentInventory: number,
  incomingReserved = 0,
): 1 | 2 {
  if (!ext?.builtPads) return 1;
  const cfg = WEAPON_CATALOG[weaponId];
  const primaryBuilt = Boolean(ext.builtPads[cfg.rackPadId]);
  const secondaryBuilt = Boolean(ext.builtPads[cfg.secondaryRackPadId]);
  if (!primaryBuilt && secondaryBuilt) return 2;
  if (!secondaryBuilt) return 1;
  const perRackCap = getPerRackCapacityForWeapon(ext, weaponId);
  return currentInventory + Math.max(0, incomingReserved) >= perRackCap ? 2 : 1;
}

/**
 * Chooses which of a weapon's 2 racks a customer should browse:
 * - Always picks a rack that actually has visible weapons when only Rack #1 is stocked.
 * - Splits traffic evenly across both racks once Rack #2 also holds visible weapons
 *   (or spreads waiting browsers cleanly when both racks are empty).
 */
export function resolveTargetRackSlotForCustomer(
  ext: TycoonSaveExtension | undefined,
  weaponId: TycoonWeaponId,
  currentInventory: number,
  roll01 = 0.5,
): 1 | 2 {
  if (!ext?.builtPads) return 1;
  const cfg = WEAPON_CATALOG[weaponId];
  const primaryBuilt = Boolean(ext.builtPads[cfg.rackPadId]);
  const secondaryBuilt = Boolean(ext.builtPads[cfg.secondaryRackPadId]);
  if (!primaryBuilt && secondaryBuilt) return 2;
  if (!secondaryBuilt) return 1;
  const perRackCap = getPerRackCapacityForWeapon(ext, weaponId);
  if (currentInventory > perRackCap) {
    return roll01 < 0.5 ? 2 : 1;
  }
  if (currentInventory <= 0) {
    return roll01 < 0.4 ? 2 : 1;
  }
  return 1;
}

export function canUpgradeWeaponRack(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
): {
  ok: boolean;
  cost: number;
  currentLevel: RackLevel;
  nextLevel: RackLevel;
  currentCapacity: number;
  nextCapacity: number;
  reason?: 'not_built' | 'maxed' | 'no_gold';
} {
  const cfg = WEAPON_CATALOG[weaponId];
  const currentLevel = getWeaponRackLevel(ext, weaponId);
  const currentCapacity = RACK_CAPACITY_BY_LEVEL[currentLevel];

  if (!ext.builtPads?.[cfg.rackPadId] && !ext.builtPads?.[cfg.secondaryRackPadId]) {
    return {
      ok: false,
      cost: 0,
      currentLevel,
      nextLevel: currentLevel,
      currentCapacity,
      nextCapacity: currentCapacity,
      reason: 'not_built',
    };
  }
  if (currentLevel >= 3) {
    return {
      ok: false,
      cost: 0,
      currentLevel: 3,
      nextLevel: 3,
      currentCapacity: RACK_CAPACITY_BY_LEVEL[3],
      nextCapacity: RACK_CAPACITY_BY_LEVEL[3],
      reason: 'maxed',
    };
  }
  const nextLevel = (currentLevel + 1) as RackLevel;
  const cost = cfg.rackUpgradeCosts[currentLevel - 1] ?? 0;
  const nextCapacity = RACK_CAPACITY_BY_LEVEL[nextLevel];
  if (state.gold < cost) {
    return {
      ok: false,
      cost,
      currentLevel,
      nextLevel,
      currentCapacity,
      nextCapacity,
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    cost,
    currentLevel,
    nextLevel,
    currentCapacity,
    nextCapacity,
  };
}

export function upgradeWeaponRack(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
): boolean {
  const check = canUpgradeWeaponRack(state, ext, weaponId);
  if (!check.ok) return false;
  state.gold -= check.cost;
  const map = ensureTycoonRackLevelsMap(ext);
  map[weaponId] = check.nextLevel;
  return true;
}

export function getWeaponFactoryInstance(
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
): TycoonFactoryInstance {
  return ensureTycoonFactoriesMap(ext)[weaponId];
}

export function getFactoryStats(level: FactoryLevel): FactoryLevelStats {
  return FACTORY_LEVEL_TABLE[level] ?? FACTORY_LEVEL_TABLE[1];
}

export function getWeaponFactoryStats(
  weaponId: TycoonWeaponId,
  level: FactoryLevel,
): FactoryLevelStats {
  if (weaponId === 'woodenSword') {
    return getFactoryStats(level);
  }
  const row = getWeaponFactoryLevelStats(weaponId, level);
  const nextLv = Math.min(5, level + 1) as FactoryLevel;
  const nextRow = getWeaponFactoryLevelStats(weaponId, nextLv);
  const tierLabelsAr = ['المستوى 1', 'المستوى 2', 'المستوى 3', 'المستوى 4', 'المستوى 5 (الحد الأقصى)'];
  const tierLabelsEn = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5 (MAX)'];
  return {
    level,
    requiredPlayerLevel: row.requiredPlayerLevel,
    buildOrUpgradeCost: level === 1 ? WEAPON_CATALOG[weaponId].factoryPadCost : row.upgradeCost,
    productionSeconds: row.productionSeconds,
    bufferCapacity: row.bufferCapacity,
    upgradeCost: level >= 5 ? 0 : nextRow.upgradeCost,
    nextRequiredPlayerLevel: nextRow.requiredPlayerLevel,
    labelAr: tierLabelsAr[level - 1] ?? 'المستوى 1',
    labelEn: tierLabelsEn[level - 1] ?? 'Level 1',
  };
}

export function getEffectiveFactoryBufferCapacity(factory: TycoonFactoryInstance): number {
  const stats = getWeaponFactoryStats(factory.weaponId, factory.level);
  if (factory.mechanicalDual) {
    return WEAPON_CATALOG[factory.weaponId].mechanicalBufferCapacity;
  }
  return stats.bufferCapacity;
}

export function getFactoryLane2ProductionSeconds(weaponId: TycoonWeaponId): number {
  const lv5Stats = getWeaponFactoryStats(weaponId, 5);
  return lv5Stats.productionSeconds / MECHANICAL_LANE2_SPEED_MULTIPLIER;
}

/**
 * Computes exact synchronized 0..1 progress for the overhead progress bar so
 * crafting + conveyor glide matches `productionSeconds` verbatim.
 */
export function getFactoryCycleProgress01(factory: TycoonFactoryInstance): number {
  if (!factory.built) return 0;
  if (isFactoryAtMaxBuffer(factory)) return 1;
  const stats = getWeaponFactoryStats(factory.weaponId, factory.level);
  const prodSec = Math.max(0.25, stats.productionSeconds);
  const beltDur = Math.min(FACTORY_CONVEYOR_DURATION_SEC, prodSec * 0.35);
  const workSec = Math.max(0.1, prodSec - beltDur);

  const lane1Prog = factory.conveyorActive
    ? (workSec + Math.max(0, Math.min(1, factory.conveyorProgress)) * beltDur) / prodSec
    : Math.max(0, Math.min(1, factory.elapsed / prodSec));

  if (!factory.mechanicalDual) {
    return Math.max(0, Math.min(1, lane1Prog));
  }

  const prod2Sec = Math.max(0.25, prodSec / MECHANICAL_LANE2_SPEED_MULTIPLIER);
  const belt2Dur = Math.min(FACTORY_CONVEYOR_DURATION_SEC, prod2Sec * 0.35);
  const work2Sec = Math.max(0.1, prod2Sec - belt2Dur);
  const lane2Prog = factory.lane2ConveyorActive
    ? (work2Sec + Math.max(0, Math.min(1, factory.lane2ConveyorProgress ?? 0)) * belt2Dur) / prod2Sec
    : Math.max(0, Math.min(1, (factory.lane2Elapsed ?? 0) / prod2Sec));

  return Math.max(0, Math.min(1, Math.max(lane1Prog, lane2Prog)));
}

export function isFactoryAtMaxBuffer(factory: TycoonFactoryInstance): boolean {
  return factory.readyCount >= getEffectiveFactoryBufferCapacity(factory);
}

export function getBuiltWeaponLines(ext: TycoonSaveExtension): TycoonWeaponId[] {
  return TYCOON_WEAPON_ORDER.filter((wid) => {
    const cfg = WEAPON_CATALOG[wid];
    return Boolean(
      ext.builtPads?.[cfg.factoryPadId] &&
        (ext.builtPads?.[cfg.rackPadId] || ext.builtPads?.[cfg.secondaryRackPadId]),
    );
  });
}

export function getBuiltFactoryWeaponIds(ext: TycoonSaveExtension): TycoonWeaponId[] {
  return TYCOON_WEAPON_ORDER.filter((wid) => {
    const cfg = WEAPON_CATALOG[wid];
    return Boolean(ext.builtPads?.[cfg.factoryPadId]);
  });
}

export function getHighestTierBuiltWeapon(ext: TycoonSaveExtension): TycoonWeaponId {
  const built = getBuiltWeaponLines(ext);
  if (built.length > 0) {
    return built[built.length - 1];
  }
  const builtFactories = getBuiltFactoryWeaponIds(ext);
  if (builtFactories.length > 0) {
    return builtFactories[builtFactories.length - 1];
  }
  return 'woodenSword';
}

export function areAllHall1LinesBuilt(ext: TycoonSaveExtension): boolean {
  return HALL_1_WEAPONS.every((wid) => {
    const cfg = WEAPON_CATALOG[wid];
    return Boolean(
      ext.builtPads?.[cfg.factoryPadId] &&
        ext.builtPads?.[cfg.rackPadId] &&
        ext.builtPads?.[cfg.secondaryRackPadId],
    );
  });
}

export interface Hall1ExpansionReadiness {
  ready: boolean;
  factoriesBuilt: number;
  factoriesTotal: number;
  racksBuilt: number;
  racksTotal: number;
  cashierBuilt: boolean;
  hrRoomBuilt: boolean;
  factoriesUpgraded: number;
  racksUpgraded: number;
  playerLevel: number;
  requiredPlayerLevel: number;
}

export function getHall1ExpansionReadiness(ext: TycoonSaveExtension): Hall1ExpansionReadiness {
  const factories = ensureTycoonFactoriesMap(ext);
  const rackLevels = ensureTycoonRackLevelsMap(ext);
  let factoriesBuilt = 0;
  let racksBuilt = 0;
  let factoriesUpgraded = 0;
  let racksUpgraded = 0;

  for (const wid of HALL_1_WEAPONS) {
    const cfg = WEAPON_CATALOG[wid];
    if (ext.builtPads?.[cfg.factoryPadId]) factoriesBuilt += 1;
    if (ext.builtPads?.[cfg.rackPadId]) racksBuilt += 1;
    if (ext.builtPads?.[cfg.secondaryRackPadId]) racksBuilt += 1;
    if ((factories[wid]?.level ?? 1) >= HALL_1_EXPANSION_REQUIRED_FACTORY_LEVEL) {
      factoriesUpgraded += 1;
    }
    if ((rackLevels[wid] ?? 1) >= HALL_1_EXPANSION_REQUIRED_RACK_LEVEL) {
      racksUpgraded += 1;
    }
  }

  const cashierBuilt = Boolean(ext.builtPads?.checkout_counter);
  const hrRoomBuilt = Boolean(ext.builtPads?.hr_room);
  const playerLevel = Math.max(ext.playerLevel ?? 1, getPlayerLevelFromXp(ext.playerXp ?? 0));
  const ready =
    factoriesBuilt === HALL_1_WEAPONS.length &&
    racksBuilt === HALL_1_WEAPONS.length * 2 &&
    cashierBuilt &&
    hrRoomBuilt &&
    factoriesUpgraded === HALL_1_WEAPONS.length &&
    racksUpgraded === HALL_1_WEAPONS.length &&
    playerLevel >= HALL_2_UNLOCK_LEVEL;

  return {
    ready,
    factoriesBuilt,
    factoriesTotal: HALL_1_WEAPONS.length,
    racksBuilt,
    racksTotal: HALL_1_WEAPONS.length * 2,
    cashierBuilt,
    hrRoomBuilt,
    factoriesUpgraded,
    racksUpgraded,
    playerLevel,
    requiredPlayerLevel: HALL_2_UNLOCK_LEVEL,
  };
}

export function areHall1ExpansionRequirementsMet(ext: TycoonSaveExtension): boolean {
  return getHall1ExpansionReadiness(ext).ready;
}

export const STAGE1_COMPLETION_TARGET_LEVEL = 32 as const;

export type World1Stage1MilestoneId =
  | 'hall1_core'
  | 'hall2_wing'
  | 'hall2_core'
  | 'line_upgrades'
  | 'player_level';

export interface World1Stage1Milestone {
  id: World1Stage1MilestoneId;
  labelAr: string;
  labelEn: string;
  current: number;
  target: number;
  weight: number;
  progress01: number;
  done: boolean;
}

export interface World1Stage1CompletionSnapshot {
  completed: boolean;
  progress01: number;
  percent: number;
  milestones: World1Stage1Milestone[];
}

const STAGE1_HALL1_CORE_PADS: readonly TycoonPadId[] = [
  'factory_wooden_sword',
  'rack_wooden_sword',
  'factory_iron_sword',
  'rack_iron_sword',
  'factory_knight_shield',
  'rack_knight_shield',
  'checkout_counter',
  'hr_room',
] as const;

const STAGE1_HALL2_WING_PADS: readonly TycoonPadId[] = [
  'rack_wooden_sword_2',
  'rack_iron_sword_2',
  'rack_knight_shield_2',
  'hall_2_expansion',
] as const;

const STAGE1_HALL2_CORE_PADS: readonly TycoonPadId[] = [
  'factory_battle_axe',
  'rack_battle_axe',
  'checkout_counter_2',
  'factory_royal_bow',
  'rack_royal_bow',
  'factory_arcane_staff',
  'rack_arcane_staff',
] as const;

const STAGE1_UPGRADE_STEPS_TARGET = 8 as const;

export function getWorld1Stage1CompletionProgress(
  ext: TycoonSaveExtension,
): World1Stage1CompletionSnapshot {
  const factories = ensureTycoonFactoriesMap(ext);
  const rackLevels = ensureTycoonRackLevelsMap(ext);

  const countBuilt = (pads: readonly TycoonPadId[]) =>
    pads.reduce((sum, padId) => sum + (ext.builtPads?.[padId] ? 1 : 0), 0);

  const hall1Count = countBuilt(STAGE1_HALL1_CORE_PADS);
  const hall1Target = STAGE1_HALL1_CORE_PADS.length;
  const hall1Ratio = hall1Count / hall1Target;

  const hall2WingCount = countBuilt(STAGE1_HALL2_WING_PADS);
  const hall2WingTarget = STAGE1_HALL2_WING_PADS.length;
  const hall2WingRatio = hall2WingCount / hall2WingTarget;

  const hall2CoreCount = countBuilt(STAGE1_HALL2_CORE_PADS);
  const hall2CoreTarget = STAGE1_HALL2_CORE_PADS.length;
  const hall2CoreRatio = hall2CoreCount / hall2CoreTarget;

  let upgradeStepsRaw = 0;
  for (const wid of TYCOON_WEAPON_ORDER) {
    const cfg = WEAPON_CATALOG[wid];
    if (factories[wid]?.built) {
      upgradeStepsRaw += Math.max(0, (factories[wid].level ?? 1) - 1);
    }
    if (ext.builtPads?.[cfg.rackPadId]) {
      upgradeStepsRaw += Math.max(0, (rackLevels[wid] ?? 1) - 1);
    }
  }
  const upgradeCount = Math.min(STAGE1_UPGRADE_STEPS_TARGET, upgradeStepsRaw);
  const upgradeRatio = upgradeCount / STAGE1_UPGRADE_STEPS_TARGET;

  const xpProg = getXpProgressForLevel(ext.playerXp ?? 0);
  const effectiveLevel = Math.max(ext.playerLevel ?? 1, xpProg.level);
  const levelProgress01 =
    effectiveLevel >= STAGE1_COMPLETION_TARGET_LEVEL
      ? 1
      : Math.max(
          0,
          Math.min(
            1,
            (effectiveLevel - 1 + xpProg.progress01) / (STAGE1_COMPLETION_TARGET_LEVEL - 1),
          ),
        );

  const milestones: World1Stage1Milestone[] = [
    {
      id: 'hall1_core',
      labelAr: 'تجهيز مصانع ورفوف القاعة ١',
      labelEn: 'Complete Hall 1 Workshops & Racks',
      current: hall1Count,
      target: hall1Target,
      weight: 0.25,
      progress01: hall1Ratio,
      done: hall1Count >= hall1Target,
    },
    {
      id: 'hall2_wing',
      labelAr: 'توسعة القاعة الملكية ٢',
      labelEn: 'Unlock Royal Wing (Hall 2)',
      current: hall2WingCount,
      target: hall2WingTarget,
      weight: 0.15,
      progress01: hall2WingRatio,
      done: hall2WingCount >= hall2WingTarget,
    },
    {
      id: 'hall2_core',
      labelAr: 'تجهيز مصانع ورفوف القاعة ٢',
      labelEn: 'Build Hall 2 Royal Workshops',
      current: hall2CoreCount,
      target: hall2CoreTarget,
      weight: 0.30,
      progress01: hall2CoreRatio,
      done: hall2CoreCount >= hall2CoreTarget,
    },
    {
      id: 'line_upgrades',
      labelAr: 'تطوير خطوط الإنتاج والرفوف',
      labelEn: 'Upgrade Factories & Display Racks',
      current: upgradeCount,
      target: STAGE1_UPGRADE_STEPS_TARGET,
      weight: 0.15,
      progress01: upgradeRatio,
      done: upgradeCount >= STAGE1_UPGRADE_STEPS_TARGET,
    },
    {
      id: 'player_level',
      labelAr: 'بلوغ المستوى ٣٢',
      labelEn: 'Reach Level 32',
      current: Math.min(STAGE1_COMPLETION_TARGET_LEVEL, effectiveLevel),
      target: STAGE1_COMPLETION_TARGET_LEVEL,
      weight: 0.15,
      progress01: levelProgress01,
      done: effectiveLevel >= STAGE1_COMPLETION_TARGET_LEVEL,
    },
  ];

  const rawCompleted = milestones.every((m) => m.done);
  const completed = Boolean(ext.world1Stage1Completed || rawCompleted);
  const rawWeightedSum = milestones.reduce((acc, m) => acc + m.weight * m.progress01, 0);
  const progress01 = completed ? 1 : Math.max(0, Math.min(0.99, rawWeightedSum));
  const percent = completed
    ? 100
    : rawWeightedSum <= 0
      ? 0
      : Math.min(99, Math.floor(progress01 * 100 + 1e-6));

  return {
    completed,
    progress01,
    percent,
    milestones,
  };
}

export function evaluateAndLatchStage1Completion(ext: TycoonSaveExtension): {
  completedNow: boolean;
  snapshot: World1Stage1CompletionSnapshot;
} {
  const wasCompleted = Boolean(ext.world1Stage1Completed);
  const snapshot = getWorld1Stage1CompletionProgress(ext);
  if (snapshot.completed && !wasCompleted) {
    ext.world1Stage1Completed = true;
    return {
      completedNow: !ext.world1CoronationShown,
      snapshot: getWorld1Stage1CompletionProgress(ext),
    };
  }
  return { completedNow: false, snapshot };
}

export function canTravelToWorldStage(
  ext: TycoonSaveExtension,
  stageId: WorldStageId,
): boolean {
  if (stageId === 'stage1') return true;
  if (stageId === 'stage2_market') {
    return getWorld1Stage1CompletionProgress(ext).completed;
  }
  return false;
}

function arePadPrerequisitesMet(ext: TycoonSaveExtension, def: TycoonPadDef): boolean {
  // Retired legacy extra-rack pads stay permanently locked/hidden in the 12-rack architecture
  if (def.id === 'extra_rack_hall_1' || def.id === 'extra_rack_hall_2') {
    return false;
  }
  if (def.id === 'hall_2_expansion') {
    return areHall1ExpansionRequirementsMet(ext);
  }
  if (def.prerequisitePad && !ext.builtPads?.[def.prerequisitePad]) {
    return false;
  }
  if (def.prerequisitePads) {
    for (const req of def.prerequisitePads) {
      if (!ext.builtPads?.[req]) return false;
    }
  }
  const requiredLevel = def.requiredPlayerLevel ?? 1;
  const playerLevel = Math.max(ext.playerLevel ?? 1, getPlayerLevelFromXp(ext.playerXp ?? 0));
  if (playerLevel < requiredLevel) {
    return false;
  }
  return true;
}

export function canBuildTycoonPad(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
  padId: TycoonPadId,
): { ok: boolean; cost: number; reason?: 'already_built' | 'prereq_locked' | 'no_gold' } {
  const def = TYCOON_BUILD_PADS[padId];
  if (ext.builtPads[padId]) {
    return { ok: false, cost: 0, reason: 'already_built' };
  }
  if (!arePadPrerequisitesMet(ext, def)) {
    return { ok: false, cost: def.cost, reason: 'prereq_locked' };
  }
  if (state.gold < def.cost) {
    return { ok: false, cost: def.cost, reason: 'no_gold' };
  }
  return { ok: true, cost: def.cost };
}

/**
 * Progressive Surprise Reveal:
 * Pads stay completely hidden until all prerequisites AND player level requirements are met.
 */
export function isPadVisibleForPurchase(ext: TycoonSaveExtension, padId: TycoonPadId): boolean {
  if (padId === 'extra_rack_hall_1' || padId === 'extra_rack_hall_2') return false;
  if (ext.builtPads[padId]) return false;
  const def = TYCOON_BUILD_PADS[padId];
  return arePadPrerequisitesMet(ext, def);
}

export function buildTycoonPad(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  padId: TycoonPadId,
): boolean {
  const check = canBuildTycoonPad(state, ext, padId);
  if (!check.ok) return false;

  state.gold -= check.cost;
  ext.builtPads[padId] = true;

  const factoryWeaponId = getWeaponIdForFactoryPad(padId);
  if (factoryWeaponId) {
    const inst = getWeaponFactoryInstance(ext, factoryWeaponId);
    inst.built = true;
    inst.level = 1;
    inst.elapsed = 0;
    inst.conveyorActive = false;
    inst.conveyorProgress = 0;
  } else if (padId === 'hr_room') {
    state.officeUnlocked = true;
  } else if (padId === 'army_drive_thru') {
    const ad = ensureArmyDriveThruState(ext);
    ad.spawnTimer = 0.25;
  }

  // Grant one-time unlock XP
  if (!ext.xpGrantedFlags) {
    ext.xpGrantedFlags = {};
  }
  if (!ext.xpGrantedFlags[padId]) {
    ext.xpGrantedFlags[padId] = true;
    const xpMap: Record<TycoonPadId, number> = {
      factory_wooden_sword: XP_REWARD_FIRST_FACTORY, // +50 XP
      rack_wooden_sword: XP_REWARD_FIRST_RACK,       // +20 XP
      checkout_counter: XP_REWARD_FIRST_CHECKOUT,    // +20 XP
      hr_room: XP_REWARD_FIRST_HR,                   // +30 XP
      factory_iron_sword: 80,
      rack_iron_sword: 40,
      factory_knight_shield: 120,
      rack_knight_shield: 60,
      rack_wooden_sword_2: 50,
      rack_iron_sword_2: 75,
      rack_knight_shield_2: 100,
      hall_2_expansion: 300,
      factory_battle_axe: 180,
      rack_battle_axe: 90,
      checkout_counter_2: 120,
      factory_royal_bow: 240,
      rack_royal_bow: 120,
      factory_arcane_staff: 320,
      rack_arcane_staff: 160,
      rack_battle_axe_2: 140,
      rack_royal_bow_2: 180,
      rack_arcane_staff_2: 220,
      extra_rack_hall_1: 75,
      extra_rack_hall_2: 200,
      army_drive_thru: 420,
    };
    awardTycoonXp(ext, xpMap[padId] ?? 30);
  }

  return true;
}

export function canUpgradeWeaponFactory(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId = 'woodenSword',
): {
  ok: boolean;
  cost: number;
  nextLevel: FactoryLevel;
  requiredPlayerLevel: number;
  reason?: 'not_built' | 'maxed' | 'level_locked' | 'no_gold';
} {
  const inst = getWeaponFactoryInstance(ext, weaponId);
  if (!inst.built) {
    const lv1 = getWeaponFactoryStats(weaponId, 1);
    return {
      ok: false,
      cost: 0,
      nextLevel: 1,
      requiredPlayerLevel: lv1.requiredPlayerLevel,
      reason: 'not_built',
    };
  }
  if (inst.level >= 5) {
    const lv5 = getWeaponFactoryStats(weaponId, 5);
    return {
      ok: false,
      cost: 0,
      nextLevel: 5,
      requiredPlayerLevel: lv5.requiredPlayerLevel,
      reason: 'maxed',
    };
  }
  const stats = getWeaponFactoryStats(weaponId, inst.level);
  const nextLevel = (inst.level + 1) as FactoryLevel;
  const nextStats = getWeaponFactoryStats(weaponId, nextLevel);
  const playerLevel = Math.max(ext.playerLevel ?? 1, getPlayerLevelFromXp(ext.playerXp));
  if (playerLevel < nextStats.requiredPlayerLevel) {
    return {
      ok: false,
      cost: stats.upgradeCost,
      nextLevel,
      requiredPlayerLevel: nextStats.requiredPlayerLevel,
      reason: 'level_locked',
    };
  }
  if (state.gold < stats.upgradeCost) {
    return {
      ok: false,
      cost: stats.upgradeCost,
      nextLevel,
      requiredPlayerLevel: nextStats.requiredPlayerLevel,
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    cost: stats.upgradeCost,
    nextLevel,
    requiredPlayerLevel: nextStats.requiredPlayerLevel,
  };
}

export function upgradeWeaponFactory(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId = 'woodenSword',
): boolean {
  const check = canUpgradeWeaponFactory(state, ext, weaponId);
  if (!check.ok) return false;

  const inst = getWeaponFactoryInstance(ext, weaponId);
  state.gold -= check.cost;
  inst.level = check.nextLevel;
  // Preserve any active belt weapon & progress smoothly without resetting or spawning duplicate timers
  const nextStats = getWeaponFactoryStats(weaponId, inst.level);
  const beltDur = Math.min(FACTORY_CONVEYOR_DURATION_SEC, nextStats.productionSeconds * 0.35);
  const nextWorkSec = Math.max(0.1, nextStats.productionSeconds - beltDur);
  if (inst.elapsed > nextWorkSec) {
    inst.elapsed = nextWorkSec;
  }
  if (weaponId === 'woodenSword') {
    state.upgrades.craftSpeed = Math.min(6, inst.level);
    state.blacksmiths[0].level = Math.max(state.blacksmiths[0].level, inst.level * 2);
  }
  return true;
}

export function canUpgradeFactoryMechanical(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
): {
  ok: boolean;
  cost: number;
  reason?: 'not_built' | 'needs_level_5' | 'already_upgraded' | 'no_gold';
} {
  const inst = getWeaponFactoryInstance(ext, weaponId);
  const cost = WEAPON_CATALOG[weaponId].mechanicalUpgradeCost;
  if (!inst.built) {
    return { ok: false, cost, reason: 'not_built' };
  }
  if (inst.level < 5) {
    return { ok: false, cost, reason: 'needs_level_5' };
  }
  if (inst.mechanicalDual) {
    return { ok: false, cost: 0, reason: 'already_upgraded' };
  }
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function upgradeFactoryMechanical(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
): boolean {
  const check = canUpgradeFactoryMechanical(state, ext, weaponId);
  if (!check.ok) return false;
  const inst = getWeaponFactoryInstance(ext, weaponId);
  state.gold -= check.cost;
  inst.mechanicalDual = true;
  // Start Lane 2 cleanly without interrupting Lane 1's active weapon
  inst.lane2Elapsed = 0;
  inst.lane2ConveyorActive = false;
  inst.lane2ConveyorProgress = 0;
  return true;
}

export function canUpgradeTycoonFactory(
  state: Pick<ShopSaveState, 'gold'>,
  ext: TycoonSaveExtension,
) {
  return canUpgradeWeaponFactory(state, ext, 'woodenSword');
}

export function upgradeTycoonFactory(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
): boolean {
  return upgradeWeaponFactory(state, ext, 'woodenSword');
}

export interface FactoryTickResult {
  spawnedOnConveyor: boolean;
  spawnedOnLane2?: boolean;
  arrivedAtCollection: boolean;
  pausedAtMax: boolean;
}

export function tickWeaponFactory(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
  dt: number,
): FactoryTickResult {
  const f = getWeaponFactoryInstance(ext, weaponId);
  if (!f.built || dt <= 0) {
    return {
      spawnedOnConveyor: false,
      spawnedOnLane2: false,
      arrivedAtCollection: false,
      pausedAtMax: false,
    };
  }

  const stats = getWeaponFactoryStats(weaponId, f.level);
  const effectiveCap = getEffectiveFactoryBufferCapacity(f);
  const isDual = Boolean(f.mechanicalDual);
  const prod1Sec = Math.max(0.25, stats.productionSeconds);
  const belt1Dur = Math.min(FACTORY_CONVEYOR_DURATION_SEC, prod1Sec * 0.35);
  const work1Sec = Math.max(0.1, prod1Sec - belt1Dur);

  const prod2Sec = Math.max(0.25, prod1Sec / MECHANICAL_LANE2_SPEED_MULTIPLIER);
  const belt2Dur = Math.min(FACTORY_CONVEYOR_DURATION_SEC, prod2Sec * 0.35);
  const work2Sec = Math.max(0.1, prod2Sec - belt2Dur);

  let spawnedOnConveyor = false;
  let spawnedOnLane2 = false;
  let arrivedAtCollection = false;

  // 1A. Advance Lane 1 active weapon gliding to collection tray (holds safely at exit if tray is full)
  if (f.conveyorActive) {
    f.conveyorProgress = Math.min(1, f.conveyorProgress + dt / belt1Dur);
    if (f.conveyorProgress >= 1 && f.readyCount < effectiveCap) {
      f.conveyorActive = false;
      f.conveyorProgress = 0;
      f.readyCount += 1;
      state.readyBuffer[weaponId] = f.readyCount;
      arrivedAtCollection = true;
    }
  }

  // 1B. Advance Lane 2 (Mechanical Dual-Line faster right belt) independently
  if (isDual && f.lane2ConveyorActive) {
    const nextProg = Math.min(1, (f.lane2ConveyorProgress ?? 0) + dt / belt2Dur);
    f.lane2ConveyorProgress = nextProg;
    if (nextProg >= 1 && f.readyCount < effectiveCap) {
      f.lane2ConveyorActive = false;
      f.lane2ConveyorProgress = 0;
      f.readyCount += 1;
      state.readyBuffer[weaponId] = f.readyCount;
      arrivedAtCollection = true;
    }
  }

  // 2. Count total weapons in tray + currently riding belts; pause BOTH lanes safely when full
  let totalReserved =
    f.readyCount +
    (f.conveyorActive ? 1 : 0) +
    (isDual && f.lane2ConveyorActive ? 1 : 0);

  if (f.readyCount >= effectiveCap || totalReserved >= effectiveCap) {
    return {
      spawnedOnConveyor,
      spawnedOnLane2,
      arrivedAtCollection,
      pausedAtMax: f.readyCount >= effectiveCap,
    };
  }

  // 3A. Advance Lane 1 production timer (exact productionSeconds cycle = work1Sec + belt1Dur)
  if (!f.conveyorActive && totalReserved < effectiveCap) {
    f.elapsed += dt;
    if (f.elapsed >= work1Sec) {
      const overflow = Math.max(0, f.elapsed - work1Sec);
      f.elapsed = 0;
      f.conveyorActive = true;
      f.conveyorProgress = Math.min(0.99, overflow / belt1Dur);
      spawnedOnConveyor = true;
      totalReserved += 1;
    }
  }

  // 3B. Advance Lane 2 production timer independently when Mechanical Dual-Line is active
  if (isDual && !f.lane2ConveyorActive && totalReserved < effectiveCap) {
    f.lane2Elapsed = (f.lane2Elapsed ?? 0) + dt;
    if (f.lane2Elapsed >= work2Sec) {
      const overflow = Math.max(0, f.lane2Elapsed - work2Sec);
      f.lane2Elapsed = 0;
      f.lane2ConveyorActive = true;
      f.lane2ConveyorProgress = Math.min(0.99, overflow / belt2Dur);
      spawnedOnLane2 = true;
      totalReserved += 1;
    }
  }

  return {
    spawnedOnConveyor,
    spawnedOnLane2,
    arrivedAtCollection,
    pausedAtMax: f.readyCount >= effectiveCap,
  };
}

/**
 * Advances the automatic Wooden Sword Factory (preserved for backward compatibility).
 */
export function tickTycoonFactory(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  dt: number,
): FactoryTickResult {
  return tickWeaponFactory(state, ext, 'woodenSword', dt);
}

/**
 * Advances all built weapon factories in Hall 1 & Hall 2.
 */
export function tickAllTycoonFactories(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  dt: number,
): Record<TycoonWeaponId, FactoryTickResult> {
  const results = {} as Record<TycoonWeaponId, FactoryTickResult>;
  for (const wid of TYCOON_WEAPON_ORDER) {
    results[wid] = tickWeaponFactory(state, ext, wid, dt);
  }
  return results;
}

/**
 * Picks up as many ready weapons of a specific factory line as the carrier's mixed stack allows.
 */
export function pickupFromWeaponFactoryToStack(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
  currentStack: WeaponId[],
  maxCarryCapacity: number,
): number {
  const f = getWeaponFactoryInstance(ext, weaponId);
  if (!f.built || f.readyCount <= 0) return 0;
  const space = Math.max(0, maxCarryCapacity - currentStack.length);
  if (space <= 0) return 0;

  const toTake = Math.min(space, f.readyCount);
  for (let i = 0; i < toTake; i++) {
    currentStack.push(weaponId);
  }
  f.readyCount -= toTake;
  state.readyBuffer[weaponId] = f.readyCount;
  return toTake;
}

/**
 * Picks up ready Wooden Swords (preserved legacy export).
 */
export function pickupFactorySwordsToStack(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  currentStack: WeaponId[],
  maxCarryCapacity: number,
): number {
  return pickupFromWeaponFactoryToStack(state, ext, 'woodenSword', currentStack, maxCarryCapacity);
}

/**
 * Deposits ONLY matching weapon type from a potentially mixed stack onto that weapon's Display Rack.
 * Uses per-weapon rack capacity (2 -> 4 -> 6) when `maxRackSlots` is omitted.
 */
export function depositMatchingWeaponFromStackToRack(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  weaponId: TycoonWeaponId,
  currentStack: WeaponId[],
  maxRackSlots?: number,
): boolean {
  const cfg = WEAPON_CATALOG[weaponId];
  if (!ext.builtPads[cfg.rackPadId] && !ext.builtPads[cfg.secondaryRackPadId]) return false;
  if (currentStack.length === 0) return false;
  const effectiveRackCap = maxRackSlots ?? getRackCapacityForWeapon(ext, weaponId);
  const currentOnRack = state.inventory[weaponId] ?? 0;
  if (currentOnRack >= effectiveRackCap) return false;

  const idx = currentStack.lastIndexOf(weaponId);
  if (idx === -1) return false;
  currentStack.splice(idx, 1);
  state.inventory[weaponId] = currentOnRack + 1;
  return true;
}

/**
 * Deposits one wooden sword from the carrier's stack onto the Wooden Sword Display Rack.
 */
export function depositOneSwordFromStackToRack(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  currentStack: WeaponId[],
  maxRackSlots?: number,
): boolean {
  return depositMatchingWeaponFromStackToRack(state, ext, 'woodenSword', currentStack, maxRackSlots);
}

export interface SmartEmployeeTask {
  action: 'deliver' | 'pickup' | 'idle';
  weaponId: TycoonWeaponId | null;
}

export interface SmartEmployeeTaskOptions {
  /** Number of weapons already carried by OTHER workers heading to each rack */
  reservedRackDeliveries?: Partial<Record<TycoonWeaponId, number>>;
  /** Number of active customers currently waiting/browsing at each weapon rack */
  waitingCustomerCounts?: Partial<Record<TycoonWeaponId, number>>;
}

/**
 * Smart HR Employee task allocator for Employees 2..5 with full Task Reservation:
 * - Prevents multiple workers from dogpiling the same factory or over-delivering to the same rack.
 * - Strongly prioritizes empty racks and racks with waiting customers.
 * - Uses each weapon's individual upgraded Display Rack capacity (2 -> 4 -> 6) unless overridden.
 */
export function assignSmartEmployeeTask(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  currentStack: WeaponId[],
  maxRackSlots?: number,
  claimedPickupCounts: Partial<Record<TycoonWeaponId, number>> = {},
  options?: SmartEmployeeTaskOptions,
): SmartEmployeeTask {
  const builtLines = getBuiltWeaponLines(ext);
  if (builtLines.length === 0) {
    return { action: 'idle', weaponId: null };
  }

  const getCapFor = (wid: TycoonWeaponId): number =>
    typeof maxRackSlots === 'number' ? maxRackSlots : getRackCapacityForWeapon(ext, wid);
  const reservedDeliveries = options?.reservedRackDeliveries ?? {};
  const waitingCounts = options?.waitingCustomerCounts ?? {};

  // 1. If carrying any weapon whose rack has open space, deliver to the highest-urgency matching rack first
  if (currentStack.length > 0) {
    let bestDeliver: TycoonWeaponId | null = null;
    let bestDeliverScore = -Infinity;
    for (const wid of builtLines) {
      if (!currentStack.includes(wid)) continue;
      const onRack = state.inventory[wid] ?? 0;
      const cap = getCapFor(wid);
      if (onRack >= cap) continue;

      const incoming = reservedDeliveries[wid] ?? 0;
      const waiting = waitingCounts[wid] ?? 0;
      const effectiveSpace = Math.max(0, cap - onRack - incoming);
      const score =
        (onRack === 0 ? 55 : 0) +
        waiting * 45 +
        effectiveSpace * 16 +
        (cap - onRack) * 8 -
        incoming * 18;
      if (score > bestDeliverScore) {
        bestDeliverScore = score;
        bestDeliver = wid;
      }
    }
    if (bestDeliver) {
      return { action: 'deliver', weaponId: bestDeliver };
    }
  }

  // 2. Choose the best built factory line to pick up from with strict Task Reservation:
  //    skip lines whose rack deficit is already fully covered by incoming workers,
  //    or whose ready factory stock is already fully claimed by other workers en route.
  let bestPickup: TycoonWeaponId | null = null;
  let bestScore = -Infinity;

  for (const wid of builtLines) {
    const f = getWeaponFactoryInstance(ext, wid);
    const onRack = state.inventory[wid] ?? 0;
    const cap = getCapFor(wid);
    const rawDeficit = Math.max(0, cap - onRack);
    if (rawDeficit <= 0 || f.readyCount <= 0) continue;

    const incomingReserved = reservedDeliveries[wid] ?? 0;
    const effectiveDeficit = Math.max(0, rawDeficit - incomingReserved);
    if (effectiveDeficit <= 0) continue;

    const alreadyClaimed = claimedPickupCounts[wid] ?? 0;
    // Task Reservation: never send a second worker to a factory whose ready stock is already claimed
    if (alreadyClaimed > 0 && f.readyCount <= alreadyClaimed) continue;

    const waiting = waitingCounts[wid] ?? 0;
    const emptyBonus = onRack === 0 ? 55 : 0;
    const waitingBonus = waiting * 45;
    const fillRatioUrgency = (effectiveDeficit / Math.max(1, cap)) * 32;
    const readyBonus = Math.min(20, (f.readyCount - alreadyClaimed) * 4);
    const tierBonus = WEAPON_CATALOG[wid].index * 2.5;
    const crowdPenalty = alreadyClaimed * 55;

    const score =
      emptyBonus + waitingBonus + fillRatioUrgency + readyBonus + tierBonus - crowdPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestPickup = wid;
    }
  }

  if (bestPickup) {
    return { action: 'pickup', weaponId: bestPickup };
  }

  return { action: 'idle', weaponId: null };
}

export interface TreasurerCashPileCandidate {
  id: 1 | 2 | 3;
  gold: number;
  x: number;
  z: number;
}

/**
 * Selects the optimal cash pile for Employee 6 (Treasurer / أمين الخزينة):
 * - Strongly prioritizes the LARGEST gold pile first.
 * - Uses mild distance tie-breaking and current-target stickiness to prevent erratic wandering/oscillation.
 */
export function pickBestTreasurerCashPile(
  piles: ReadonlyArray<TreasurerCashPileCandidate>,
  fromX: number,
  fromZ: number,
  currentTargetId?: 1 | 2 | 3 | null,
): 1 | 2 | 3 | null {
  let bestId: 1 | 2 | 3 | null = null;
  let bestScore = -Infinity;

  for (const p of piles) {
    if (p.gold <= 0) continue;
    const dist = Math.hypot(fromX - p.x, fromZ - p.z);
    // Stickiness bonus prevents mid-walk oscillation when two piles are similar in size
    const stickyBonus = currentTargetId === p.id ? Math.max(20, p.gold * 0.2) : 0;
    // Gold value dominates distance so the largest gold pile is always collected first
    const score = p.gold * 2.0 + stickyBonus - dist * 0.45;
    if (score > bestScore) {
      bestScore = score;
      bestId = p.id;
    }
  }

  return bestId;
}

/**
 * Formats a timestamp as YYYY-MM-DD in local time for Daily Login tracking.
 */
export function formatLocalDateKey(timestampMs = Date.now()): string {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function canClaimStarterBonus(ext: TycoonSaveExtension): boolean {
  return !ext.starterBonusClaimed;
}

export function claimStarterBonus(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  nowMs = Date.now(),
): number {
  if (ext.starterBonusClaimed) return 0;
  ext.starterBonusClaimed = true;
  ext.lastDailyLoginDate = formatLocalDateKey(nowMs);
  ext.dailyStreak = 1;
  state.gold += TYCOON_FIRST_LOGIN_BONUS;
  return TYCOON_FIRST_LOGIN_BONUS;
}

export function canClaimDailyLoginReward(
  ext: TycoonSaveExtension,
  nowMs = Date.now(),
): boolean {
  if (!ext.starterBonusClaimed) return false;
  const todayKey = formatLocalDateKey(nowMs);
  return ext.lastDailyLoginDate !== todayKey;
}

export function claimDailyLoginReward(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  nowMs = Date.now(),
): number {
  if (!canClaimDailyLoginReward(ext, nowMs)) return 0;
  const todayKey = formatLocalDateKey(nowMs);
  ext.lastDailyLoginDate = todayKey;
  ext.dailyStreak = (ext.dailyStreak ?? 1) + 1;
  const reward = TYCOON_DAILY_LOGIN_REWARD + Math.min(125, (ext.dailyStreak - 1) * 25);
  state.gold += reward;
  return reward;
}

/**
 * Computes balanced Offline Earnings when the player returns after being away.
 */
export function calculateOfflineEarnings(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  nowMs = Date.now(),
): { gold: number; awaySeconds: number } {
  if (!ext.factory.built || !ext.builtPads.rack_wooden_sword || !ext.builtPads.checkout_counter) {
    return { gold: 0, awaySeconds: 0 };
  }
  const prevMs = ext.lastActiveTimestampMs || nowMs;
  const rawSeconds = Math.floor((nowMs - prevMs) / 1000);
  if (rawSeconds < 60) {
    return { gold: 0, awaySeconds: rawSeconds };
  }
  const cappedSeconds = Math.min(7200, rawSeconds);
  const stats = getFactoryStats(ext.factory.level);
  const swordSellPrice = 15 * (1 + 0.2 * Math.max(0, (state.productLevels.woodenSword ?? 1) - 1));
  const emp1Hired = ext.employees?.[1]?.hired || state.staff.cashier.hired;
  const emp2Hired = ext.employees?.[2]?.hired || state.staff.stocker.hired;
  const automationFactor = (emp2Hired ? 0.5 : 0.15) + (emp1Hired ? 0.5 : 0.15);
  const swordsPerSecond = (1 / stats.productionSeconds) * 0.25 * automationFactor;
  const earned = Math.max(15, Math.min(600, Math.round(cappedSeconds * swordsPerSecond * swordSellPrice)));
  return { gold: earned, awaySeconds: cappedSeconds };
}

export function claimOfflineEarnings(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  nowMs = Date.now(),
): number {
  const amount = Math.max(0, Math.round(ext.pendingOfflineGold));
  if (amount <= 0) return 0;
  state.gold += amount;
  state.totalRevenue += amount;
  state.totalProfit += amount;
  ext.pendingOfflineGold = 0;
  ext.pendingOfflineSeconds = 0;
  ext.lastActiveTimestampMs = nowMs;
  return amount;
}

/**
 * Resets a ShopSaveState into the clean Empty Shop Tycoon start:
 * - 150 starting coins (+ 50 starter bonus waiting to be claimed = 200 total)
 * - 0 pre-built factories, 0 weapons on racks, 0 hired staff, HR room locked
 */
export function resetToEmptyTycoonShop(
  state: ShopSaveState,
  nowMs = Date.now(),
): TycoonSaveExtension {
  const ext = createInitialTycoonExtension(nowMs);
  state.gold = TYCOON_INITIAL_GOLD;
  state.totalRevenue = 0;
  state.totalProfit = 0;
  state.totalCraftSpent = 0;
  state.totalSalariesPaid = 0;
  state.customersServed = 0;
  state.weaponsSoldCount = 0;
  state.customersLeftWithoutBuying = 0;
  state.regularSalesRevenue = 0;
  state.goldenSalesRevenue = 0;
  state.officeUnlocked = false;
  state.activeCraft = null;
  state.craftQueue = [];

  for (const key of Object.keys(state.inventory) as WeaponId[]) {
    state.inventory[key] = 0;
    state.readyBuffer[key] = 0;
    state.soldByWeapon[key] = 0;
  }

  state.staff.cashier = { hired: false, level: 1, autoActive: true };
  state.staff.stocker = { hired: false, level: 1, autoActive: true };
  state.staff.producer = { hired: false, level: 1, autoActive: false };

  for (const b of state.blacksmiths) {
    b.activeCraft = null;
    b.craftQueue = [];
    b.autoActive = false;
  }

  state.playerPos = {
    x: SHOP_LAYOUT.playerSpawn.x,
    z: SHOP_LAYOUT.playerSpawn.z,
    rotY: 0,
  };
  state.layoutVersion = SHOP_LAYOUT_VERSION;
  state.tycoon = ext;
  return ext;
}

/**
 * Ensures `state.tycoon` is present and valid, migrating older saves seamlessly.
 */
export function ensureTycoonModeState(
  state: ShopSaveState,
  nowMs = Date.now(),
): TycoonSaveExtension {
  if (!state.tycoon || !state.tycoon.tycoonModeInitialized) {
    return resetToEmptyTycoonShop(state, nowMs);
  }
  const ext = state.tycoon;

  if (typeof ext.playerXp !== 'number' || Number.isNaN(ext.playerXp)) {
    ext.playerXp = 0;
  }
  ext.playerLevel = getPlayerLevelFromXp(ext.playerXp);

  if (!ext.xpGrantedFlags) {
    ext.xpGrantedFlags = {
      factory_wooden_sword: Boolean(ext.builtPads?.factory_wooden_sword),
      rack_wooden_sword: Boolean(ext.builtPads?.rack_wooden_sword),
      checkout_counter: Boolean(ext.builtPads?.checkout_counter),
      hr_room: Boolean(ext.builtPads?.hr_room),
    };
  }

  if (typeof ext.playerSpeedLevel !== 'number' || Number.isNaN(ext.playerSpeedLevel) || ext.playerSpeedLevel < 0) {
    ext.playerSpeedLevel = 0;
  } else if (ext.playerSpeedLevel > MAX_PLAYER_SPEED_UPGRADE_LEVEL) {
    ext.playerSpeedLevel = MAX_PLAYER_SPEED_UPGRADE_LEVEL;
  }

  if (!ext.employees) {
    const u1 = Math.max(0, Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, (state.staff?.cashier?.level ?? 1) - 1)) as EmployeeUpgradeLevel;
    const u2 = Math.max(0, Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, (state.staff?.stocker?.level ?? 1) - 1)) as EmployeeUpgradeLevel;
    const u3 = Math.max(0, Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, (state.staff?.producer?.level ?? 1) - 1)) as EmployeeUpgradeLevel;
    ext.employees = {
      1: {
        id: 1,
        hired: Boolean(state.staff?.cashier?.hired),
        speedLevel: u1,
        carryLevel: u1,
        upgrades: u1,
      },
      2: {
        id: 2,
        hired: Boolean(state.staff?.stocker?.hired),
        speedLevel: u2,
        carryLevel: u2,
        upgrades: u2,
      },
      3: {
        id: 3,
        hired: Boolean(state.staff?.producer?.hired),
        speedLevel: u3,
        carryLevel: u3,
        upgrades: u3,
      },
      4: { id: 4, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      5: { id: 5, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      6: { id: 6, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      7: { id: 7, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
      8: { id: 8, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 },
    };
  } else {
    const hadEmployee8 = Boolean(ext.employees[8]);
    for (const id of EMPLOYEE_IDS) {
      if (!ext.employees[id]) {
        ext.employees[id] = { id, hired: false, speedLevel: 0, carryLevel: 0, upgrades: 0 };
      } else {
        const legacyUpgrades = Math.max(
          0,
          Math.min(MAX_EMPLOYEE_UPGRADE_LEVEL, Math.floor(ext.employees[id].upgrades ?? 0)),
        ) as EmployeeUpgradeLevel;
        const speedLv = Math.max(
          0,
          Math.min(
            MAX_EMPLOYEE_UPGRADE_LEVEL,
            Math.floor(
              typeof ext.employees[id].speedLevel === 'number'
                ? ext.employees[id].speedLevel
                : legacyUpgrades,
            ),
          ),
        ) as EmployeeUpgradeLevel;
        const carryLv = Math.max(
          0,
          Math.min(
            MAX_EMPLOYEE_UPGRADE_LEVEL,
            Math.floor(
              typeof ext.employees[id].carryLevel === 'number'
                ? ext.employees[id].carryLevel
                : legacyUpgrades,
            ),
          ),
        ) as EmployeeUpgradeLevel;
        ext.employees[id].speedLevel = speedLv;
        ext.employees[id].carryLevel = carryLv;
        ext.employees[id].upgrades = Math.max(speedLv, carryLv) as EmployeeUpgradeLevel;
      }
    }
    // Migrate legacy saves where Cashier #2 was staffed by Cashier #1 automatically
    if (!hadEmployee8 && ext.builtPads?.checkout_counter_2 && ext.employees[1]?.hired) {
      ext.employees[8].hired = true;
      ext.employees[8].speedLevel = ext.employees[1].speedLevel ?? 0;
      ext.employees[8].carryLevel = ext.employees[1].carryLevel ?? 0;
      ext.employees[8].upgrades = ext.employees[1].upgrades ?? 0;
    }
  }

  // Migrate builtPads, factories map, rackLevels, armyDriveThru & extraShelves safely without resetting progress
  const defaultPads = createEmptyBuiltPadsMap();
  ext.builtPads = { ...defaultPads, ...(ext.builtPads ?? {}) };
  if (typeof ext.cashPile2Gold !== 'number' || Number.isNaN(ext.cashPile2Gold)) {
    ext.cashPile2Gold = 0;
  }
  ensureArmyDriveThruState(ext);
  ensureExtraDisplayShelvesState(ext);
  const factories = ensureTycoonFactoriesMap(ext);
  const rackLevels = ensureTycoonRackLevelsMap(ext);

  syncLegacyStaffFromEmployees(state, ext);

  // Clamp readyCount & rack inventory cleanly on reload without duplicating in-flight weapons
  for (const wid of TYCOON_WEAPON_ORDER) {
    const inst = factories[wid];
    const maxCap = getEffectiveFactoryBufferCapacity(inst);
    inst.readyCount = Math.max(0, Math.min(maxCap, Math.floor(inst.readyCount || 0)));
    // Clamp conveyor progress safely (if it was at/past 1.0 when saved while full, keep it held without double-crediting)
    inst.conveyorProgress = Math.max(0, Math.min(1, Number.isFinite(inst.conveyorProgress) ? inst.conveyorProgress : 0));
    inst.lane2ConveyorProgress = Math.max(
      0,
      Math.min(1, Number.isFinite(inst.lane2ConveyorProgress ?? 0) ? (inst.lane2ConveyorProgress ?? 0) : 0),
    );
    state.readyBuffer[wid] = inst.readyCount;

    // Preserve legacy rack stock without losing player weapons; upgrade rack level if legacy save held >2 per rack
    const inv = Math.max(0, Math.floor(state.inventory[wid] ?? 0));
    const builtRacks = Math.max(1, getBuiltRackCountForWeapon(ext, wid));
    if (inv > 4 * builtRacks && rackLevels[wid] < 3) {
      rackLevels[wid] = 3;
    } else if (inv > 2 * builtRacks && rackLevels[wid] < 2) {
      rackLevels[wid] = 2;
    }
  }
  state.officeUnlocked = Boolean(ext.builtPads.hr_room);

  if (ext.sandboxBoostBackup) {
    const bGold = Number.isFinite(ext.sandboxBoostBackup.gold)
      ? Math.max(0, ext.sandboxBoostBackup.gold)
      : 0;
    const bXp = Number.isFinite(ext.sandboxBoostBackup.playerXp)
      ? Math.max(0, Math.floor(ext.sandboxBoostBackup.playerXp))
      : 0;
    ext.sandboxBoostBackup = {
      gold: bGold,
      playerXp: bXp,
      playerLevel: getPlayerLevelFromXp(bXp),
    };
  }

  // Normalize & migrate World 1 Stage 1 completion + World Map travel fields safely
  const stage1Snapshot = getWorld1Stage1CompletionProgress(ext);
  ext.world1Stage1Completed = Boolean(ext.world1Stage1Completed || stage1Snapshot.completed);
  ext.world1CoronationShown = Boolean(ext.world1CoronationShown);
  ext.world1MapBadgeDismissed = Boolean(ext.world1MapBadgeDismissed);
  ext.grandMarketVisited = Boolean(ext.grandMarketVisited);
  ext.activeWorldStage =
    ext.activeWorldStage === 'stage2_market' && ext.world1Stage1Completed
      ? 'stage2_market'
      : 'stage1';

  const rawS2Pos = ext.stage2PlayerPos;
  const s2x =
    rawS2Pos && typeof rawS2Pos.x === 'number' && Number.isFinite(rawS2Pos.x)
      ? Math.max(-13.0, Math.min(13.0, rawS2Pos.x))
      : GRAND_MARKET_STREET_SPAWN_LOCAL.x;
  const s2z =
    rawS2Pos && typeof rawS2Pos.z === 'number' && Number.isFinite(rawS2Pos.z)
      ? Math.max(-11.0, Math.min(11.0, rawS2Pos.z))
      : GRAND_MARKET_STREET_SPAWN_LOCAL.z;
  const s2RotY =
    rawS2Pos && typeof rawS2Pos.rotY === 'number' && Number.isFinite(rawS2Pos.rotY)
      ? rawS2Pos.rotY
      : GRAND_MARKET_STREET_SPAWN_LOCAL.rotY;
  ext.stage2PlayerPos = { x: s2x, z: s2z, rotY: s2RotY };
  ext.grandMarket = sanitizeGrandMarketWorldState(ext.grandMarket);

  // Calculate offline earnings if away >= 60s
  const offline = calculateOfflineEarnings(state, ext, nowMs);
  if (offline.gold > 0) {
    ext.pendingOfflineGold = offline.gold;
    ext.pendingOfflineSeconds = offline.awaySeconds;
  }
  ext.lastActiveTimestampMs = nowMs;
  migrateSaveToUnifiedLayout(state);
  return ext;
}

export function ensureGrandMarketWorldState(ext: TycoonSaveExtension): GrandMarketWorldState {
  if (!ext.grandMarket) {
    ext.grandMarket = createInitialGrandMarketWorldState();
  } else {
    ext.grandMarket = sanitizeGrandMarketWorldState(ext.grandMarket);
  }
  return ext.grandMarket;
}

// ============================================================================
// SANDBOX / TEST BOOST MODE (TEMPORARY SETTINGS TOGGLE)
// ============================================================================
export const SANDBOX_TEST_GOLD = 10_000_000;
export const SANDBOX_TEST_LEVEL = MAX_PLAYER_LEVEL;
export const SANDBOX_TEST_XP = PLAYER_LEVEL_XP_TABLE[MAX_PLAYER_LEVEL];

export function isSandboxTestBoostActive(ext?: TycoonSaveExtension | null): boolean {
  return Boolean(ext?.sandboxBoostBackup);
}

/**
 * Enables Sandbox/Test Boost:
 * 1) Backs up ONLY current gold and current player XP/level.
 * 2) Sets gold to 10,000,000 and player level to 50.
 * 3) Never buys, builds, or upgrades any factory, rack, employee, or pad automatically.
 */
export function enableSandboxTestBoost(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
): boolean {
  if (ext.sandboxBoostBackup) return false;
  const safeXp = Math.max(0, Math.floor(Number.isFinite(ext.playerXp) ? ext.playerXp : 0));
  ext.sandboxBoostBackup = {
    gold: Math.max(0, Number.isFinite(state.gold) ? state.gold : 0),
    playerXp: safeXp,
    playerLevel: getPlayerLevelFromXp(safeXp),
  };
  state.gold = SANDBOX_TEST_GOLD;
  ext.playerXp = SANDBOX_TEST_XP;
  ext.playerLevel = SANDBOX_TEST_LEVEL;
  return true;
}

/**
 * Disables Sandbox/Test Boost:
 * 1) Restores ONLY the backed-up gold and player XP/level from real play.
 * 2) Preserves all factories, racks, employees, and upgrades built or upgraded manually while active.
 */
export function disableSandboxTestBoost(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
): boolean {
  const backup = ext.sandboxBoostBackup;
  if (!backup) return false;
  state.gold = Math.max(0, Number.isFinite(backup.gold) ? backup.gold : 0);
  const restoredXp = Math.max(0, Math.floor(Number.isFinite(backup.playerXp) ? backup.playerXp : 0));
  ext.playerXp = restoredXp;
  ext.playerLevel = getPlayerLevelFromXp(restoredXp);
  delete ext.sandboxBoostBackup;
  return true;
}

export function toggleSandboxTestBoost(
  state: ShopSaveState,
  ext: TycoonSaveExtension,
  enabled?: boolean,
): boolean {
  const target = enabled ?? !isSandboxTestBoostActive(ext);
  return target ? enableSandboxTestBoost(state, ext) : disableSandboxTestBoost(state, ext);
}

