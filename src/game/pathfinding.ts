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

// Enlarged medieval weapon armory walls & furniture footprints
// Main Armory Hall: X in [-9.4, +7.6], Z in [-9.4, +7.4]
// Office Annex:     X in [7.6, +11.4], Z in [-6.2, +2.6]
export const BASE_SHOP_OBSTACLES: ObstacleBox[] = [
  // Outer walls of Main Armory Hall
  { id: 'wall_left', minX: -9.9, maxX: -9.35, minZ: -9.75, maxZ: 7.75 },
  { id: 'wall_back', minX: -9.9, maxX: 7.9, minZ: -9.8, maxZ: -9.35 },
  // Right wall split around Office Doorway (Z in [-1.4, +0.6])
  { id: 'wall_right_back', minX: 7.45, maxX: 7.85, minZ: -9.75, maxZ: -1.4 },
  { id: 'wall_right_front', minX: 7.45, maxX: 7.85, minZ: 0.6, maxZ: 7.75 },
  // Front cutaway wall split around grand entrance doorway (X in [-1.5, +1.5])
  { id: 'wall_front_left', minX: -9.9, maxX: -1.5, minZ: 7.2, maxZ: 7.75 },
  { id: 'wall_front_right', minX: 1.5, maxX: 7.85, minZ: 7.2, maxZ: 7.75 },
  // Office Annex walls & desk (X in [7.6, +11.4], Z in [-6.2, +2.6])
  { id: 'office_wall_back', minX: 7.6, maxX: 11.75, minZ: -6.55, maxZ: -6.15 },
  { id: 'office_wall_right', minX: 11.3, maxX: 11.75, minZ: -6.55, maxZ: 2.85 },
  { id: 'office_wall_front', minX: 7.45, maxX: 11.75, minZ: 2.45, maxZ: 2.85 },
  { id: 'office_desk', minX: 8.6, maxX: 10.6, minZ: -5.3, maxZ: -3.9 },
  // Blacksmith Bay #0 along Back Forge Wing (Bays #1 & #2 appear only in future Tier 3/4)
  { id: 'smith_bay_0', minX: -8.5, maxX: -5.1, minZ: -9.0, maxZ: -6.35 },
  // Central Forge Output Bench & Back-Right Storage Wing
  { id: 'forge_output_bench', minX: 4.2, maxX: 5.9, minZ: -8.7, maxZ: -6.85 },
  { id: 'storage_zone', minX: 6.05, maxX: 7.45, minZ: -9.0, maxZ: -6.5 },
  // Weapons Display Racks (Swords + Daggers active from Tier 1)
  { id: 'rack_swords', minX: -8.2, maxX: -6.4, minZ: 1.15, maxZ: 4.25 },
  { id: 'rack_daggers', minX: -8.2, maxX: -6.4, minZ: -3.25, maxZ: -0.15 },
  // Medieval Order Board & Order Collection Zone (along Open North-Center Wall)
  { id: 'order_board', minX: -2.6, maxX: -1.0, minZ: -9.35, maxZ: -8.55 },
  { id: 'order_collection', minX: 0.95, maxX: 2.75, minZ: -9.15, maxZ: -7.75 },
  // Checkout counter (front-right)
  { id: 'checkout_counter', minX: 4.15, maxX: 5.55, minZ: 2.5, maxZ: 5.5 },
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
  { id: 'smith_bay_1', minX: -5.15, maxX: -2.8, minZ: -9.0, maxZ: -6.35 },
  { id: 'smith_bay_2', minX: 0.3, maxX: 3.7, minZ: -9.0, maxZ: -6.35 },
];

export const LOCKED_OFFICE_DOOR_BOX: ObstacleBox = {
  id: 'office_door_locked',
  minX: 7.45,
  maxX: 7.85,
  minZ: -1.4,
  maxZ: 0.6,
};

export const SHOP_OBSTACLES: ObstacleBox[] = [...BASE_SHOP_OBSTACLES, LOCKED_OFFICE_DOOR_BOX];

export function getShopObstacles(
  officeUnlocked: boolean,
  shopTier: ShopTier = 1,
  hasWoodClearance = false,
): ObstacleBox[] {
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
  { x: 3.35, z: 4.0 },
  { x: 2.35, z: 4.0 },
  { x: 1.35, z: 4.0 },
  { x: 0.45, z: 4.3 },
  { x: -0.45, z: 4.6 },
];

export const WAYPOINTS = {
  spawnLeft: { x: -13.5, z: 11.4 },
  spawnRight: { x: 14.5, z: 11.4 },
  spawnSouth: { x: 0.0, z: 16.5 },
  streetWest: { x: -2.4, z: 11.4 },
  streetEast: { x: 2.4, z: 11.4 },
  porch: { x: 0.0, z: 9.1 },
  doorway: { x: 0.0, z: 7.4 },
  foyer: { x: 0.0, z: 5.6 },
  hubCenter: { x: -2.0, z: 1.5 },
  westAisle: { x: -4.2, z: 0.4 },
  eastAisle: { x: 2.2, z: 0.6 },
  northAisle: { x: 2.6, z: -4.7 },
  rackSwordsSpot: { x: -5.3, z: 2.7 },
  rackDaggersSpot: { x: -5.3, z: -1.7 },
  rackHeavySpot: { x: -1.0, z: 0.35 },
  rackWoodClearanceSpot: { x: -5.55, z: 5.6 },
  checkoutQueueSpot: { x: 2.0, z: 2.6 },
  checkoutCounterSpot: { x: 3.35, z: 4.0 },
  // Player & Staff spots
  playerSpawn: { x: -0.5, z: 3.0 },
  cashierPost: { x: 6.25, z: 3.85 },
  forgeOutputPickupSpot: { x: 5.05, z: -5.95 },
  stockerIdleSpot: { x: 3.2, z: -4.8 },
  orderBoardSpot: { x: -1.8, z: -7.55 },
  orderCollectionSpot: { x: 1.85, z: -6.65 },
  specialCustomerWaitSpot: { x: 1.85, z: -5.0 },
  officeDoorSpot: { x: 6.75, z: -0.4 },
  officeDeskSpot: { x: 9.6, z: -2.9 },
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
      return { x: -7.35, z: 2.7 };
    case 'daggers':
      return { x: -7.35, z: -1.7 };
    case 'heavy':
      return { x: -1.0, z: -1.6 };
  }
}

export type RackBrowseZoneKey = RackCategoryId | 'wood_clearance';

export const RACK_BROWSE_SLOTS: Record<RackBrowseZoneKey, ReadonlyArray<Point2D>> = {
  swords: [
    { x: -5.3, z: 2.7 },
    { x: -5.25, z: 1.85 },
    { x: -5.25, z: 3.55 },
  ],
  daggers: [
    { x: -5.3, z: -1.7 },
    { x: -5.25, z: -2.55 },
    { x: -5.25, z: -0.85 },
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
): Point2D {
  let px = x;
  let pz = z;

  const maxAllowedX = officeUnlocked ? 10.9 : 7.05;
  px = Math.max(-8.95, Math.min(maxAllowedX, px));
  pz = Math.max(-8.8, Math.min(9.9, pz));

  if (pz > 7.45) {
    px = Math.max(-8.0, Math.min(6.8, px));
  }

  const obstacles = getShopObstacles(officeUnlocked, shopTier, hasWoodClearance);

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
  } = params;

  const distTo = (tx: number, tz: number) => Math.hypot(playerX - tx, playerZ - tz);

  const candidates: Array<{ dist: number; prompt: ContextualPrompt }> = [];

  // 1. Checkout counter zone (all walkable edges of the counter + queue head)
  if (isPointNearCheckoutCounter(playerX, playerZ)) {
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

  // 2. Office Door (if locked) or Office Desk (if unlocked)
  if (!officeUnlocked) {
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
  }> = [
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

  // 4. Forge Output Pickup bench
  if (totalReadyCount > 0 && !playerCarrying) {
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

  // 4b. Order Board & Order Collection Zone & Waiting Special Customer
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

  // 5. Visible Blacksmith Stations for current Shop Tier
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
    officeUnlocked?: boolean;
    shopTier?: ShopTier;
    hasWoodClearance?: boolean;
    minCustomerSpacing?: number;
    minPlayerSpacing?: number;
  } = {},
): void {
  const minCustDist = options.minCustomerSpacing ?? 0.68;
  const minPlayerDist = options.minPlayerSpacing ?? 0.72;
  const officeUnlocked = options.officeUnlocked ?? false;
  const shopTier = options.shopTier ?? 1;
  const hasWoodClearance = options.hasWoodClearance ?? false;

  const active = agents.filter(
    (a) =>
      !a.despawned &&
      a.z <= 7.2 &&
      a.z >= -5.2 &&
      a.x >= -8.8 &&
      a.x <= 6.8 &&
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
          pushX += (dx / dist) * overlap * 1.45;
          pushZ += (dz / dist) * overlap * 1.45;
        } else {
          const angle = ((i - j) * 1.7) % (Math.PI * 2);
          pushX += Math.cos(angle) * 0.6;
          pushZ += Math.sin(angle) * 0.6;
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
      );
      // Keep customers strictly out of blacksmith forge wing (Z < -5.2) and office annex (X > 6.8)
      a.x = Math.max(-8.7, Math.min(6.7, resolved.x));
      a.z = Math.max(-5.1, Math.min(7.2, resolved.z));
    }
  }
}
