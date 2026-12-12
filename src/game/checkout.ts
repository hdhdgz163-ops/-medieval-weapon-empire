import { completeCustomerCartSale, getEffectiveCheckoutDuration } from './economy';
import { CHECKOUT_QUEUE_SLOTS } from './pathfinding';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import { CustomerAgent, ShopSaveState, WeaponId } from './types';

export const CHECKOUT_COUNTER_BOUNDS = {
  minX: SHOP_LAYOUT.counters[1].cashierX - 1.25,
  maxX: SHOP_LAYOUT.counters[1].cashierX + 1.25,
  minZ: SHOP_LAYOUT.counters[1].bounds.minZ,
  maxZ: SHOP_LAYOUT.counters[1].bounds.maxZ,
} as const;

export const CHECKOUT_PROXIMITY_RADIUS = 1.95;
export const CHECKOUT_PAYING_HYSTERESIS_RADIUS = 2.35;
export const MAX_CHECKOUT_QUEUE_CAPACITY = 5;

export function distanceToCheckoutCounter(x: number, z: number): number {
  const clampedX = Math.max(
    CHECKOUT_COUNTER_BOUNDS.minX,
    Math.min(x, CHECKOUT_COUNTER_BOUNDS.maxX),
  );
  const clampedZ = Math.max(
    CHECKOUT_COUNTER_BOUNDS.minZ,
    Math.min(z, CHECKOUT_COUNTER_BOUNDS.maxZ),
  );
  return Math.hypot(x - clampedX, z - clampedZ);
}

export function isPointNearCheckoutCounter(
  x: number,
  z: number,
  maxDistance: number = CHECKOUT_PROXIMITY_RADIUS,
): boolean {
  const counterDist = distanceToCheckoutCounter(x, z);
  const frontSlot = CHECKOUT_QUEUE_SLOTS[0];
  const slotDist = Math.hypot(x - frontSlot.x, z - frontSlot.z);
  return Math.min(counterDist, slotDist) <= maxDistance;
}

export function isCheckoutQueueFull(
  agents: ReadonlyArray<Pick<CustomerAgent, 'phase' | 'despawned'>>,
): boolean {
  const activeInQueue = agents.filter(
    (a) =>
      !a.despawned &&
      (a.phase === 'walking_to_checkout' ||
        a.phase === 'waiting_checkout' ||
        a.phase === 'paying' ||
        a.phase === 'waiting_golden_decision'),
  ).length;
  return activeInQueue >= CHECKOUT_QUEUE_SLOTS.length;
}

export function selectFreeQueueSlot(
  agents: ReadonlyArray<Pick<CustomerAgent, 'phase' | 'queueSlot'>>,
): number {
  const taken = new Set(
    agents
      .filter(
        (a) =>
          a.phase === 'walking_to_checkout' ||
          a.phase === 'waiting_checkout' ||
          a.phase === 'paying' ||
          a.phase === 'waiting_golden_decision',
      )
      .map((a) => a.queueSlot),
  );
  for (let i = 0; i < CHECKOUT_QUEUE_SLOTS.length; i++) {
    if (!taken.has(i)) return i;
  }
  return CHECKOUT_QUEUE_SLOTS.length - 1;
}

export function repackCheckoutQueue(agents: CustomerAgent[]): void {
  const queued = agents
    .filter(
      (a) =>
        !a.despawned &&
        (a.phase === 'waiting_checkout' ||
          a.phase === 'paying' ||
          a.phase === 'waiting_golden_decision'),
    )
    .sort((a, b) => {
      const aActive = a.phase === 'paying' || a.phase === 'waiting_golden_decision' ? 0 : 1;
      const bActive = b.phase === 'paying' || b.phase === 'waiting_golden_decision' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return a.queueSlot - b.queueSlot;
    });

  for (let idx = 0; idx < queued.length; idx++) {
    const agent = queued[idx];
    const desiredSlot = Math.min(idx, CHECKOUT_QUEUE_SLOTS.length - 1);
    if (agent.queueSlot !== desiredSlot) {
      agent.queueSlot = desiredSlot;
      if (agent.phase === 'waiting_checkout') {
        agent.waypoints = [{ ...CHECKOUT_QUEUE_SLOTS[desiredSlot] }];
      }
    }
  }
}

export function isAgentReadyAtFrontCheckout(agent: CustomerAgent): boolean {
  if (agent.despawned) return false;
  if (agent.phase === 'paying' || agent.phase === 'waiting_golden_decision') {
    return true;
  }
  if (agent.phase !== 'waiting_checkout') return false;
  if (agent.waypoints.length === 0) return true;
  const frontSlot = CHECKOUT_QUEUE_SLOTS[0];
  return Math.hypot(agent.x - frontSlot.x, agent.z - frontSlot.z) <= 1.65;
}

export function selectFrontCheckoutCustomer<T extends { agent: CustomerAgent }>(
  entities: ReadonlyArray<T>,
): T | undefined {
  const active = entities
    .filter(
      (e) =>
        !e.agent.despawned &&
        (e.agent.phase === 'paying' || e.agent.phase === 'waiting_golden_decision'),
    )
    .sort((a, b) => a.agent.queueSlot - b.agent.queueSlot);
  if (active.length > 0) return active[0];

  const waiting = entities
    .filter((e) => !e.agent.despawned && e.agent.phase === 'waiting_checkout')
    .sort((a, b) => a.agent.queueSlot - b.agent.queueSlot);

  for (const candidate of waiting) {
    if (isAgentReadyAtFrontCheckout(candidate.agent)) {
      return candidate;
    }
  }
  return waiting[0];
}

export type ManualCheckoutOutcome =
  | 'out_of_range'
  | 'no_customer'
  | 'golden_activate'
  | 'golden_reopen'
  | 'started_paying'
  | 'advanced_paying';

export function beginOrAdvanceManualCheckout(params: {
  state: ShopSaveState;
  playerNearCheckout: boolean;
  frontAgent: CustomerAgent | undefined;
}): { outcome: ManualCheckoutOutcome } {
  const { state, playerNearCheckout, frontAgent } = params;
  if (!playerNearCheckout) {
    return { outcome: 'out_of_range' };
  }
  if (!frontAgent || frontAgent.despawned) {
    return { outcome: 'no_customer' };
  }
  if (frontAgent.kind === 'golden') {
    return {
      outcome:
        frontAgent.phase === 'waiting_checkout' ? 'golden_activate' : 'golden_reopen',
    };
  }
  if (frontAgent.phase === 'waiting_checkout') {
    frontAgent.phase = 'paying';
    frontAgent.phaseTimer = 0;
    frontAgent.phaseDuration = getEffectiveCheckoutDuration(state, false);
    return { outcome: 'started_paying' };
  }
  if (frontAgent.phase === 'paying') {
    frontAgent.phaseTimer = Math.min(
      frontAgent.phaseDuration,
      frontAgent.phaseTimer + 0.25,
    );
    return { outcome: 'advanced_paying' };
  }
  return { outcome: 'no_customer' };
}

export function completeCheckoutSaleForAgent(
  state: ShopSaveState,
  agent: CustomerAgent,
): { soldWeapon: WeaponId; soldWeapons: WeaponId[]; earned: number } | null {
  if (agent.paymentCompleted) return null;

  const cart =
    agent.carryingWeapons && agent.carryingWeapons.length > 0
      ? [...agent.carryingWeapons]
      : agent.carryingWeapon
        ? [agent.carryingWeapon]
        : [];
  if (cart.length === 0) return null;

  agent.paymentCompleted = true;
  agent.carryingWeapon = null;
  agent.carryingWeapons = [];

  return completeCustomerCartSale(state, cart);
}
