import type { ShopSaveState, WeaponId } from './types';
import { getUnifiedCounterBayLayout, SHOP_LAYOUT } from './shopLayoutConfig';

export type TycoonWeaponId =
  | 'woodenSword'
  | 'ironSword'
  | 'knightShield'
  | 'battleAxe'
  | 'royalBow'
  | 'arcaneStaff';

export type TycoonFactoryPadId =
  | 'factory_wooden_sword'
  | 'factory_iron_sword'
  | 'factory_knight_shield'
  | 'factory_battle_axe'
  | 'factory_royal_bow'
  | 'factory_arcane_staff';

export type TycoonPrimaryRackPadId =
  | 'rack_wooden_sword'
  | 'rack_iron_sword'
  | 'rack_knight_shield'
  | 'rack_battle_axe'
  | 'rack_royal_bow'
  | 'rack_arcane_staff';

export type TycoonSecondaryRackPadId =
  | 'rack_wooden_sword_2'
  | 'rack_iron_sword_2'
  | 'rack_knight_shield_2'
  | 'rack_battle_axe_2'
  | 'rack_royal_bow_2'
  | 'rack_arcane_staff_2';

export type TycoonRackPadId = TycoonPrimaryRackPadId | TycoonSecondaryRackPadId;

export type TycoonFactoryThemeKind =
  | 'wooden_press'
  | 'iron_forge'
  | 'shield_press'
  | 'axe_hammer'
  | 'fletcher_bow'
  | 'arcane_reactor';

export interface WeaponFactoryLevelRow {
  level: number;
  productionSeconds: number;
  bufferCapacity: number;
  upgradeCost: number;
  requiredPlayerLevel: number;
}

export interface WeaponLineConfig {
  index: 1 | 2 | 3 | 4 | 5 | 6;
  hall: 1 | 2;
  weaponId: TycoonWeaponId;
  factoryPadId: TycoonFactoryPadId;
  rackPadId: TycoonPrimaryRackPadId;
  secondaryRackPadId: TycoonSecondaryRackPadId;
  nameAr: string;
  nameEn: string;
  factoryNameAr: string;
  factoryNameEn: string;
  rackNameAr: string;
  rackNameEn: string;
  secondaryRackNameAr: string;
  secondaryRackNameEn: string;
  unlockLevel: number;
  secondaryRackUnlockLevel: number;
  prerequisiteWeaponId: TycoonWeaponId | null;
  requiresHall2: boolean;
  factoryPadCost: number;
  rackPadCost: number;
  secondaryRackPadCost: number;
  baseSellPrice: number;
  /** Per-weapon Display Rack capacity upgrade costs: [Lv.1->2 (2->4 per rack), Lv.2->3 (4->6 per rack)] */
  rackUpgradeCosts: readonly [number, number];
  /** Mechanical Dual-Line Factory upgrade cost (unlocked ONLY after Factory reaches Lv.5 MAX) */
  mechanicalUpgradeCost: number;
  /** Collection tray capacity once Mechanical Dual-Line is unlocked (8 slots) */
  mechanicalBufferCapacity: number;
  levels: readonly WeaponFactoryLevelRow[];
  /** World-space factory machine & collection layout */
  factoryX: number;
  machineZ: number;
  collectionZ: number;
  factoryPadPos: { x: number; z: number };
  /** Primary display rack world-space position */
  rackX: number;
  rackZ: number;
  rackPadPos: { x: number; z: number };
  rackStandSpot: { x: number; z: number };
  /** Secondary center-plaza display rack world-space position */
  secondaryRackX: number;
  secondaryRackZ: number;
  secondaryRackPadPos: { x: number; z: number };
  secondaryRackStandSpot: { x: number; z: number };
  /** Whether this rack uses the legacy pre-built t1SwordRackGroup in models.ts */
  usesLegacyTier1Rack: boolean;
  /** Visual theme palette for factory machine, rack accent & HUD pills */
  themeKind: TycoonFactoryThemeKind;
  primaryHex: number;
  secondaryHex: number;
  accentHex: number;
  glowHex: number;
  badgeColorCss: string;
  /** XP granted per sold weapon */
  saleXp: number;
}

export const TYCOON_WEAPON_ORDER: readonly TycoonWeaponId[] = [
  'woodenSword',
  'ironSword',
  'knightShield',
  'battleAxe',
  'royalBow',
  'arcaneStaff',
] as const;

export const HALL_1_WEAPONS: readonly TycoonWeaponId[] = [
  'woodenSword',
  'ironSword',
  'knightShield',
] as const;

export const HALL_2_WEAPONS: readonly TycoonWeaponId[] = [
  'battleAxe',
  'royalBow',
  'arcaneStaff',
] as const;

export const HALL_2_UNLOCK_LEVEL = 15;
export const HALL_2_EXPANSION_COST = 12_000;
export const HALL_2_EXPANSION_PAD_POS = SHOP_LAYOUT.pads.hall2Expansion;
/** Minimum Hall 1 factory & rack level required before Expansion Pad appears */
export const HALL_1_EXPANSION_REQUIRED_FACTORY_LEVEL = 2;
export const HALL_1_EXPANSION_REQUIRED_RACK_LEVEL = 2;

export const CASHIER_2_COST = 8_000;
export const CASHIER_2_PAD_POS = SHOP_LAYOUT.counters[2].cashierPadPos;
export const CASHIER_2_STAND_SPOT = SHOP_LAYOUT.counters[2].cashierStandSpot;
export const CASHIER_2_CASH_PILE_POS = SHOP_LAYOUT.counters[2].cashPilePos;
export const CASHIER_2_QUEUE_SLOTS: ReadonlyArray<{ x: number; z: number }> =
  SHOP_LAYOUT.counters[2].queueSlots;

export const WEAPON_CATALOG: Record<TycoonWeaponId, WeaponLineConfig> = {
  // #1 Wooden Sword — Hall 1
  woodenSword: {
    index: 1,
    hall: 1,
    weaponId: 'woodenSword',
    factoryPadId: 'factory_wooden_sword',
    rackPadId: 'rack_wooden_sword',
    secondaryRackPadId: 'rack_wooden_sword_2',
    nameAr: 'السيف الخشبي',
    nameEn: 'Wooden Sword',
    factoryNameAr: 'مصنع السيوف الخشبية',
    factoryNameEn: 'Wooden Sword Factory',
    rackNameAr: 'رف السيوف الخشبية',
    rackNameEn: 'Wooden Sword Rack',
    secondaryRackNameAr: 'رف السيوف الخشبية الإضافي',
    secondaryRackNameEn: 'Wooden Sword Rack #2',
    unlockLevel: 1,
    secondaryRackUnlockLevel: 9,
    prerequisiteWeaponId: null,
    requiresHall2: false,
    factoryPadCost: 50,
    rackPadCost: 75,
    secondaryRackPadCost: 450,
    baseSellPrice: 50,
    rackUpgradeCosts: [160, 480],
    mechanicalUpgradeCost: 2_500,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 8.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 1 },
      { level: 2, productionSeconds: 7.0, bufferCapacity: 4, upgradeCost: 120, requiredPlayerLevel: 2 },
      { level: 3, productionSeconds: 5.0, bufferCapacity: 5, upgradeCost: 320, requiredPlayerLevel: 5 },
      { level: 4, productionSeconds: 4.0, bufferCapacity: 5, upgradeCost: 700, requiredPlayerLevel: 9 },
      { level: 5, productionSeconds: 3.0, bufferCapacity: 6, upgradeCost: 1500, requiredPlayerLevel: 14 },
    ],
    factoryX: SHOP_LAYOUT.factories.woodenSword.factoryX,
    machineZ: SHOP_LAYOUT.factories.woodenSword.machineZ,
    collectionZ: SHOP_LAYOUT.factories.woodenSword.collectionZ,
    factoryPadPos: SHOP_LAYOUT.factories.woodenSword.padPos,
    rackX: getUnifiedCounterBayLayout('woodenSword', 1).x,
    rackZ: getUnifiedCounterBayLayout('woodenSword', 1).z,
    rackPadPos: getUnifiedCounterBayLayout('woodenSword', 1).padPos,
    rackStandSpot: getUnifiedCounterBayLayout('woodenSword', 1).standSpot,
    secondaryRackX: getUnifiedCounterBayLayout('woodenSword', 2).x,
    secondaryRackZ: getUnifiedCounterBayLayout('woodenSword', 2).z,
    secondaryRackPadPos: getUnifiedCounterBayLayout('woodenSword', 2).padPos,
    secondaryRackStandSpot: getUnifiedCounterBayLayout('woodenSword', 2).standSpot,
    usesLegacyTier1Rack: false,
    themeKind: 'wooden_press',
    primaryHex: 0x25426f,
    secondaryHex: 0xb97a3e,
    accentHex: 0xf59e0b,
    glowHex: 0x38bdf8,
    badgeColorCss: '#d97706',
    saleXp: 12,
  },

  // #2 Iron Sword — Hall 1
  ironSword: {
    index: 2,
    hall: 1,
    weaponId: 'ironSword',
    factoryPadId: 'factory_iron_sword',
    rackPadId: 'rack_iron_sword',
    secondaryRackPadId: 'rack_iron_sword_2',
    nameAr: 'السيف الحديدي',
    nameEn: 'Iron Sword',
    factoryNameAr: 'مسبك السيوف الحديدية',
    factoryNameEn: 'Iron Sword Forge',
    rackNameAr: 'رف السيوف الحديدية',
    rackNameEn: 'Iron Sword Rack',
    secondaryRackNameAr: 'رف السيوف الحديدية الإضافي',
    secondaryRackNameEn: 'Iron Sword Rack #2',
    unlockLevel: 4,
    secondaryRackUnlockLevel: 10,
    prerequisiteWeaponId: 'woodenSword',
    requiresHall2: false,
    factoryPadCost: 650,
    rackPadCost: 220,
    secondaryRackPadCost: 1_100,
    baseSellPrice: 200,
    rackUpgradeCosts: [900, 2_800],
    mechanicalUpgradeCost: 16_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 12.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 4 },
      { level: 2, productionSeconds: 10.0, bufferCapacity: 4, upgradeCost: 1000, requiredPlayerLevel: 6 },
      { level: 3, productionSeconds: 8.0, bufferCapacity: 5, upgradeCost: 2400, requiredPlayerLevel: 9 },
      { level: 4, productionSeconds: 6.5, bufferCapacity: 5, upgradeCost: 5200, requiredPlayerLevel: 13 },
      { level: 5, productionSeconds: 5.0, bufferCapacity: 6, upgradeCost: 10500, requiredPlayerLevel: 17 },
    ],
    factoryX: SHOP_LAYOUT.factories.ironSword.factoryX,
    machineZ: SHOP_LAYOUT.factories.ironSword.machineZ,
    collectionZ: SHOP_LAYOUT.factories.ironSword.collectionZ,
    factoryPadPos: SHOP_LAYOUT.factories.ironSword.padPos,
    rackX: getUnifiedCounterBayLayout('ironSword', 1).x,
    rackZ: getUnifiedCounterBayLayout('ironSword', 1).z,
    rackPadPos: getUnifiedCounterBayLayout('ironSword', 1).padPos,
    rackStandSpot: getUnifiedCounterBayLayout('ironSword', 1).standSpot,
    secondaryRackX: getUnifiedCounterBayLayout('ironSword', 2).x,
    secondaryRackZ: getUnifiedCounterBayLayout('ironSword', 2).z,
    secondaryRackPadPos: getUnifiedCounterBayLayout('ironSword', 2).padPos,
    secondaryRackStandSpot: getUnifiedCounterBayLayout('ironSword', 2).standSpot,
    usesLegacyTier1Rack: false,
    themeKind: 'iron_forge',
    primaryHex: 0x334155,
    secondaryHex: 0x475569,
    accentHex: 0x38bdf8,
    glowHex: 0xf97316,
    badgeColorCss: '#0284c7',
    saleXp: 20,
  },

  // #3 Knight Shield — Hall 1
  knightShield: {
    index: 3,
    hall: 1,
    weaponId: 'knightShield',
    factoryPadId: 'factory_knight_shield',
    rackPadId: 'rack_knight_shield',
    secondaryRackPadId: 'rack_knight_shield_2',
    nameAr: 'درع الفارس',
    nameEn: 'Knight Shield',
    factoryNameAr: 'ورشة الدروع',
    factoryNameEn: 'Knight Shield Press',
    rackNameAr: 'رف دروع الفرسان',
    rackNameEn: 'Knight Shield Rack',
    secondaryRackNameAr: 'رف دروع الفرسان الإضافي',
    secondaryRackNameEn: 'Knight Shield Rack #2',
    unlockLevel: 8,
    secondaryRackUnlockLevel: 11,
    prerequisiteWeaponId: 'ironSword',
    requiresHall2: false,
    factoryPadCost: 2_500,
    rackPadCost: 750,
    secondaryRackPadCost: 2_200,
    baseSellPrice: 650,
    rackUpgradeCosts: [3_200, 9_500],
    mechanicalUpgradeCost: 55_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 16.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 8 },
      { level: 2, productionSeconds: 14.0, bufferCapacity: 4, upgradeCost: 4200, requiredPlayerLevel: 11 },
      { level: 3, productionSeconds: 10.0, bufferCapacity: 5, upgradeCost: 9500, requiredPlayerLevel: 15 },
      { level: 4, productionSeconds: 8.0, bufferCapacity: 5, upgradeCost: 19000, requiredPlayerLevel: 19 },
      { level: 5, productionSeconds: 6.5, bufferCapacity: 6, upgradeCost: 36000, requiredPlayerLevel: 23 },
    ],
    factoryX: SHOP_LAYOUT.factories.knightShield.factoryX,
    machineZ: SHOP_LAYOUT.factories.knightShield.machineZ,
    collectionZ: SHOP_LAYOUT.factories.knightShield.collectionZ,
    factoryPadPos: SHOP_LAYOUT.factories.knightShield.padPos,
    rackX: getUnifiedCounterBayLayout('knightShield', 1).x,
    rackZ: getUnifiedCounterBayLayout('knightShield', 1).z,
    rackPadPos: getUnifiedCounterBayLayout('knightShield', 1).padPos,
    rackStandSpot: getUnifiedCounterBayLayout('knightShield', 1).standSpot,
    secondaryRackX: getUnifiedCounterBayLayout('knightShield', 2).x,
    secondaryRackZ: getUnifiedCounterBayLayout('knightShield', 2).z,
    secondaryRackPadPos: getUnifiedCounterBayLayout('knightShield', 2).padPos,
    secondaryRackStandSpot: getUnifiedCounterBayLayout('knightShield', 2).standSpot,
    usesLegacyTier1Rack: false,
    themeKind: 'shield_press',
    primaryHex: 0x581c87,
    secondaryHex: 0x7e22ce,
    accentHex: 0xfbbf24,
    glowHex: 0xc084fc,
    badgeColorCss: '#9333ea',
    saleXp: 30,
  },

  // #4 Royal Spear (internal save key 'battleAxe') — Hall 2
  battleAxe: {
    index: 4,
    hall: 2,
    weaponId: 'battleAxe',
    factoryPadId: 'factory_battle_axe',
    rackPadId: 'rack_battle_axe',
    secondaryRackPadId: 'rack_battle_axe_2',
    nameAr: 'الرمح الملكي',
    nameEn: 'Royal Spear',
    factoryNameAr: 'ورشة الرماح الملكية',
    factoryNameEn: 'Royal Spear Workshop',
    rackNameAr: 'رف الرماح الملكية',
    rackNameEn: 'Royal Spear Rack',
    secondaryRackNameAr: 'رف الرماح الملكية الإضافي',
    secondaryRackNameEn: 'Royal Spear Rack #2',
    unlockLevel: 16,
    secondaryRackUnlockLevel: 33,
    prerequisiteWeaponId: 'knightShield',
    requiresHall2: true,
    factoryPadCost: 16_000,
    rackPadCost: 4_500,
    secondaryRackPadCost: 14_000,
    baseSellPrice: 2_200,
    rackUpgradeCosts: [18_000, 48_000],
    mechanicalUpgradeCost: 210_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 18.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 16 },
      { level: 2, productionSeconds: 16.0, bufferCapacity: 4, upgradeCost: 22000, requiredPlayerLevel: 19 },
      { level: 3, productionSeconds: 13.5, bufferCapacity: 5, upgradeCost: 44000, requiredPlayerLevel: 23 },
      { level: 4, productionSeconds: 10.0, bufferCapacity: 5, upgradeCost: 82000, requiredPlayerLevel: 27 },
      { level: 5, productionSeconds: 8.0, bufferCapacity: 6, upgradeCost: 140000, requiredPlayerLevel: 32 },
    ],
    factoryX: SHOP_LAYOUT.factories.battleAxe.factoryX,
    machineZ: SHOP_LAYOUT.factories.battleAxe.machineZ,
    collectionZ: SHOP_LAYOUT.factories.battleAxe.collectionZ,
    factoryPadPos: SHOP_LAYOUT.factories.battleAxe.padPos,
    rackX: getUnifiedCounterBayLayout('battleAxe', 1).x,
    rackZ: getUnifiedCounterBayLayout('battleAxe', 1).z,
    rackPadPos: getUnifiedCounterBayLayout('battleAxe', 1).padPos,
    rackStandSpot: getUnifiedCounterBayLayout('battleAxe', 1).standSpot,
    secondaryRackX: getUnifiedCounterBayLayout('battleAxe', 2).x,
    secondaryRackZ: getUnifiedCounterBayLayout('battleAxe', 2).z,
    secondaryRackPadPos: getUnifiedCounterBayLayout('battleAxe', 2).padPos,
    secondaryRackStandSpot: getUnifiedCounterBayLayout('battleAxe', 2).standSpot,
    usesLegacyTier1Rack: false,
    themeKind: 'axe_hammer',
    primaryHex: 0x7f1d1d,
    secondaryHex: 0xb45309,
    accentHex: 0xf59e0b,
    glowHex: 0xef4444,
    badgeColorCss: '#dc2626',
    saleXp: 44,
  },

  // #5 Royal Bow — Hall 2
  royalBow: {
    index: 5,
    hall: 2,
    weaponId: 'royalBow',
    factoryPadId: 'factory_royal_bow',
    rackPadId: 'rack_royal_bow',
    secondaryRackPadId: 'rack_royal_bow_2',
    nameAr: 'القوس الملكي',
    nameEn: 'Royal Bow',
    factoryNameAr: 'ورشة الأقواس الملكية',
    factoryNameEn: 'Royal Bow Fletcher Workshop',
    rackNameAr: 'رف الأقواس الملكية',
    rackNameEn: 'Royal Bow Rack',
    secondaryRackNameAr: 'رف الأقواس الملكية الإضافي',
    secondaryRackNameEn: 'Royal Bow Rack #2',
    unlockLevel: 24,
    secondaryRackUnlockLevel: 35,
    prerequisiteWeaponId: 'battleAxe',
    requiresHall2: true,
    factoryPadCost: 45_000,
    rackPadCost: 12_000,
    secondaryRackPadCost: 26_000,
    baseSellPrice: 6_000,
    rackUpgradeCosts: [52_000, 135_000],
    mechanicalUpgradeCost: 520_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 24.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 24 },
      { level: 2, productionSeconds: 18.0, bufferCapacity: 4, upgradeCost: 68000, requiredPlayerLevel: 27 },
      { level: 3, productionSeconds: 14.0, bufferCapacity: 5, upgradeCost: 130000, requiredPlayerLevel: 31 },
      { level: 4, productionSeconds: 10.0, bufferCapacity: 5, upgradeCost: 225000, requiredPlayerLevel: 36 },
      { level: 5, productionSeconds: 6.0, bufferCapacity: 6, upgradeCost: 360000, requiredPlayerLevel: 41 },
    ],
    factoryX: SHOP_LAYOUT.factories.royalBow.factoryX,
    machineZ: SHOP_LAYOUT.factories.royalBow.machineZ,
    collectionZ: SHOP_LAYOUT.factories.royalBow.collectionZ,
    factoryPadPos: SHOP_LAYOUT.factories.royalBow.padPos,
    rackX: getUnifiedCounterBayLayout('royalBow', 1).x,
    rackZ: getUnifiedCounterBayLayout('royalBow', 1).z,
    rackPadPos: getUnifiedCounterBayLayout('royalBow', 1).padPos,
    rackStandSpot: getUnifiedCounterBayLayout('royalBow', 1).standSpot,
    secondaryRackX: getUnifiedCounterBayLayout('royalBow', 2).x,
    secondaryRackZ: getUnifiedCounterBayLayout('royalBow', 2).z,
    secondaryRackPadPos: getUnifiedCounterBayLayout('royalBow', 2).padPos,
    secondaryRackStandSpot: getUnifiedCounterBayLayout('royalBow', 2).standSpot,
    usesLegacyTier1Rack: false,
    themeKind: 'fletcher_bow',
    primaryHex: 0x065f46,
    secondaryHex: 0x047857,
    accentHex: 0xfacc15,
    glowHex: 0x34d399,
    badgeColorCss: '#059669',
    saleXp: 62,
  },

  // #6 Arcane Staff — Hall 2
  arcaneStaff: {
    index: 6,
    hall: 2,
    weaponId: 'arcaneStaff',
    factoryPadId: 'factory_arcane_staff',
    rackPadId: 'rack_arcane_staff',
    secondaryRackPadId: 'rack_arcane_staff_2',
    nameAr: 'العصا السحرية',
    nameEn: 'Arcane Staff',
    factoryNameAr: 'مفاعل العصي السحرية',
    factoryNameEn: 'Arcane Crystal Reactor',
    rackNameAr: 'رف العصي السحرية',
    rackNameEn: 'Arcane Staff Rack',
    secondaryRackNameAr: 'رف العصي السحرية الإضافي',
    secondaryRackNameEn: 'Arcane Staff Rack #2',
    unlockLevel: 32,
    secondaryRackUnlockLevel: 37,
    prerequisiteWeaponId: 'royalBow',
    requiresHall2: true,
    factoryPadCost: 110_000,
    rackPadCost: 28_000,
    secondaryRackPadCost: 48_000,
    baseSellPrice: 16_000,
    rackUpgradeCosts: [125_000, 320_000],
    mechanicalUpgradeCost: 1_250_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 28.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 32 },
      { level: 2, productionSeconds: 24.0, bufferCapacity: 4, upgradeCost: 180000, requiredPlayerLevel: 36 },
      { level: 3, productionSeconds: 20.0, bufferCapacity: 5, upgradeCost: 320000, requiredPlayerLevel: 40 },
      { level: 4, productionSeconds: 16.0, bufferCapacity: 5, upgradeCost: 540000, requiredPlayerLevel: 45 },
      { level: 5, productionSeconds: 12.0, bufferCapacity: 6, upgradeCost: 900000, requiredPlayerLevel: 50 },
    ],
    factoryX: SHOP_LAYOUT.factories.arcaneStaff.factoryX,
    machineZ: SHOP_LAYOUT.factories.arcaneStaff.machineZ,
    collectionZ: SHOP_LAYOUT.factories.arcaneStaff.collectionZ,
    factoryPadPos: SHOP_LAYOUT.factories.arcaneStaff.padPos,
    rackX: getUnifiedCounterBayLayout('arcaneStaff', 1).x,
    rackZ: getUnifiedCounterBayLayout('arcaneStaff', 1).z,
    rackPadPos: getUnifiedCounterBayLayout('arcaneStaff', 1).padPos,
    rackStandSpot: getUnifiedCounterBayLayout('arcaneStaff', 1).standSpot,
    secondaryRackX: getUnifiedCounterBayLayout('arcaneStaff', 2).x,
    secondaryRackZ: getUnifiedCounterBayLayout('arcaneStaff', 2).z,
    secondaryRackPadPos: getUnifiedCounterBayLayout('arcaneStaff', 2).padPos,
    secondaryRackStandSpot: getUnifiedCounterBayLayout('arcaneStaff', 2).standSpot,
    usesLegacyTier1Rack: false,
    themeKind: 'arcane_reactor',
    primaryHex: 0x0f172a,
    secondaryHex: 0x1e293b,
    accentHex: 0xfbbf24,
    glowHex: 0x22d3ee,
    badgeColorCss: '#0891b2',
    saleXp: 85,
  },
};

export function isTycoonWeaponId(id: string): id is TycoonWeaponId {
  return id in WEAPON_CATALOG;
}

export function getWeaponLineConfig(weaponId: TycoonWeaponId): WeaponLineConfig {
  return WEAPON_CATALOG[weaponId];
}

export function getWeaponFactoryLevelStats(
  weaponId: TycoonWeaponId,
  level: number,
): WeaponFactoryLevelRow {
  const cfg = WEAPON_CATALOG[weaponId];
  const idx = Math.max(0, Math.min(cfg.levels.length - 1, Math.floor(level) - 1));
  return cfg.levels[idx];
}

/**
 * Returns the Tycoon-mode sale price for any weapon without mutating legacy
 * WEAPONS.ironSword.sellPrice used by non-tycoon unit tests.
 */
export function getTycoonWeaponSellPrice(
  weaponId: WeaponId,
  state?: Pick<ShopSaveState, 'productLevels'>,
): number {
  if (isTycoonWeaponId(weaponId)) {
    const base = WEAPON_CATALOG[weaponId].baseSellPrice;
    const prodLv = Math.max(1, state?.productLevels?.[weaponId] ?? 1);
    const mult = 1 + (prodLv - 1) * 0.15;
    return Math.round(base * mult);
  }
  return 15;
}

export function getTycoonWeaponSaleXp(weaponId: WeaponId): number {
  if (isTycoonWeaponId(weaponId)) {
    return WEAPON_CATALOG[weaponId].saleXp;
  }
  return 10;
}

export function getWeaponIdForFactoryPad(padId: string): TycoonWeaponId | null {
  for (const wid of TYCOON_WEAPON_ORDER) {
    if (WEAPON_CATALOG[wid].factoryPadId === padId) return wid;
  }
  return null;
}

export function getWeaponIdForRackPad(padId: string): TycoonWeaponId | null {
  for (const wid of TYCOON_WEAPON_ORDER) {
    if (
      WEAPON_CATALOG[wid].rackPadId === padId ||
      WEAPON_CATALOG[wid].secondaryRackPadId === padId
    ) {
      return wid;
    }
  }
  return null;
}
