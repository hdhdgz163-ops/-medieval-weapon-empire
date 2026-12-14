import type { TycoonSaveExtension } from './tycoon';

export type ShopTier = 1 | 2 | 3 | 4;

export type WeaponId =
  | 'woodenDagger'
  | 'woodenSword'
  | 'stoneDagger'
  | 'stoneAxe'
  | 'stoneWarhammer'
  | 'stoneSword'
  | 'ironDagger'
  | 'ironAxe'
  | 'ironWarhammer'
  | 'ironSword'
  | 'ironSickle'
  | 'knightShield'
  | 'battleAxe'
  | 'royalBow'
  | 'arcaneStaff';

export type RackCategoryId = 'swords' | 'daggers' | 'heavy';

export type UpgradeId = 'craftSpeed' | 'displayCapacity' | 'serviceSpeed';

export type StaffRole = 'cashier' | 'producer' | 'stocker';

export type LanguageCode = 'ar' | 'en';

export type GameScreenState = 'title' | 'playing' | 'paused';

export type BlacksmithVisualTier = 1 | 2 | 3 | 4;

export type WeaponVisualTier = 1 | 2 | 3 | 4;

export type WeaponMaterial = 'wood' | 'stone' | 'iron';

export type WorldStageId = 'stage1' | 'stage2_market';

export type InteractionZoneId =
  | 'checkout'
  | 'smith_0'
  | 'smith_1'
  | 'smith_2'
  | 'forge_pickup'
  | 'rack_swords'
  | 'rack_daggers'
  | 'rack_heavy'
  | 'rack_wood_clearance'
  | 'office_door'
  | 'office_desk'
  | 'order_board'
  | 'order_collection'
  | 'special_customer'
  | 'grand_market_gate'
  | 'return_stage1_gate'
  | 'grand_market_shop_entry';

export type CustomerKind = 'regular' | 'golden' | 'special';

export type SpecialCustomerArchetype = 'merchant' | 'traveler' | 'warrior';

export type OrderTimingKind = 'timed' | 'untimed';

export type OrderStatus =
  | 'available'
  | 'active'
  | 'ready'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface OrderItemRequirement {
  weaponId: WeaponId;
  required: number;
  collected: number;
}

export interface SpecialOrder {
  id: string;
  titleKey: string;
  archetype: SpecialCustomerArchetype;
  timingKind: OrderTimingKind;
  items: OrderItemRequirement[];
  rewardGold: number;
  durationSeconds: number | null;
  remainingSeconds: number | null;
  status: OrderStatus;
  rewardClaimed: boolean;
  createdAt: number;
}

export interface OrderReadyEntry {
  orderId: string;
  weaponId: WeaponId;
}

export interface GoldenCheckoutOffer {
  txId: string;
  customerId: string;
  weaponId: WeaponId;
  originalPrice: number;
}

export interface ShopTierDef {
  tier: ShopTier;
  implemented: boolean;
  materialKey: 'wood' | 'stone' | 'iron' | 'royal';
  maxBlacksmiths: 1 | 2 | 3;
}

export interface WeaponDef {
  id: WeaponId;
  category: RackCategoryId;
  material: WeaponMaterial;
  unlockTier: ShopTier;
  craftCost: number;
  sellPrice: number;
  baseCraftSeconds: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  baseCost: number;
  costMultiplier: number;
  maxLevel: number;
}

export interface StaffDef {
  role: StaffRole;
  hireCost: number;
  salaryPerCycle: number;
  upgradeBaseCost: number;
  upgradeCostMultiplier: number;
  maxLevel: number;
}

export interface StaffMemberState {
  hired: boolean;
  level: number;
  autoActive: boolean;
}

export interface CraftJob {
  id: string;
  weaponId: WeaponId;
  elapsed: number;
  duration: number;
  orderId?: string | null;
}

export interface BlacksmithSlotState {
  id: 0 | 1 | 2;
  unlocked: boolean;
  level: number;
  autoActive: boolean;
  preferredWeapon: WeaponId | 'auto';
  activeCraft: CraftJob | null;
  craftQueue: WeaponId[];
  craftQueueOrderIds?: Array<string | null>;
}

export interface Tier2UpgradeEligibility {
  eligible: boolean;
  alreadyUpgraded: boolean;
  blacksmithLevel: number;
  blacksmithRequired: number;
  blacksmithMet: boolean;
  cashierHired: boolean;
  cashierLevel: number;
  cashierRequired: number;
  cashierMet: boolean;
  shopLevel: number;
  shopLevelRequired: number;
  shopLevelMet: boolean;
}

export type CustomerBuyerProfile = 'direct' | 'browser' | 'bulk' | 'collector';

export interface ShopSaveState {
  version: number;
  shopTier: ShopTier;
  shopOpen: boolean;
  gold: number;
  totalRevenue: number;
  totalProfit: number;
  totalCraftSpent: number;
  totalSalariesPaid: number;
  customersServed: number;
  weaponsSoldCount: number;
  customersLeftWithoutBuying: number;
  regularSalesRevenue: number;
  goldenSalesRevenue: number;
  soldByWeapon: Record<WeaponId, number>;
  inventory: Record<WeaponId, number>;
  readyBuffer: Record<WeaponId, number>;
  orderReadyBuffer: OrderReadyEntry[];
  productLevels: Record<WeaponId, number>;
  upgrades: Record<UpgradeId, number>;
  registerLevel: number;
  officeUnlocked: boolean;
  staff: Record<StaffRole, StaffMemberState>;
  blacksmiths: [BlacksmithSlotState, BlacksmithSlotState, BlacksmithSlotState];
  /** Legacy compatibility mirror of blacksmiths[0].activeCraft */
  activeCraft: CraftJob | null;
  /** Legacy compatibility mirror of blacksmiths[0].craftQueue */
  craftQueue: WeaponId[];
  activeOrders: SpecialOrder[];
  boardOrders: SpecialOrder[];
  claimedGoldenTxIds: string[];
  regularSinceGolden: number;
  playerPos: { x: number; z: number; rotY?: number };
  layoutVersion?: number;
  language: LanguageCode;
  muted: boolean;
  tycoon?: TycoonSaveExtension;
}

export type CustomerPhase =
  | 'entering'
  | 'walking_to_rack'
  | 'browsing'
  | 'walking_to_checkout'
  | 'waiting_checkout'
  | 'paying'
  | 'waiting_golden_decision'
  | 'walking_to_order_spot'
  | 'waiting_order_decision'
  | 'leaving';

export interface CustomerAgent {
  id: string;
  kind: CustomerKind;
  specialArchetype?: SpecialCustomerArchetype;
  specialOrderId?: string;
  goldenTxId?: string;
  variant: number;
  phase: CustomerPhase;
  targetWeapon: WeaponId | null;
  carryingWeapon: WeaponId | null;
  carryingWeapons?: WeaponId[];
  buyerProfile?: CustomerBuyerProfile;
  walkSpeedMultiplier?: number;
  desiredQuantity?: number;
  browsedRacksCount?: number;
  maxBrowseRacks?: number;
  rackSlotIndex?: number;
  targetRackSlot?: 1 | 2;
  targetExtraShelfHall?: 1 | 2;
  paymentCompleted?: boolean;
  leftEmptyHanded?: boolean;
  queueWaitTimer?: number;
  x: number;
  z: number;
  rotY: number;
  walkCycle: number;
  waypoints: Array<{ x: number; z: number }>;
  queueSlot: number;
  assignedCheckout?: 1 | 2;
  phaseTimer: number;
  phaseDuration: number;
  hasReservedCheckout: boolean;
  despawned: boolean;
}

export interface ActiveCheckoutProgress {
  active: boolean;
  progress: number;
  duration: number;
  byCashier: boolean;
  weaponId: WeaponId | null;
}

export interface ContextualPrompt {
  zone: InteractionZoneId;
  enabled: boolean;
  weaponId?: WeaponId;
  smithIndex?: 0 | 1 | 2;
  smithLocked?: boolean;
  cost?: number;
  orderId?: string;
  marketShopId?: string;
}

export interface HudSnapshot {
  shopTier: ShopTier;
  shopLevel: number;
  shopOpen: boolean;
  doorOpenAmount: number;
  tier2Eligibility: Tier2UpgradeEligibility;
  tier3Eligibility: Tier2UpgradeEligibility;
  gold: number;
  totalRevenue: number;
  totalProfit: number;
  totalCraftSpent: number;
  totalSalariesPaid: number;
  customersServed: number;
  weaponsSoldCount: number;
  customersLeftWithoutBuying: number;
  regularSalesRevenue: number;
  goldenSalesRevenue: number;
  soldByWeapon: Record<WeaponId, number>;
  topSellingWeapon: { weaponId: WeaponId; count: number } | null;
  inventory: Record<WeaponId, number>;
  readyBuffer: Record<WeaponId, number>;
  orderReadyBuffer: OrderReadyEntry[];
  productLevels: Record<WeaponId, number>;
  totalReadyCount: number;
  playerCarrying: WeaponId | null;
  playerCarryingOrderId: string | null;
  playerCarryStack?: WeaponId[];
  playerCarryCapacity?: number;
  tycoon?: TycoonSaveExtension;
  maxPerWeapon: number;
  totalStock: number;
  maxTotalStock: number;
  upgrades: Record<UpgradeId, number>;
  registerLevel: number;
  officeUnlocked: boolean;
  staff: Record<StaffRole, StaffMemberState>;
  blacksmiths: [BlacksmithSlotState, BlacksmithSlotState, BlacksmithSlotState];
  totalSalaryPerCycle: number;
  salaryCycleProgress: number;
  activeCraft: CraftJob | null;
  craftQueue: WeaponId[];
  activeCustomerCount: number;
  waitingQueueCount: number;
  checkoutProgress: ActiveCheckoutProgress;
  activeOrders: SpecialOrder[];
  boardOrders: SpecialOrder[];
  goldenOffer: GoldenCheckoutOffer | null;
  incomingSpecialOffer: SpecialOrder | null;
  nearbyZone: ContextualPrompt | null;
  lastEventText: string | null;
  grandMarketCinematicActive?: boolean;
}
