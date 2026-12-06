import type { ShopSaveState, WeaponId } from './types';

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

export type TycoonRackPadId =
  | 'rack_wooden_sword'
  | 'rack_iron_sword'
  | 'rack_knight_shield'
  | 'rack_battle_axe'
  | 'rack_royal_bow'
  | 'rack_arcane_staff';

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
  rackPadId: TycoonRackPadId;
  nameAr: string;
  nameEn: string;
  factoryNameAr: string;
  factoryNameEn: string;
  rackNameAr: string;
  rackNameEn: string;
  unlockLevel: number;
  prerequisiteWeaponId: TycoonWeaponId | null;
  requiresHall2: boolean;
  factoryPadCost: number;
  rackPadCost: number;
  baseSellPrice: number;
  /** Per-weapon Display Rack capacity upgrade costs: [Lv.1->2 (2->4), Lv.2->3 (4->6)] */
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
  /** World-space display rack & interaction layout */
  rackX: number;
  rackZ: number;
  rackPadPos: { x: number; z: number };
  rackStandSpot: { x: number; z: number };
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

export const HALL_2_UNLOCK_LEVEL = 25;
export const HALL_2_EXPANSION_COST = 10_000;
export const HALL_2_EXPANSION_PAD_POS = { x: -11.35, z: -1.1 } as const;

export const CASHIER_2_COST = 15_000;
export const CASHIER_2_PAD_POS = { x: -18.4, z: 5.0 } as const;
export const CASHIER_2_STAND_SPOT = { x: -16.9, z: 5.0 } as const;
export const CASHIER_2_CASH_PILE_POS = { x: -16.8, z: 3.2 } as const;
export const CASHIER_2_QUEUE_SLOTS: ReadonlyArray<{ x: number; z: number }> = [
  { x: -20.15, z: 5.0 },
  { x: -21.35, z: 5.0 },
  { x: -22.55, z: 5.0 },
];

export const WEAPON_CATALOG: Record<TycoonWeaponId, WeaponLineConfig> = {
  // #1 Wooden Sword — Hall 1 West
  woodenSword: {
    index: 1,
    hall: 1,
    weaponId: 'woodenSword',
    factoryPadId: 'factory_wooden_sword',
    rackPadId: 'rack_wooden_sword',
    nameAr: 'السيف الخشبي',
    nameEn: 'Wooden Sword',
    factoryNameAr: 'مصنع السيوف الخشبية',
    factoryNameEn: 'Wooden Sword Factory',
    rackNameAr: 'رف السيوف الخشبية',
    rackNameEn: 'Wooden Sword Rack',
    unlockLevel: 1,
    prerequisiteWeaponId: null,
    requiresHall2: false,
    factoryPadCost: 50,
    rackPadCost: 40,
    baseSellPrice: 50,
    rackUpgradeCosts: [150, 450],
    mechanicalUpgradeCost: 2_500,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 8.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 1 },
      { level: 2, productionSeconds: 7.0, bufferCapacity: 4, upgradeCost: 120, requiredPlayerLevel: 2 },
      { level: 3, productionSeconds: 5.0, bufferCapacity: 5, upgradeCost: 300, requiredPlayerLevel: 5 },
      { level: 4, productionSeconds: 4.0, bufferCapacity: 5, upgradeCost: 650, requiredPlayerLevel: 9 },
      { level: 5, productionSeconds: 3.0, bufferCapacity: 6, upgradeCost: 1400, requiredPlayerLevel: 14 },
    ],
    factoryX: -8.2,
    machineZ: -12.65,
    collectionZ: -9.15,
    factoryPadPos: { x: -8.2, z: -10.35 },
    rackX: -8.6,
    rackZ: 2.7,
    rackPadPos: { x: -6.55, z: 2.7 },
    rackStandSpot: { x: -6.55, z: 2.7 },
    usesLegacyTier1Rack: true,
    themeKind: 'wooden_press',
    primaryHex: 0x25426f,
    secondaryHex: 0xb97a3e,
    accentHex: 0xf59e0b,
    glowHex: 0x38bdf8,
    badgeColorCss: '#d97706',
    saleXp: 10,
  },

  // #2 Iron Sword — Hall 1 Center
  ironSword: {
    index: 2,
    hall: 1,
    weaponId: 'ironSword',
    factoryPadId: 'factory_iron_sword',
    rackPadId: 'rack_iron_sword',
    nameAr: 'السيف الحديدي',
    nameEn: 'Iron Sword',
    factoryNameAr: 'مسبك السيوف الحديدية',
    factoryNameEn: 'Iron Sword Forge',
    rackNameAr: 'رف السيوف الحديدية',
    rackNameEn: 'Iron Sword Rack',
    unlockLevel: 5,
    prerequisiteWeaponId: 'woodenSword',
    requiresHall2: false,
    factoryPadCost: 1_000,
    rackPadCost: 250,
    baseSellPrice: 220,
    rackUpgradeCosts: [1_200, 3_500],
    mechanicalUpgradeCost: 18_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 12.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 5 },
      { level: 2, productionSeconds: 10.0, bufferCapacity: 4, upgradeCost: 1500, requiredPlayerLevel: 7 },
      { level: 3, productionSeconds: 8.0, bufferCapacity: 5, upgradeCost: 3200, requiredPlayerLevel: 10 },
      { level: 4, productionSeconds: 6.5, bufferCapacity: 5, upgradeCost: 6500, requiredPlayerLevel: 14 },
      { level: 5, productionSeconds: 5.0, bufferCapacity: 6, upgradeCost: 12000, requiredPlayerLevel: 18 },
    ],
    factoryX: -1.6,
    machineZ: -12.65,
    collectionZ: -9.15,
    factoryPadPos: { x: -1.6, z: -10.35 },
    rackX: -3.2,
    rackZ: 0.8,
    rackPadPos: { x: -3.2, z: 2.0 },
    rackStandSpot: { x: -3.2, z: 2.15 },
    usesLegacyTier1Rack: false,
    themeKind: 'iron_forge',
    primaryHex: 0x334155,
    secondaryHex: 0x475569,
    accentHex: 0x38bdf8,
    glowHex: 0xf97316,
    badgeColorCss: '#0284c7',
    saleXp: 18,
  },

  // #3 Knight Shield — Hall 1 East
  knightShield: {
    index: 3,
    hall: 1,
    weaponId: 'knightShield',
    factoryPadId: 'factory_knight_shield',
    rackPadId: 'rack_knight_shield',
    nameAr: 'درع الفارس',
    nameEn: 'Knight Shield',
    factoryNameAr: 'ورشة الدروع',
    factoryNameEn: 'Knight Shield Press',
    rackNameAr: 'رف دروع الفرسان',
    rackNameEn: 'Knight Shield Rack',
    unlockLevel: 12,
    prerequisiteWeaponId: 'ironSword',
    requiresHall2: false,
    factoryPadCost: 5_000,
    rackPadCost: 900,
    baseSellPrice: 750,
    rackUpgradeCosts: [5_500, 16_000],
    mechanicalUpgradeCost: 75_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 16.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 12 },
      { level: 2, productionSeconds: 14.0, bufferCapacity: 4, upgradeCost: 7500, requiredPlayerLevel: 15 },
      { level: 3, productionSeconds: 10.0, bufferCapacity: 5, upgradeCost: 15000, requiredPlayerLevel: 18 },
      { level: 4, productionSeconds: 8.0, bufferCapacity: 5, upgradeCost: 28000, requiredPlayerLevel: 21 },
      { level: 5, productionSeconds: 6.5, bufferCapacity: 6, upgradeCost: 50000, requiredPlayerLevel: 24 },
    ],
    factoryX: 5.0,
    machineZ: -12.65,
    collectionZ: -9.15,
    factoryPadPos: { x: 5.0, z: -10.35 },
    rackX: 2.6,
    rackZ: 0.2,
    rackPadPos: { x: 2.6, z: 1.4 },
    rackStandSpot: { x: 2.6, z: 1.55 },
    usesLegacyTier1Rack: false,
    themeKind: 'shield_press',
    primaryHex: 0x581c87,
    secondaryHex: 0x7e22ce,
    accentHex: 0xfbbf24,
    glowHex: 0xc084fc,
    badgeColorCss: '#9333ea',
    saleXp: 28,
  },

  // #4 Royal Spear (internal save key 'battleAxe') — Hall 2 East Column
  battleAxe: {
    index: 4,
    hall: 2,
    weaponId: 'battleAxe',
    factoryPadId: 'factory_battle_axe',
    rackPadId: 'rack_battle_axe',
    nameAr: 'الرمح الملكي',
    nameEn: 'Royal Spear',
    factoryNameAr: 'ورشة الرماح الملكية',
    factoryNameEn: 'Royal Spear Workshop',
    rackNameAr: 'رف الرماح الملكية',
    rackNameEn: 'Royal Spear Rack',
    unlockLevel: 25,
    prerequisiteWeaponId: 'knightShield',
    requiresHall2: true,
    factoryPadCost: 20_000,
    rackPadCost: 6_000,
    baseSellPrice: 2_400,
    rackUpgradeCosts: [22_000, 60_000],
    mechanicalUpgradeCost: 240_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 18.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 25 },
      { level: 2, productionSeconds: 16.0, bufferCapacity: 4, upgradeCost: 28000, requiredPlayerLevel: 27 },
      { level: 3, productionSeconds: 13.5, bufferCapacity: 5, upgradeCost: 52000, requiredPlayerLevel: 30 },
      { level: 4, productionSeconds: 10.0, bufferCapacity: 5, upgradeCost: 95000, requiredPlayerLevel: 33 },
      { level: 5, productionSeconds: 8.0, bufferCapacity: 6, upgradeCost: 160000, requiredPlayerLevel: 36 },
    ],
    factoryX: -18.2,
    machineZ: -12.65,
    collectionZ: -9.15,
    factoryPadPos: { x: -18.2, z: -10.35 },
    rackX: -18.2,
    rackZ: 0.7,
    rackPadPos: { x: -18.2, z: 1.9 },
    rackStandSpot: { x: -18.2, z: 2.05 },
    usesLegacyTier1Rack: false,
    themeKind: 'axe_hammer',
    primaryHex: 0x7f1d1d,
    secondaryHex: 0xb45309,
    accentHex: 0xf59e0b,
    glowHex: 0xef4444,
    badgeColorCss: '#dc2626',
    saleXp: 42,
  },

  // #5 Royal Bow — Hall 2 Center Column
  royalBow: {
    index: 5,
    hall: 2,
    weaponId: 'royalBow',
    factoryPadId: 'factory_royal_bow',
    rackPadId: 'rack_royal_bow',
    nameAr: 'القوس الملكي',
    nameEn: 'Royal Bow',
    factoryNameAr: 'ورشة الأقواس الملكية',
    factoryNameEn: 'Royal Bow Fletcher Workshop',
    rackNameAr: 'رف الأقواس الملكية',
    rackNameEn: 'Royal Bow Rack',
    unlockLevel: 34,
    prerequisiteWeaponId: 'battleAxe',
    requiresHall2: true,
    factoryPadCost: 75_000,
    rackPadCost: 15_000,
    baseSellPrice: 6_500,
    rackUpgradeCosts: [65_000, 170_000],
    mechanicalUpgradeCost: 600_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 24.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 34 },
      { level: 2, productionSeconds: 18.0, bufferCapacity: 4, upgradeCost: 95000, requiredPlayerLevel: 36 },
      { level: 3, productionSeconds: 14.0, bufferCapacity: 5, upgradeCost: 160000, requiredPlayerLevel: 39 },
      { level: 4, productionSeconds: 10.0, bufferCapacity: 5, upgradeCost: 270000, requiredPlayerLevel: 42 },
      { level: 5, productionSeconds: 6.0, bufferCapacity: 6, upgradeCost: 420000, requiredPlayerLevel: 45 },
    ],
    factoryX: -24.6,
    machineZ: -12.65,
    collectionZ: -9.15,
    factoryPadPos: { x: -24.6, z: -10.35 },
    rackX: -24.6,
    rackZ: 0.7,
    rackPadPos: { x: -24.6, z: 1.9 },
    rackStandSpot: { x: -24.6, z: 2.05 },
    usesLegacyTier1Rack: false,
    themeKind: 'fletcher_bow',
    primaryHex: 0x065f46,
    secondaryHex: 0x047857,
    accentHex: 0xfacc15,
    glowHex: 0x34d399,
    badgeColorCss: '#059669',
    saleXp: 60,
  },

  // #6 Arcane Staff — Hall 2 West Column
  arcaneStaff: {
    index: 6,
    hall: 2,
    weaponId: 'arcaneStaff',
    factoryPadId: 'factory_arcane_staff',
    rackPadId: 'rack_arcane_staff',
    nameAr: 'العصا السحرية',
    nameEn: 'Arcane Staff',
    factoryNameAr: 'مفاعل العصي السحرية',
    factoryNameEn: 'Arcane Crystal Reactor',
    rackNameAr: 'رف العصي السحرية',
    rackNameEn: 'Arcane Staff Rack',
    unlockLevel: 42,
    prerequisiteWeaponId: 'royalBow',
    requiresHall2: true,
    factoryPadCost: 180_000,
    rackPadCost: 35_000,
    baseSellPrice: 18_000,
    rackUpgradeCosts: [150_000, 380_000],
    mechanicalUpgradeCost: 1_500_000,
    mechanicalBufferCapacity: 8,
    levels: [
      { level: 1, productionSeconds: 28.0, bufferCapacity: 3, upgradeCost: 0, requiredPlayerLevel: 42 },
      { level: 2, productionSeconds: 24.0, bufferCapacity: 4, upgradeCost: 240000, requiredPlayerLevel: 44 },
      { level: 3, productionSeconds: 20.0, bufferCapacity: 5, upgradeCost: 400000, requiredPlayerLevel: 46 },
      { level: 4, productionSeconds: 16.0, bufferCapacity: 5, upgradeCost: 680000, requiredPlayerLevel: 48 },
      { level: 5, productionSeconds: 12.0, bufferCapacity: 6, upgradeCost: 1100000, requiredPlayerLevel: 50 },
    ],
    factoryX: -31.0,
    machineZ: -12.65,
    collectionZ: -9.15,
    factoryPadPos: { x: -31.0, z: -10.35 },
    rackX: -31.0,
    rackZ: 0.7,
    rackPadPos: { x: -31.0, z: 1.9 },
    rackStandSpot: { x: -31.0, z: 2.05 },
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
    if (WEAPON_CATALOG[wid].rackPadId === padId) return wid;
  }
  return null;
}
