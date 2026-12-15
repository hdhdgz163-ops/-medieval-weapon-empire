import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  computeForgeFlickerIntensity,
  createMedievalWorkshopEnvironment,
  getTierLightingConfig,
  TierLightingConfig,
  WORKSHOP_SHADOW_FRUSTUM,
} from './lightingRig';
import {
  createFramePacer,
  DisplayFpsStatus,
  expSmoothingFactor,
  FramePacer,
  TargetFps,
} from './framePacer';
import { soundEngine } from './audio';
import {
  beginOrAdvanceManualCheckout,
  CHECKOUT_PAYING_HYSTERESIS_RADIUS,
  completeCheckoutSaleForAgent,
  isAgentReadyAtFrontCheckout,
  isCheckoutQueueFull,
  isPointNearCheckoutCounter,
  selectFreeQueueSlot,
  selectFrontCheckoutCustomer,
} from './checkout';
import {
  advanceAllBlacksmiths,
  advanceBlacksmithCrafting,
  applySalaryCycle,
  BLACKSMITH_UNLOCK_COSTS,
  canPlaceWeaponOnRackType,
  canUnlockOffice,
  createZeroWeaponMap,
  getBlacksmithVisualTier,
  getCustomerSpawnInterval,
  getDisplaySlotsPerWeapon,
  getEffectiveCheckoutDuration,
  getEffectiveSellPrice,
  getMaxConcurrentCustomers,
  getRackTypeForShopTier,
  getShopLevel,
  getStockerWalkSpeed,
  getTier2UpgradeEligibility,
  getTier3UpgradeEligibility,
  getTopSellingWeapon,
  getTotalDisplayedStock,
  getTotalReadyCount,
  getTotalSalaryPerCycle,
  getUnlockedWeaponsForTier,
  getVisibleBlacksmithCount,
  getWeaponVisualTier,
  hireStaff,
  isWeaponCraftableForTier,
  isWeaponUnlockedForTier,
  OFFICE_UNLOCK_COST,
  pickAutoCraftWeaponForSmith,
  pickAvailableWeaponForCustomer,
  pickNextReadyWeaponForStocker,
  pickWeaponForCustomerProfile,
  placeWeaponOnRack,
  purchaseProductUpgrade,
  purchaseRegisterUpgrade,
  purchaseShopTierUpgrade,
  purchaseUpgrade,
  recordCustomerLeftWithoutBuying,
  reserveWeaponFromRack,
  rollCustomerBuyerProfile,
  SALARY_CYCLE_SECONDS,
  saveGameState,
  startCraftOnBlacksmith,
  startOrQueueCraft,
  takeReadyWeapon,
  takeReadyWeaponForStocker,
  unlockBlacksmith,
  unlockOffice,
  upgradeBlacksmith,
  upgradeStaff,
  WEAPON_ORDER,
  WEAPONS,
} from './economy';
import { STRINGS } from './i18n';
import {
  CharacterRig,
  createCustomerCharacter,
  createGoldenCustomerCharacter,
  createShopMaterials,
  createShopWorld,
  createSpecialCustomerCharacter,
  createWeaponMeshById,
  drawCustomerBadge,
  freezeStaticSubtree,
  ShopMaterials,
  ShopWorldRefs,
  StaffRig,
} from './models';
import {
  disposeSharedWeaponCloudTextures,
  getSharedWeaponCloudTexture,
  initWeaponSnapshots,
} from './weaponSnapshots';
import {
  applyUpperBodyPoseLayer,
  REGULAR_CUSTOMER_GLB_POOL,
  smoothYawAngle,
  updateCharacterGlbAnimation,
} from './characterGlbLoader';
import {
  configureCustomerHandWeaponPose,
  configureStackCarryWeaponPose,
  getWorld1AssetDiagnostics,
  preloadAllWorld1Assets,
  tickWorld1AnimatedProps,
} from './world1AssetRegistry';
import { HrRoomStage } from './hrRoomStage';
import {
  acceptSpecialOrder,
  assignStockToOrder,
  canCraftForOrder,
  cancelSpecialOrder,
  completeGoldenCheckout,
  deliverSpecialOrder,
  depositWeaponToOrderCollection,
  ensureBoardOrders,
  generateRandomSpecialOrder,
  getTotalOrderCollectedItems,
  pickNextOrderReadyForStocker,
  recordCustomerKindSpawned,
  refreshOrderStatuses,
  shouldSpawnGoldenCustomer,
  startCraftForOrder,
  takeOrderReadyForStocker,
  tickActiveOrders,
} from './orders';
import {
  advanceAgentAlongPath,
  applyCustomerPersonalSpace,
  applyWorkerSeparationSteering,
  buildBrowseToCheckoutPath,
  buildEnterAndBrowsePath,
  buildLeaveShopPath,
  buildObstacleAwarePath,
  buildRackToRackPath,
  buildSpecialCustomerEnterPath,
  buildStockerOrderCollectionToOutputPath,
  buildStockerToOrderCollectionPath,
  buildStockerToOutputPath,
  buildStockerToRackPath,
  buildTycoonBrowseToCheckoutPath,
  buildTycoonEnterAndBrowsePath,
  buildTycoonLeaveShopPath,
  CHECKOUT_QUEUE_SLOTS,
  clampAgentCircleAgainstObstacles,
  CUSTOMER_WALK_SPEED,
  detectNearbyZone,
  FACTORY_WORKER_PICKUP_SLOTS,
  getCheckoutQueueSlot,
  getRackCategoryForWeapon,
  getRackLookTarget,
  getRackStandWaypoint,
  getShopObstacles,
  getTycoonFactoryWorkerPickupSlot,
  getTycoonRackLookTarget,
  getTycoonRackWorkerDropSlot,
  isClearanceWeaponForTier,
  isPointNearCheckout2Counter,
  ObstacleBox,
  Point2D,
  GRAND_MARKET_GATE_POS,
  GRAND_MARKET_GATE_STAND_SPOT,
  RACK_WORKER_DROP_SLOTS,
  resolveCircleObstacles,
  ROYAL_PORTAL_ACTIVATION_CENTER,
  selectBestCheckoutCounter,
  selectFreeRackBrowseSlot,
  SMITH_BAY_POSITIONS,
  WAYPOINTS,
  WORKER_IDLE_SLOTS,
} from './pathfinding';
import { createShopTextures, disposeShopTextures, MaterialTextureSet } from './textures';
import {
  ContextualPrompt,
  CustomerAgent,
  CustomerKind,
  GameScreenState,
  GoldenCheckoutOffer,
  HudSnapshot,
  InteractionZoneId,
  RackCategoryId,
  ShopSaveState,
  SpecialCustomerArchetype,
  SpecialOrder,
  StaffRole,
  UpgradeId,
  WeaponId,
  WeaponMaterial,
  WeaponVisualTier,
  WorldStageId,
} from './types';
import {
  assignSmartEmployeeTask,
  awardTycoonXp,
  buildTycoonPad,
  canBuildTycoonPad,
  canClaimDailyLoginReward,
  canClaimStarterBonus,
  canHireEmployee,
  canTravelToWorldStage,
  canUpgradeEmployee,
  canUpgradeFactoryMechanical,
  canUpgradePlayerCarry,
  canUpgradePlayerSpeed,
  canUpgradeTycoonFactory,
  canUpgradeWeaponFactory,
  canUpgradeWeaponRack,
  claimDailyLoginReward,
  claimOfflineEarnings,
  claimStarterBonus,
  depositMatchingWeaponFromStackToRack,
  depositOneSwordFromStackToRack,
  EmployeeId,
  EmployeeUpgradeTrack,
  ensureGrandMarketWorldState,
  ensureTycoonFactoriesMap,
  ensureTycoonModeState,
  ensureTycoonRackLevelsMap,
  evaluateAndLatchStage1Completion,
  FACTORY_LEVEL_TABLE,
  getBuiltWeaponLines,
  getEffectiveFactoryBufferCapacity,
  getEmployeeDualStats,
  getEmployeeStats,
  getFactoryCycleProgress01,
  getFactoryStats,
  getHighestTierBuiltWeapon,
  getPerRackCapacityForWeapon,
  getPlayerCarryCapacity,
  getPlayerSpeedMultiplier,
  getRackCapacityForWeapon,
  getStockerCarryCapacity,
  getTreasurerCollectionStats,
  getWeaponFactoryInstance,
  getWeaponFactoryStats,
  getWorld1Stage1CompletionProgress,
  hireEmployee,
  isFactoryAtMaxBuffer,
  isPadVisibleForPurchase,
  MAX_PLAYER_LEVEL,
  pickBestTreasurerCashPile,
  pickupFactorySwordsToStack,
  pickupFromWeaponFactoryToStack,
  PLAYER_LEVEL_XP_TABLE,
  resetToEmptyTycoonShop,
  resolveRackSlotForInventoryIndex,
  resolveTargetRackSlotForCustomer,
  resolveTargetRackSlotForDeposit,
  tickAllTycoonFactories,
  tickTycoonFactory,
  toggleSandboxTestBoost,
  TYCOON_BUILD_PADS,
  TYCOON_PAD_ORDER,
  TYCOON_STORE_EXPANSION_FACTOR,
  TycoonPadId,
  TycoonSaveExtension,
  upgradeEmployee,
  upgradeFactoryMechanical,
  upgradePlayerCarry,
  upgradePlayerSpeed,
  upgradeTycoonFactory,
  upgradeWeaponFactory,
  upgradeWeaponRack,
  XP_REWARD_SALE,
} from './tycoon';
import {
  GRAND_MARKET_ORIGIN,
  GRAND_MARKET_PLAYER_SPAWN_LOCAL,
  GRAND_MARKET_RETURN_STAND_LOCAL,
  GrandMarketArena,
  resolveGrandMarketObstacles,
} from './grandMarketArena';
import {
  computeRoyalPortalProximity,
  createRoyalPortalGate,
  RoyalPortalGateHandle,
  RoyalPortalTransitionController,
  RoyalPortalTransitionSnapshot,
} from './royalPortalGate';
import {
  buildOrUpgradeMarketFactory,
  checkGrandMarketGoToShopQuestArrival,
  cloneGrandMarketWorldState,
  GRAND_MARKET_SHOP_BLUEPRINTS,
  GRAND_MARKET_STREET_SPAWN_LOCAL,
  GrandMarketIntroCinematic,
  MarketFactoryId,
  MarketShopId,
  sellGrandMarketShopStock,
  shouldStartGrandMarketIntroCinematic,
  tickGrandMarketShops,
  unlockGrandMarketShop,
} from './grandMarketWorld';
import { WorldMapNodeId, WorldMapStage } from './worldMapStage';
import {
  animateGroundBuildPadReveal,
  createCashPileRig,
  createSingleGoldCoinMesh,
  createTycoonWorldRigs,
  getCollectionSlotLocalPosition,
  syncFactoryVisualLevel,
  syncWeaponDisplayRackVisual,
  TycoonWorldRigs,
  updateCashPileVisual,
  updateFactoryConveyorAndArm,
  updateFactoryStatusBillboard,
  updateGroundBuildPadTexture,
} from './tycoonFactoryModels';
import { FactoryVfxManager } from './factoryVfxSystem';
import { DUAL_CONVEYOR_LANE_OFFSET_X } from './tycoonHall2AndFactories';
import {
  ARMY_CART_QUEUE_Z,
  ARMY_CASH_PILE_POS,
  ARMY_CASHIER_STAND_SPOT,
  ARMY_COUNTER_POS,
  ARMY_ROAD_X,
  ARMY_SUPPLY_RACK_POS,
  ARMY_SUPPLY_RACK_STAND_SPOT,
  type ArmyConvoyType,
  canUpgradeArmySupplyRack,
  canUpgradeExtraShelf,
  createArmyCartOrder,
  deliverFromSupplyRackToArmyCart,
  deliverOneFromStackToArmyCart,
  depositOneWeaponToArmySupplyRack,
  depositOneWeaponToExtraShelf,
  ensureArmyDriveThruState,
  ensureExtraDisplayShelvesState,
  EXTRA_RACK_HALL1_POS,
  EXTRA_RACK_HALL1_STAND_SPOT,
  EXTRA_RACK_HALL2_POS,
  EXTRA_RACK_HALL2_STAND_SPOT,
  getActiveWaitingArmyCart,
  getArmySupplyRackCapacity,
  getExtraShelfCapacity,
  getExtraShelfHallWeapons,
  getExtraShelfSlot,
  getFrontQueuedOrWaitingArmyCart,
  getUnfulfilledConvoyWeapons,
  takeWeaponFromExtraShelf,
  tickArmyDriveThru,
  upgradeArmySupplyRack,
  upgradeExtraShelf,
} from './armyDriveThru';
import {
  ArmyDriveThruRig,
  createArmyDriveThruRig,
  createExtraDisplayShelfRig,
  ExtraDisplayShelfRig,
} from './armyDriveThruModels';
import {
  CASHIER_2_CASH_PILE_POS,
  CASHIER_2_PAD_POS,
  CASHIER_2_QUEUE_SLOTS,
  CASHIER_2_STAND_SPOT,
  getTycoonWeaponSaleXp,
  getTycoonWeaponSellPrice,
  isTycoonWeaponId,
  TYCOON_WEAPON_ORDER,
  TycoonWeaponId,
  WEAPON_CATALOG,
} from './weaponCatalog';
import {
  SHOP_LAYOUT,
  clampCameraTargetToShopBounds,
  getStandaloneRackLayoutsForWeapon,
  getUnifiedCounterBayLayout,
  getUnifiedCounterForWeapon,
  migrateSaveToUnifiedLayout,
} from './shopLayoutConfig';

// Reusable scratch math objects (Zero GC inside tick)
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _euler = new THREE.Euler();

/** Exact rear-counter standing spots from Single Source of Truth */
const CASHIER_1_STAND_SPOT: Point2D = { ...SHOP_LAYOUT.counters[1].cashierStandSpot };
const TREASURER_IDLE_SPOT: Point2D = { ...SHOP_LAYOUT.staffSlots.treasurerIdle };

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  isCoin: boolean;
  isDust?: boolean;
}

interface ActiveCustomerEntity {
  agent: CustomerAgent;
  rig: CharacterRig;
  hitbox?: THREE.Mesh;
  visualRotY?: number;
  pickupPulse?: number;
}

interface StockerAgentState {
  phase: 'idle' | 'to_output' | 'to_rack' | 'to_order_collection' | 'returning';
  x: number;
  z: number;
  rotY: number;
  visualRotY?: number;
  walkCycle: number;
  carrying: WeaponId | null;
  carryingOrderId: string | null;
  lastRack: WeaponId | null;
  targetWeapon: TycoonWeaponId | null;
  dropTarget?: 'rack' | 'army_supply' | 'extra_hall1' | 'extra_hall2';
  actionKind?: 'pickup' | 'place' | null;
  actionTimer?: number;
  actionDuration?: number;
  actionFaceYaw?: number;
  waypoints: Point2D[];
}

export interface SceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (message: string, tone: 'gold' | 'craft' | 'upgrade' | 'warn') => void;
  onGoldCollected?: (amount: number, screenX: number, screenY: number) => void;
  onFocusWeapon?: (weaponId: WeaponId) => void;
  onFocusCategory?: (category: RackCategoryId) => void;
  onOpenOfficeModal?: () => void;
  onOpenSmithsModal?: (smithIndex?: 0 | 1 | 2) => void;
  onShopTierUpgraded?: (newTier: number) => void;
  onGoldenCheckoutReady?: (offer: GoldenCheckoutOffer) => void;
  onSpecialCustomerOffer?: (order: SpecialOrder) => void;
  onOpenOrdersModal?: (initialTab?: 'active' | 'board') => void;
  onStage1Coronation?: () => void;
  onOpenWorldMap?: (focus?: WorldMapNodeId) => void;
  onOpenGrandMarketShop?: (shopId: MarketShopId) => void;
  onRequestGrandMarketTransition?: () => void;
  onPortalTransitionVisual?: (snapshot: RoyalPortalTransitionSnapshot) => void;
}

const MAX_PARTICLES = 64;
const BASE_ISO_OFFSET = new THREE.Vector3(
  SHOP_LAYOUT.camera.isoOffset.x,
  SHOP_LAYOUT.camera.isoOffset.y,
  SHOP_LAYOUT.camera.isoOffset.z,
);
const PLAYER_EYE_Y = SHOP_LAYOUT.camera.eyeY;
const PLAYER_RADIUS = 0.36;
const PLAYER_SPEED = 3.65;

export class ShopSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private textures: MaterialTextureSet;
  private materials: ShopMaterials;
  private world: ShopWorldRefs;
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private factoryVfx: FactoryVfxManager;

  private state: ShopSaveState;
  private tycoon: TycoonSaveExtension;
  private tycoonRigs!: TycoonWorldRigs;
  private playerCarryStack: WeaponId[] = [];
  private stockerCarryStack: WeaponId[] = [];
  private playerFactoryPickupTimer = 0;
  private playerRackDepositTimer = 0;
  private cashPileSpawnCooldown = 0;
  private cashPile2SpawnCooldown = 0;
  private hall2WallSlideT = 0;
  private activePayingPadId: TycoonPadId | null = null;
  private activePayingPadProgress = 0;
  private playerPickupComboStep = 0;
  private playerPickupComboReset = 0;
  private playerDepositComboStep = 0;
  private playerDepositComboReset = 0;
  private padCoinSpawnTimer = 0;
  private lastSwordRackCount = 0;
  private swordRackSlotAnimScales: number[] = [1, 1, 1, 1, 1, 1];
  private weaponTransferArcs: Array<{
    group: THREE.Group;
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    arcPeak: number;
    spinRate: number;
    delay: number;
    elapsed: number;
    duration: number;
    soundKind?: 'pickup' | 'rack';
    soundStep?: number;
    soundPlayed?: boolean;
  }> = [];
  private flyingGoldCoins: Array<{
    mesh: THREE.Group;
    startX: number;
    startY: number;
    startZ: number;
    popX: number;
    popZ: number;
    spinRate: number;
    targetPos?: { x: number; y: number; z: number };
    soundStep?: number;
    soundPlayed?: boolean;
    elapsed: number;
    delay: number;
    duration: number;
  }> = [];
  private elasticBounces: Array<{
    target: THREE.Object3D;
    baseScale: THREE.Vector3;
    elapsed: number;
    duration: number;
  }> = [];
  private floatingProfitSprites: Array<{
    sprite: THREE.Sprite;
    texture: THREE.CanvasTexture;
    elapsed: number;
    duration: number;
    startY: number;
  }> = [];
  private workerStepIndices: Record<number, number> = {};
  private checkout3dBars: Array<{
    sprite: THREE.Sprite;
    canvas: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
    lastStep: number;
  }> = [];
  private screenState: GameScreenState = 'title';
  private callbacks: SceneCallbacks;

  private customers: ActiveCustomerEntity[] = [];
  private regularSpawnCounter = 0;
  private spawnTimer = 3.2;
  private specialSpawnTimer = 14;
  private doorOpenAmount = 1;
  private autoCraftCheckTimer = 0;
  private salaryTimer = 0;
  private smithHammerPhases: [number, number, number] = [0, 1.3, 2.7];
  private smithLastHits: [boolean, boolean, boolean] = [false, false, false];
  private cachedWeaponTiers: Partial<Record<WeaponId, WeaponVisualTier>> = {};
  private cachedOrderCollectionSig = '';
  private lastEventText: string | null = null;
  private hudSyncAccumulator = 0;
  private framePacer: FramePacer = createFramePacer(60);
  private currentLightCfg: TierLightingConfig = getTierLightingConfig(1);
  private frozenStaticNodeCount = 0;
  private cameraResetting = false;
  private targetZoom = 1.0;
  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private goldenOfferAutoOpenedTxIds = new Set<string>();
  private specialVisitorAutoOpenedIds = new Set<string>();
  private incomingSpecialOffer: SpecialOrder | null = null;

  // Player state & input
  private playerX = SHOP_LAYOUT.playerSpawn.x;
  private playerZ = SHOP_LAYOUT.playerSpawn.z;
  private playerRotY = 0;
  private playerWalkCycle = 0;
  private playerCarrying: WeaponId | null = null;
  private playerCarryingOrderId: string | null = null;
  private playerWorkSwing = 0;
  private playerReachPulse = 0;
  private playerPrevRotY = 0;
  private playerLastSpeed = 0;
  private cashierWalkInVisualRotY = 0;
  private treasurerVisualRotY = Math.PI * 0.85;
  private treasurerCollectPulse = 0;
  private armyCashierVisualRotY = -Math.PI / 2;
  private armyCashierActionPulse = 0;
  private nearbyZone: ContextualPrompt | null = null;
  private keysDown = new Set<string>();
  private joystickVec = { x: 0, y: 0 };
  private moveSensitivity = 1.0;

  // Stocker NPC state (Employee 2 primary reference + all 4 transport workers Employees 2..5)
  private stocker: StockerAgentState = {
    phase: 'idle',
    x: WORKER_IDLE_SLOTS[0].x,
    z: WORKER_IDLE_SLOTS[0].z,
    rotY: 0,
    walkCycle: 0,
    carrying: null,
    carryingOrderId: null,
    lastRack: null,
    targetWeapon: null,
    waypoints: [],
  };

  private transportWorkers: Record<
    2 | 3 | 4 | 5,
    {
      slotIndex: 0 | 1 | 2 | 3;
      agent: StockerAgentState;
      stack: WeaponId[];
      idleSpot: Point2D;
    }
  > = {
    2: {
      slotIndex: 0,
      agent: this.stocker,
      stack: this.stockerCarryStack,
      idleSpot: { ...WORKER_IDLE_SLOTS[0] },
    },
    3: {
      slotIndex: 1,
      agent: {
        phase: 'idle',
        x: WORKER_IDLE_SLOTS[1].x,
        z: WORKER_IDLE_SLOTS[1].z,
        rotY: 0,
        walkCycle: 0,
        carrying: null,
        carryingOrderId: null,
        lastRack: null,
        targetWeapon: null,
        waypoints: [],
      },
      stack: [],
      idleSpot: { ...WORKER_IDLE_SLOTS[1] },
    },
    4: {
      slotIndex: 2,
      agent: {
        phase: 'idle',
        x: WORKER_IDLE_SLOTS[2].x,
        z: WORKER_IDLE_SLOTS[2].z,
        rotY: 0,
        walkCycle: 0,
        carrying: null,
        carryingOrderId: null,
        lastRack: null,
        targetWeapon: null,
        waypoints: [],
      },
      stack: [],
      idleSpot: { ...WORKER_IDLE_SLOTS[2] },
    },
    5: {
      slotIndex: 3,
      agent: {
        phase: 'idle',
        x: WORKER_IDLE_SLOTS[3].x,
        z: WORKER_IDLE_SLOTS[3].z,
        rotY: 0,
        walkCycle: 0,
        carrying: null,
        carryingOrderId: null,
        lastRack: null,
        targetWeapon: null,
        waypoints: [],
      },
      stack: [],
      idleSpot: { ...WORKER_IDLE_SLOTS[3] },
    },
  };

  private factoryUpgradeFlashTimers: Partial<Record<TycoonWeaponId, number>> = {};
  private hrStage!: HrRoomStage;
  private hrRoomActive = false;
  private hrStageBackground = new THREE.Color(0x171d2d);
  private grandMarketGate!: RoyalPortalGateHandle;
  private royalPortalTransition = new RoyalPortalTransitionController();
  private portalParticleCooldown = 0;
  private lastPortalVisualKey = '';
  private grandMarketArena: GrandMarketArena | null = null;
  private grandMarketCinematic = new GrandMarketIntroCinematic();
  private worldMapStage: WorldMapStage | null = null;
  private worldMapActive = false;
  private worldMapSelectedNode: WorldMapNodeId = 'stage1';
  private savedShopBackground: THREE.Color | THREE.Texture | null = null;
  private savedShopFog: THREE.Fog | THREE.FogExp2 | null = null;
  private pendingLiveSpawnEntries = new Set<EmployeeId>();
  private cashierWalkIn: {
    active: boolean;
    x: number;
    z: number;
    rotY: number;
    walkCycle: number;
    stepIdx: number;
    waypoints: Point2D[];
  } = {
    active: false,
    x: CASHIER_1_STAND_SPOT.x,
    z: CASHIER_1_STAND_SPOT.z,
    rotY: 0,
    walkCycle: 0,
    stepIdx: 0,
    waypoints: [],
  };
  private armyDriveThruRig!: ArmyDriveThruRig;
  private extraShelfRigs!: Record<1 | 2, ExtraDisplayShelfRig>;
  private playerArmySupplyTimer = 0;
  private playerArmyDeliverTimer = 0;
  private playerExtraShelfTimer = 0;
  private armyCashPileCooldown = 0;
  private adIncomeMultiplier = 1;
  private adSpeedMultiplier = 1;
  private treasurerAgent: {
    phase: 'idle' | 'to_pile' | 'returning';
    x: number;
    z: number;
    rotY: number;
    walkCycle: number;
    stepIdx: number;
    targetPile: 1 | 2 | 3 | null;
    waypoints: Point2D[];
    collectCooldown: number;
  } = {
    phase: 'idle',
    x: TREASURER_IDLE_SPOT.x,
    z: TREASURER_IDLE_SPOT.z,
    rotY: 0,
    walkCycle: 0,
    stepIdx: 0,
    targetPile: null,
    waypoints: [],
    collectCooldown: 0,
  };
  private armyCashierAgent: {
    phase: 'idle' | 'to_supply_rack' | 'to_window' | 'walk_in';
    x: number;
    z: number;
    rotY: number;
    walkCycle: number;
    stepIdx: number;
    carryingWeapon: TycoonWeaponId | null;
    handoffCooldown: number;
    waypoints: Point2D[];
  } = {
    phase: 'idle',
    x: ARMY_CASHIER_STAND_SPOT.x,
    z: ARMY_CASHIER_STAND_SPOT.z,
    rotY: -Math.PI / 2,
    walkCycle: 0,
    stepIdx: 0,
    carryingWeapon: null,
    handoffCooldown: 0,
    waypoints: [],
  };
  private staffGreetingBubbleTex: THREE.CanvasTexture | null = null;
  private staffGreetingBubbles = new Map<
    EmployeeId,
    { sprite: THREE.Sprite; timer: number; duration: number }
  >();
  private lastFrameMs = 0;
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, initialState: ShopSaveState, callbacks: SceneCallbacks) {
    this.container = container;
    this.state = initialState;
    this.tycoon = ensureTycoonModeState(this.state);
    if (typeof window !== 'undefined') {
      const testGrantKey = 'medieval_weapon_empire_test_7m_lvl50_v1';
      if (!window.localStorage.getItem(testGrantKey)) {
        this.state.gold = Math.max(this.state.gold, 7_000_000);
        this.tycoon.playerXp = Math.max(
          this.tycoon.playerXp,
          PLAYER_LEVEL_XP_TABLE[MAX_PLAYER_LEVEL],
        );
        this.tycoon.playerLevel = MAX_PLAYER_LEVEL;
        window.localStorage.setItem(testGrantKey, '1');
      }
    }
    saveGameState(this.state);
    ensureBoardOrders(this.state);
    refreshOrderStatuses(this.state);
    this.callbacks = callbacks;
    soundEngine.setMuted(initialState.muted);

    this.doorOpenAmount = initialState.shopOpen ? 1 : 0;

    const hasInitClearance = this.hasClearanceStock(
      initialState.shopTier,
      initialState.inventory,
      null,
    );
    const safePos = resolveCircleObstacles(
      initialState.playerPos?.x ?? SHOP_LAYOUT.playerSpawn.x,
      initialState.playerPos?.z ?? SHOP_LAYOUT.playerSpawn.z,
      PLAYER_RADIUS,
      initialState.officeUnlocked,
      initialState.shopTier,
      hasInitClearance,
      this.tycoon.builtPads,
    );
    this.playerX = safePos.x;
    this.playerZ = safePos.z;
    if (this.tycoon.activeWorldStage === 'stage2_market' && this.tycoon.world1Stage1Completed) {
      const savedLocal = this.tycoon.stage2PlayerPos ?? GRAND_MARKET_PLAYER_SPAWN_LOCAL;
      const safeLocal = resolveGrandMarketObstacles(savedLocal.x, savedLocal.z, PLAYER_RADIUS);
      this.playerX = GRAND_MARKET_ORIGIN.x + safeLocal.x;
      this.playerZ = GRAND_MARKET_ORIGIN.z + safeLocal.z;
      this.playerRotY = savedLocal.rotY ?? GRAND_MARKET_PLAYER_SPAWN_LOCAL.rotY;
    }

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Sunlit Cerulean Medieval Sky & Warm Horizon Fog (matching Courtyard Reference)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5aaee0);
    this.scene.fog = new THREE.Fog(0x8ec8e8, 44, 88);

    // Procedural medieval courtyard + forge-hearth PMREM reflection environment (zero extra runtime cost)
    this.scene.environment = createMedievalWorkshopEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.44;

    // Fixed-Angle Tilted Isometric Orthographic Camera centered on Player
    const frustum = this.computeFrustumSize(width, height);
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      1.0,
      92,
    );
    const initialClampedTarget = this.isInGrandMarket()
      ? {
          x: THREE.MathUtils.clamp(
            this.playerX,
            GRAND_MARKET_ORIGIN.x - 9.5,
            GRAND_MARKET_ORIGIN.x + 9.5,
          ),
          z: THREE.MathUtils.clamp(
            this.playerZ,
            GRAND_MARKET_ORIGIN.z - 8.0,
            GRAND_MARKET_ORIGIN.z + 8.5,
          ),
        }
      : clampCameraTargetToShopBounds(this.playerX, this.playerZ, {
          hall2Open: Boolean(this.tycoon.builtPads.hall_2_expansion),
          armyDriveThruOpen: Boolean(this.tycoon.builtPads.army_drive_thru),
        });
    const initialTarget = new THREE.Vector3(
      initialClampedTarget.x,
      PLAYER_EYE_Y,
      initialClampedTarget.z,
    );
    this.camera.position.copy(initialTarget).add(BASE_ISO_OFFSET);
    this.camera.lookAt(initialTarget);

    // Fixed Isometric Follow Camera: disable manual zoom, rotation, and pan completely
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(initialTarget);
    this.controls.enableDamping = false;
    this.controls.enableRotate = false;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.minZoom = 1.0;
    this.controls.maxZoom = 1.0;
    this.camera.zoom = 1.0;
    this.camera.updateProjectionMatrix();

    // Warm Golden Sunlit Courtyard + Cool Sky Bounce + Subtle Forge Rim Rig (calibrated per tier)
    const initLight = getTierLightingConfig(initialState.shopTier);
    this.currentLightCfg = initLight;
    this.renderer.toneMappingExposure = initLight.exposure;
    this.scene.environmentIntensity = initLight.environmentIntensity;

    this.hemiLight = new THREE.HemisphereLight(
      initLight.hemi.skyColor,
      initLight.hemi.groundColor,
      initLight.hemi.intensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(initLight.key.color, initLight.key.intensity);
    this.keyLight.position.set(...initLight.key.position);
    this.keyLight.target.position.set(...WORKSHOP_SHADOW_FRUSTUM.target);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowMapRes = Math.min(width, height) < 768 ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowMapRes, shadowMapRes);
    this.keyLight.shadow.camera.left = WORKSHOP_SHADOW_FRUSTUM.left;
    this.keyLight.shadow.camera.right = WORKSHOP_SHADOW_FRUSTUM.right;
    this.keyLight.shadow.camera.top = WORKSHOP_SHADOW_FRUSTUM.top;
    this.keyLight.shadow.camera.bottom = WORKSHOP_SHADOW_FRUSTUM.bottom;
    this.keyLight.shadow.camera.near = WORKSHOP_SHADOW_FRUSTUM.near;
    this.keyLight.shadow.camera.far = WORKSHOP_SHADOW_FRUSTUM.far;
    this.keyLight.shadow.bias = WORKSHOP_SHADOW_FRUSTUM.bias;
    this.keyLight.shadow.normalBias = WORKSHOP_SHADOW_FRUSTUM.normalBias;
    this.keyLight.shadow.radius = WORKSHOP_SHADOW_FRUSTUM.radius;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Cool sky-bounced fill from opposite quadrant preserves crisp warm/cool shadow contrast
    this.fillLight = new THREE.DirectionalLight(initLight.fill.color, initLight.fill.intensity);
    this.fillLight.position.set(...initLight.fill.position);
    this.scene.add(this.fillLight);

    // Subtle warm forge-side back-rim separating weapon silhouettes, stone piers & iron hoods
    this.rimLight = new THREE.DirectionalLight(initLight.rim.color, initLight.rim.intensity);
    this.rimLight.position.set(...initLight.rim.position);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createShopTextures(maxAniso);
    this.materials = createShopMaterials(this.textures);
    this.world = createShopWorld(this.materials, this.isSoftwareGl);
    this.tycoonRigs = createTycoonWorldRigs(this.world.root, this.materials);
    this.armyDriveThruRig = createArmyDriveThruRig(this.materials, createCashPileRig);
    this.world.root.add(this.armyDriveThruRig.root);
    this.extraShelfRigs = {
      1: createExtraDisplayShelfRig(1, this.materials),
      2: createExtraDisplayShelfRig(2, this.materials),
    };
    // Legacy standalone extra shelves are permanently hidden in the unified counter layout
    this.extraShelfRigs[1].root.visible = false;
    this.extraShelfRigs[2].root.visible = false;

    // Kick off single-load parallel caching of all World 1 GitHub FBX/GLTF 3D assets
    preloadAllWorld1Assets();
    // Capture one-time offscreen 3D snapshots of the real factory weapon models for cloud bubbles
    initWeaponSnapshots(this.renderer, this.scene.environment);

    this.scene.add(this.world.root);

    this.hrStage = new HrRoomStage(this.scene, this.materials);
    this.hrStage.syncFromTycoon(this.tycoon);

    this.grandMarketGate = createRoyalPortalGate(this.world.interactables);
    this.world.root.add(this.grandMarketGate.root);

    // Performance & Memory (A + D): Lazily mount GrandMarketArena ONLY when actually inside Stage 2,
    // and never instantiate WorldMapStage (which references Desert/World 2 previews) until opened.
    if (this.isInGrandMarket()) {
      this.ensureGrandMarketArenaMounted();
    }

    // Sync Stage 1 completion status silently on load (live actions trigger coronation celebration)
    const initCompletion = evaluateAndLatchStage1Completion(this.tycoon);
    if (initCompletion.completedNow) {
      this.tycoon.world1CoronationShown = true;
      saveGameState(this.state);
    }
    this.grandMarketGate.syncUnlocked(
      Boolean(this.tycoon.world1Stage1Completed),
      initCompletion.snapshot.percent,
    );
    this.worldMapSelectedNode = this.isInGrandMarket() ? 'stage2_market' : 'stage1';

    // 3D Floating Checkout Progress Bars positioned directly above Unified Counter #1 & #2 cashiers
    const barPositions: Array<[number, number, number]> = [
      [SHOP_LAYOUT.counters[1].cashierX, 2.38, SHOP_LAYOUT.counters[1].cashierZ],
      [SHOP_LAYOUT.counters[2].cashierX, 2.38, SHOP_LAYOUT.counters[2].cashierZ],
    ];
    for (const [bx, by, bz] of barPositions) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }),
      );
      sprite.position.set(bx, by, bz);
      sprite.scale.set(1.55, 0.39, 1);
      sprite.renderOrder = 26;
      sprite.visible = false;
      this.world.root.add(sprite);
      this.checkout3dBars.push({ sprite, canvas, texture, lastStep: -1 });
    }

    // Pooled InstancedMesh Particle Ring Buffer (sparks & coins)
    const particleGeo = new THREE.OctahedronGeometry(0.055, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0,
        isCoin: false,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffa73b));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.factoryVfx = new FactoryVfxManager();
    this.scene.add(this.factoryVfx.root);

    this.world.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.world.playerRig.group.rotation.y = this.playerRotY;

    this.syncRackVisuals();
    this.syncWorldUpgradesAndStaff();
    this.freezeStaticWorldNodes();
    this.refreshNearbyZone();
    this.emitHudSnapshot();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearHeldInputs);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Expose read-only camera & player coordinates for automated verification (zero visible UI)
    (window as unknown as { __armoryDebug?: () => unknown }).__armoryDebug = () => ({
      gold: this.state.gold,
      shopTier: this.state.shopTier,
      shopOpen: this.state.shopOpen,
      doorOpenAmount: Number(this.doorOpenAmount.toFixed(3)),
      activeCustomerCount: this.customers.length,
      tier2Eligible: getTier2UpgradeEligibility(this.state).eligible,
      tier3Eligible: getTier3UpgradeEligibility(this.state).eligible,
      cameraPos: {
        x: Number(this.camera.position.x.toFixed(4)),
        y: Number(this.camera.position.y.toFixed(4)),
        z: Number(this.camera.position.z.toFixed(4)),
      },
      playerBodyVisible: this.world.playerRig.group.visible,
      playerCarrying: this.playerCarrying,
      playerCarryStack: [...this.playerCarryStack],
      playerCarryCapacity: getPlayerCarryCapacity(this.tycoon.playerCarryLevel),
      playerSpeedLevel: this.tycoon.playerSpeedLevel,
      playerSpeedMultiplier: getPlayerSpeedMultiplier(this.tycoon.playerSpeedLevel),
      playerLevel: this.tycoon.playerLevel,
      playerXp: this.tycoon.playerXp,
      storeExpansionFactor: TYCOON_STORE_EXPANSION_FACTOR,
      stockerCarryStack: [...this.stockerCarryStack],
      stockerCarryCapacity: getEmployeeDualStats(2, this.tycoon.employees[2]).carry,
      tycoon: {
        ...this.tycoon,
        builtPads: { ...this.tycoon.builtPads },
        factory: { ...this.tycoon.factory },
        factories: Object.fromEntries(
          TYCOON_WEAPON_ORDER.map((w) => [w, { ...getWeaponFactoryInstance(this.tycoon, w) }]),
        ),
        visiblePads: TYCOON_PAD_ORDER.filter((p) => isPadVisibleForPurchase(this.tycoon, p)),
        employees: {
          1: { ...this.tycoon.employees[1] },
          2: { ...this.tycoon.employees[2] },
          3: { ...this.tycoon.employees[3] },
          4: { ...this.tycoon.employees[4] },
          5: { ...this.tycoon.employees[5] },
          6: { ...this.tycoon.employees[6] },
          7: { ...this.tycoon.employees[7] },
          8: { ...this.tycoon.employees[8] },
        },
        armyDriveThru: {
          ...ensureArmyDriveThruState(this.tycoon),
          supplyStock: [...ensureArmyDriveThruState(this.tycoon).supplyStock],
          carts: ensureArmyDriveThruState(this.tycoon).carts.map((c) => ({ ...c })),
        },
        extraShelves: {
          hall1: {
            level: ensureExtraDisplayShelvesState(this.tycoon).hall1.level,
            stock: [...ensureExtraDisplayShelvesState(this.tycoon).hall1.stock],
          },
          hall2: {
            level: ensureExtraDisplayShelvesState(this.tycoon).hall2.level,
            stock: [...ensureExtraDisplayShelvesState(this.tycoon).hall2.stock],
          },
        },
        xpGrantedFlags: { ...this.tycoon.xpGrantedFlags },
      },
      hrRoomActive: this.hrRoomActive,
      treasurerPos: {
        x: Number(this.treasurerAgent.x.toFixed(3)),
        z: Number(this.treasurerAgent.z.toFixed(3)),
      },
      treasurerPhase: this.treasurerAgent.phase,
      activeGreetingBubbles: Array.from(this.staffGreetingBubbles.keys()),
      nearbyZone: this.nearbyZone?.zone ?? null,
      targetPos: {
        x: Number(this.controls.target.x.toFixed(4)),
        y: Number(this.controls.target.y.toFixed(4)),
        z: Number(this.controls.target.z.toFixed(4)),
      },
      playerPos: {
        x: Number(this.playerX.toFixed(3)),
        z: Number(this.playerZ.toFixed(3)),
      },
      zoom: Number(this.camera.zoom.toFixed(3)),
      weaponTiers: { ...this.cachedWeaponTiers },
      stockerPhase: this.stocker.phase,
      stockerCarrying: this.stocker.carrying,
      stockerCarryingOrderId: this.stocker.carryingOrderId,
      woodClearanceVisible:
        this.world.tier2WoodClearanceRack.visible || this.world.tier3ClearanceRack.visible,
      tier3ClearanceVisible: this.world.tier3ClearanceRack.visible,
      inventory: { ...this.state.inventory },
      readyBuffer: { ...this.state.readyBuffer },
      orderReadyBuffer: [...this.state.orderReadyBuffer],
      regularSinceGolden: this.state.regularSinceGolden,
      goldenOffer: this.getActiveGoldenOffer(),
      activeOrders: this.state.activeOrders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it })) })),
      boardOrders: this.state.boardOrders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it })) })),
      incomingSpecialOffer: this.incomingSpecialOffer ? { ...this.incomingSpecialOffer } : null,
      playerCarryingOrderId: this.playerCarryingOrderId,
      blacksmithsUnlocked: [
        this.state.blacksmiths[0].unlocked,
        this.state.blacksmiths[1].unlocked,
        this.state.blacksmiths[2].unlocked,
      ],
      blacksmithActiveCraft: this.state.blacksmiths[0].activeCraft
        ? { ...this.state.blacksmiths[0].activeCraft }
        : null,
      blacksmith1ActiveCraft: this.state.blacksmiths[1].activeCraft
        ? { ...this.state.blacksmiths[1].activeCraft }
        : null,
      blacksmithQueue: [...this.state.blacksmiths[0].craftQueue],
      blacksmith1Queue: [...this.state.blacksmiths[1].craftQueue],
      fpsStatus: this.framePacer.getStatus(),
      frozenStaticNodes: this.frozenStaticNodeCount,
      world1Assets: {
        ...getWorld1AssetDiagnostics(),
        playerModel: this.world.playerRig.group.userData?.world1Model ?? null,
        playerHelmetBone: this.world.playerRig.group.userData?.helmetAttachedToBone ?? null,
        playerShoulderPads: Boolean(this.world.playerRig.group.userData?.shoulderPadsAttached),
        cashierModel: this.world.staffRigs.cashier.group.userData?.world1Model ?? null,
        customerModels: this.customers.map((c) => ({
          kind: c.agent.kind,
          model: c.rig.group.userData?.world1Model ?? null,
          heightMult: c.rig.group.userData?.world1HeightMult ?? 1,
        })),
      },
      staffGlbs: {
        player: {
          glbModelKey: this.world.playerRig.glbModelKey ?? null,
          hasGlbRoot: Boolean(this.world.playerRig.glbRoot),
          activeGlbClip: this.world.playerRig.activeGlbClip ?? null,
        },
        cashier: {
          glbModelKey: this.world.staffRigs.cashier.glbModelKey ?? null,
          hasGlbRoot: Boolean(this.world.staffRigs.cashier.glbRoot),
          activeGlbClip: this.world.staffRigs.cashier.activeGlbClip ?? null,
        },
        producer: {
          glbModelKey: this.world.staffRigs.producer.glbModelKey ?? null,
          hasGlbRoot: Boolean(this.world.staffRigs.producer.glbRoot),
          activeGlbClip: this.world.staffRigs.producer.activeGlbClip ?? null,
        },
        stocker: {
          glbModelKey: this.world.staffRigs.stocker.glbModelKey ?? null,
          hasGlbRoot: Boolean(this.world.staffRigs.stocker.glbRoot),
          activeGlbClip: this.world.staffRigs.stocker.activeGlbClip ?? null,
        },
        blacksmiths: this.world.blacksmithBays.map((b) => ({
          id: b.id,
          glbModelKey: b.smithRig.glbModelKey ?? null,
          hasGlbRoot: Boolean(b.smithRig.glbRoot),
          activeGlbClip: b.smithRig.activeGlbClip ?? null,
        })),
      },
      activeCustomerGlbs: this.customers.map((c) => ({
        id: c.agent.id,
        kind: c.agent.kind,
        phase: c.agent.phase,
        glbModelKey: c.rig.glbModelKey ?? null,
        hasGlbRoot: Boolean(c.rig.glbRoot),
        activeGlbClip: c.rig.activeGlbClip ?? null,
        x: Number(c.agent.x.toFixed(2)),
        z: Number(c.agent.z.toFixed(2)),
      })),
    });

    (window as unknown as {
      __armoryDebugSpawnGolden?: () => boolean;
      __armoryDebugSpawnSpecial?: (archetype?: SpecialCustomerArchetype) => boolean;
      __armoryDebugStockAndSpawn?: () => number;
    }).__armoryDebugSpawnGolden = () => {
      if (this.screenState !== 'playing') return false;
      this.state.shopOpen = true;
      this.doorOpenAmount = 1;
      return this.spawnCustomer(true);
    };
    (window as unknown as {
      __armoryDebugSpawnSpecial?: (archetype?: SpecialCustomerArchetype) => boolean;
    }).__armoryDebugSpawnSpecial = (archetype?: SpecialCustomerArchetype) => {
      if (this.screenState !== 'playing') return false;
      this.state.shopOpen = true;
      this.doorOpenAmount = 1;
      return this.spawnSpecialCustomer(archetype);
    };
    (window as unknown as {
      __armoryDebugStockAndSpawn?: () => number;
    }).__armoryDebugStockAndSpawn = () => {
      this.state.shopOpen = true;
      this.doorOpenAmount = 1;
      this.state.inventory.woodenSword = Math.max(3, this.state.inventory.woodenSword ?? 0);
      this.state.inventory.woodenDagger = Math.max(3, this.state.inventory.woodenDagger ?? 0);
      this.syncRackVisuals();
      this.spawnCustomer(false);
      this.spawnCustomer(false);
      this.spawnCustomer(true);
      const demoCoords = [
        { x: -1.8, z: 4.5, rotY: Math.PI },
        { x: 1.4, z: 5.2, rotY: Math.PI },
        { x: 0.0, z: 6.1, rotY: Math.PI },
      ];
      this.customers.forEach((c, idx) => {
        const pt = demoCoords[idx % demoCoords.length];
        c.agent.x = pt.x;
        c.agent.z = pt.z;
        c.agent.rotY = pt.rotY;
        c.agent.waypoints = c.agent.waypoints.filter((w) => w.z < 6.0);
        c.rig.group.position.set(pt.x, 0, pt.z);
        c.rig.group.rotation.y = pt.rotY;
      });
      this.emitHudSnapshot();
      return this.customers.length;
    };
    (window as unknown as {
      __armoryDebugTeleportPlayer?: (x: number, z: number) => void;
      __armoryDebugFastForward?: (seconds: number) => void;
    }).__armoryDebugTeleportPlayer = (x: number, z: number) => {
      this.playerX = x;
      this.playerZ = z;
      this.state.playerPos.x = x;
      this.state.playerPos.z = z;
      this.world.playerRig.group.position.set(x, 0, z);
    };
    (window as unknown as {
      __armoryDebugFastForward?: (seconds: number) => void;
    }).__armoryDebugFastForward = (seconds: number) => {
      let rem = Math.max(0, seconds);
      while (rem > 0.0001) {
        const step = Math.min(rem, 0.05);
        rem -= step;
        this.updatePlayer(step);
        this.updateTycoonFactory(step);
        this.updateCustomers(step);
        this.updateStaff(step);
      }
      this.updateCameraFraming(0.5);
      this.emitHudSnapshot();
    };
    (window as unknown as {
      __armoryDebugSetGoldAndXp?: (gold: number, xpToAdd?: number) => void;
      __armoryDebugBuildPad?: (padId: TycoonPadId) => boolean;
      __armoryDebugUpgradeFactory?: (weaponId?: TycoonWeaponId) => boolean;
    }).__armoryDebugSetGoldAndXp = (gold: number, xpToAdd = 0) => {
      this.state.gold = Math.max(0, Math.round(gold));
      if (xpToAdd > 0) {
        awardTycoonXp(this.tycoon, xpToAdd);
      }
      this.syncWorldUpgradesAndStaff();
      saveGameState(this.state);
      this.emitHudSnapshot();
    };
    (window as unknown as {
      __armoryDebugBuildPad?: (padId: TycoonPadId) => boolean;
    }).__armoryDebugBuildPad = (padId: TycoonPadId) => this.triggerBuildPad(padId);
    (window as unknown as {
      __armoryDebugUpgradeFactory?: (weaponId?: TycoonWeaponId) => boolean;
      __armoryDebugUpgradeRack?: (weaponId?: TycoonWeaponId) => boolean;
      __armoryDebugUpgradeMechanical?: (weaponId?: TycoonWeaponId) => boolean;
    }).__armoryDebugUpgradeFactory = (weaponId: TycoonWeaponId = 'woodenSword') =>
      this.triggerUpgradeFactory(weaponId);
    (window as unknown as {
      __armoryDebugUpgradeRack?: (weaponId?: TycoonWeaponId) => boolean;
    }).__armoryDebugUpgradeRack = (weaponId: TycoonWeaponId = 'woodenSword') =>
      this.triggerUpgradeWeaponRack(weaponId);
    (window as unknown as {
      __armoryDebugUpgradeMechanical?: (weaponId?: TycoonWeaponId) => boolean;
      __armoryDebugHireEmployee?: (empId: EmployeeId) => boolean;
      __armoryDebugUpgradeArmySupplyRack?: () => boolean;
      __armoryDebugUpgradeExtraShelf?: (hall: 1 | 2) => boolean;
      __armoryDebugForceArmyCart?: (weaponId?: TycoonWeaponId) => boolean;
      __armoryDebugStockSupplyRack?: (weaponId: TycoonWeaponId, qty?: number) => number;
      __armoryDebugStockExtraShelf?: (hall: 1 | 2, weaponId: TycoonWeaponId, qty?: number) => number;
    }).__armoryDebugUpgradeMechanical = (weaponId: TycoonWeaponId = 'woodenSword') =>
      this.triggerUpgradeFactoryMechanical(weaponId);
    (window as unknown as {
      __armoryDebugHireEmployee?: (empId: EmployeeId) => boolean;
    }).__armoryDebugHireEmployee = (empId: EmployeeId) => this.triggerHireTycoonEmployee(empId);
    (window as unknown as {
      __armoryDebugUpgradeArmySupplyRack?: () => boolean;
    }).__armoryDebugUpgradeArmySupplyRack = () => this.triggerUpgradeArmySupplyRack();
    (window as unknown as {
      __armoryDebugUpgradeExtraShelf?: (hall: 1 | 2) => boolean;
    }).__armoryDebugUpgradeExtraShelf = (hall: 1 | 2) => this.triggerUpgradeExtraShelf(hall);
    (window as unknown as {
      __armoryDebugForceArmyCart?: (weaponId?: TycoonWeaponId, convoyType?: ArmyConvoyType) => boolean;
    }).__armoryDebugForceArmyCart = (weaponId?: TycoonWeaponId, convoyType?: ArmyConvoyType) => {
      if (!this.tycoon.builtPads.army_drive_thru) return false;
      const ad = ensureArmyDriveThruState(this.tycoon);
      const active = ad.carts.filter((c) => c.phase !== 'leaving');
      if (active.length >= 3) return false;
      const cart = createArmyCartOrder(
        this.state,
        this.tycoon,
        active.length,
        Math.random,
        weaponId,
        undefined,
        convoyType,
      );
      if (active.length === 0) {
        cart.posZ = ARMY_CART_QUEUE_Z[0];
        cart.phase = 'waiting';
      } else {
        cart.posZ = ARMY_CART_QUEUE_Z[active.length] ?? -12.4;
        cart.phase = 'entering';
      }
      ad.carts.push(cart);
      this.armyDriveThruRig.syncFromState(true, ad, this.elapsed);
      saveGameState(this.state);
      this.emitHudSnapshot();
      return true;
    };
    (window as unknown as {
      __armoryDebugStockSupplyRack?: (weaponId: TycoonWeaponId, qty?: number) => number;
    }).__armoryDebugStockSupplyRack = (weaponId: TycoonWeaponId, qty = 4) => {
      if (!this.tycoon.builtPads.army_drive_thru) return 0;
      const ad = ensureArmyDriveThruState(this.tycoon);
      const cap = getArmySupplyRackCapacity(ad);
      let added = 0;
      for (let i = 0; i < qty && ad.supplyStock.length < cap; i++) {
        ad.supplyStock.push(weaponId);
        added++;
      }
      this.armyDriveThruRig.syncFromState(true, ad, this.elapsed);
      saveGameState(this.state);
      this.emitHudSnapshot();
      return added;
    };
    (window as unknown as {
      __armoryDebugStockExtraShelf?: (hall: 1 | 2, weaponId: TycoonWeaponId, qty?: number) => number;
    }).__armoryDebugStockExtraShelf = (hall: 1 | 2, weaponId: TycoonWeaponId, qty = 4) => {
      const slot = getExtraShelfSlot(this.tycoon, hall);
      const cap = getExtraShelfCapacity(this.tycoon, hall);
      let added = 0;
      for (let i = 0; i < qty && slot.stock.length < cap; i++) {
        slot.stock.push(weaponId);
        added++;
      }
      this.extraShelfRigs[hall].syncFromSlot(
        Boolean(this.tycoon.builtPads[hall === 1 ? 'extra_rack_hall_1' : 'extra_rack_hall_2']),
        slot,
        this.elapsed,
      );
      saveGameState(this.state);
      this.emitHudSnapshot();
      return added;
    };

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private computeFrustumSize(width: number, height: number): number {
    const aspect = width / Math.max(height, 1);
    return aspect < 0.85
      ? Math.max(15.2, Math.min(22.0, 11.2 / Math.max(aspect, 0.42)))
      : 15.0;
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const frustum = this.computeFrustumSize(width, height);
    const aspect = width / height;

    this.camera.left = (-frustum * aspect) / 2;
    this.camera.right = (frustum * aspect) / 2;
    this.camera.top = frustum / 2;
    this.camera.bottom = -frustum / 2;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    this.renderActiveView(0);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private clearHeldInputs = () => {
    this.keysDown.clear();
    this.joystickVec.x = 0;
    this.joystickVec.y = 0;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearHeldInputs();
    } else {
      this.framePacer.resetTiming();
      this.lastFrameMs = performance.now();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.screenState !== 'playing' || this.hrRoomActive) return;
    const k = e.key.toLowerCase();
    if (
      k === 'w' ||
      k === 'a' ||
      k === 's' ||
      k === 'd' ||
      k === 'arrowup' ||
      k === 'arrowdown' ||
      k === 'arrowleft' ||
      k === 'arrowright'
    ) {
      this.keysDown.add(k);
    } else if ((k === 'e' || e.code === 'Space') && !e.repeat) {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'BUTTON' || activeTag === 'INPUT' || activeTag === 'SELECT') return;
      e.preventDefault();
      this.triggerPrimaryInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.key.toLowerCase());
  };

  public setJoystickInput(dx: number, dy: number) {
    this.joystickVec.x = Math.max(-1, Math.min(1, dx));
    this.joystickVec.y = Math.max(-1, Math.min(1, dy));
  }

  public adjustZoom(delta: number) {
    this.cameraResetting = false;
    this.targetZoom = THREE.MathUtils.clamp(this.camera.zoom + delta, 0.65, 1.9);
    this.camera.zoom = this.targetZoom;
    this.camera.updateProjectionMatrix();
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.hrRoomActive || this.worldMapActive || this.grandMarketCinematic.isActive()) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.hrRoomActive || this.worldMapActive || this.grandMarketCinematic.isActive()) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (this.screenState !== 'playing') return;
    if (dist > 8) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const activeInteractables = this.isInGrandMarket()
      ? (this.grandMarketArena?.interactables ?? [])
      : this.world.interactables;
    const hits = this.raycaster.intersectObjects(activeInteractables, false);
    const validHit = hits.find((h) => {
      let cur: THREE.Object3D | null = h.object;
      while (cur) {
        if (cur !== h.object && !cur.visible) return false;
        cur = cur.parent;
      }
      const ud = h.object.userData;
      if (ud.interactType === 'rack' && ud.minTier !== undefined) {
        return ud.minTier === this.state.shopTier;
      }
      if (ud.interactType === 'smith' && ud.smithIndex !== undefined) {
        return (ud.smithIndex as number) + 1 <= getVisibleBlacksmithCount(this.state.shopTier);
      }
      return true;
    });
    if (!validHit) return;

    const hitData = validHit.object.userData;
    if (hitData.interactType === 'grand_market_gate') {
      this.handleGrandMarketGateInteract();
      return;
    }
    if (hitData.interactType === 'return_stage1_gate') {
      this.handleReturnToStage1Interact();
      return;
    }
    if (hitData.interactType === 'grand_market_shop_entry' && hitData.marketShopId) {
      this.handleGrandMarketShopInteract(hitData.marketShopId as MarketShopId);
      return;
    }
    if (hitData.interactType === 'rack' && hitData.category) {
      const cat = hitData.category as RackCategoryId;
      if (this.playerCarrying) {
        if (hitData.isClearance && this.state.shopTier >= 3) {
          if (isClearanceWeaponForTier(this.playerCarrying, this.state.shopTier)) {
            this.tryPlaceCarriedWeapon(this.playerCarrying, WEAPONS[this.playerCarrying].material);
          } else {
            const t = STRINGS[this.state.language];
            this.callbacks.onToast(t.wrongRackMaterialToast, 'warn');
            soundEngine.playUiClick(0.7);
          }
          return;
        }
        const rackType =
          (hitData.rackType as WeaponMaterial | undefined) ??
          getRackTypeForShopTier(this.state.shopTier);
        if (!canPlaceWeaponOnRackType(this.playerCarrying, rackType)) {
          const t = STRINGS[this.state.language];
          this.callbacks.onToast(t.wrongRackMaterialToast, 'warn');
          soundEngine.playUiClick(0.7);
          return;
        }
        if (rackType === 'wood' && this.state.shopTier >= 2) {
          this.tryPlaceCarriedWeapon(this.playerCarrying, 'wood');
          return;
        }
        if (WEAPONS[this.playerCarrying].category === cat) {
          this.tryPlaceCarriedWeapon(this.playerCarrying, rackType);
          return;
        }
      }
      this.callbacks.onFocusCategory?.(cat);
      if (hitData.weaponId) {
        this.callbacks.onFocusWeapon?.(hitData.weaponId as WeaponId);
      }
    } else if (hitData.interactType === 'smith' && hitData.smithIndex !== undefined) {
      const idx = hitData.smithIndex as 0 | 1 | 2;
      if (!this.world.blacksmithBays[idx]?.root.visible) return;
      const smith = this.state.blacksmiths[idx];
      if (smith.unlocked && smith.activeCraft) {
        this.hammerSmithCraft(idx, 0.35);
      } else {
        this.callbacks.onOpenSmithsModal?.(idx);
      }
    } else if (hitData.interactType === 'checkout') {
      if (!this.tycoon.builtPads.checkout_counter) return;
      if (!this.isPlayerAtCheckout()) {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.moveCloserToCheckoutToast, 'warn');
        soundEngine.playUiClick(0.8);
      } else {
        this.tryStartManualCheckout();
      }
    } else if (hitData.interactType === 'office_door') {
      if (!this.world.officeDoorBarrier.visible) return;
      if (!this.state.officeUnlocked) {
        this.triggerUnlockOffice();
      }
    } else if (hitData.interactType === 'office_desk') {
      if (this.state.officeUnlocked) {
        this.callbacks.onOpenOfficeModal?.();
      }
    } else if (hitData.interactType === 'order_board') {
      if (!this.world.orderBoardGroup.visible) return;
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOrdersModal?.('board');
    } else if (hitData.interactType === 'order_collection') {
      if (!this.world.orderCollectionGroup.visible) return;
      if (this.playerCarrying && this.playerCarryingOrderId) {
        this.tryPlaceOrderCarriedWeapon();
      } else {
        soundEngine.playUiClick(1.05);
        this.callbacks.onOpenOrdersModal?.('active');
      }
    } else if (hitData.interactType === 'special_customer') {
      if (this.incomingSpecialOffer) {
        soundEngine.playUiClick(1.08);
        this.callbacks.onSpecialCustomerOffer?.({ ...this.incomingSpecialOffer, items: this.incomingSpecialOffer.items.map((it) => ({ ...it })) });
      }
    }
  };

  public setScreenState(next: GameScreenState) {
    this.screenState = next;
    this.controls.enabled = next === 'playing';
    if (next !== 'playing') {
      this.clearHeldInputs();
    } else {
      this.cameraResetting = true;
    }
    soundEngine.setForgeAmbient(
      this.screenState === 'playing' && this.state.shopTier >= 3 && !this.state.muted,
    );
  }

  public resetCamera() {
    this.targetZoom = 1.0;
    this.cameraResetting = true;
  }

  public getState(): ShopSaveState {
    return this.state;
  }

  public setLanguage(lang: 'ar' | 'en') {
    this.state.language = lang;
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public setMuted(muted: boolean) {
    this.state.muted = muted;
    soundEngine.setMuted(muted);
    soundEngine.setForgeAmbient(
      this.screenState === 'playing' && this.state.shopTier >= 3 && !muted,
    );
    saveGameState(this.state);
  }

  public setMoveSensitivity(sensitivity: number) {
    this.moveSensitivity = Math.max(0.7, Math.min(1.4, sensitivity));
  }

  public setGraphicsQuality(quality: 'low' | 'medium' | 'high') {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      if (this.keyLight.shadow.mapSize.x !== 1024) {
        this.keyLight.shadow.mapSize.set(1024, 1024);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      if (this.keyLight.shadow.mapSize.x !== 2048) {
        this.keyLight.shadow.mapSize.set(2048, 2048);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setTargetFps(fps: TargetFps) {
    // Only updates frame pacing cap — never reduces textures, shadows, AO, lighting, or geometry
    this.framePacer.setTargetFps(fps);
  }

  public getDisplayFpsStatus(): DisplayFpsStatus {
    return this.framePacer.getStatus();
  }

  private freezeStaticWorldNodes() {
    const dynamicRoots = new Set<THREE.Object3D>([
      this.world.doorLeftPivot,
      this.world.doorRightPivot,
      this.world.playerRig.group,
      this.world.staffRigs.cashier.group,
      this.world.staffRigs.cashier2.group,
      this.world.staffRigs.producer.group,
      this.world.staffRigs.stocker.group,
      this.world.staffRigs.employee4.group,
      this.world.staffRigs.employee5.group,
      this.world.staffRigs.treasurer.group,
      this.world.hall2DividingWallGroup,
      this.world.hall2PreExpansionProps,
      this.world.registerGroup,
      this.world.interactionRing,
      this.world.officeDoorBarrier,
      this.world.tier2WoodClearanceRack,
      this.world.tier3ClearanceRack,
      this.world.forgeLight,
      this.world.forgeLightBay1,
      this.tycoonRigs.woodenSwordFactory.root,
      this.tycoonRigs.hall2Wing.root,
      this.tycoonRigs.cashPile.group,
      this.tycoonRigs.cashPile2.group,
      this.tycoonRigs.unifiedCounters[1].root,
      this.tycoonRigs.unifiedCounters[2].root,
      this.factoryVfx.root,
      this.grandMarketGate.root,
    ]);
    for (const wid of TYCOON_WEAPON_ORDER) {
      dynamicRoots.add(this.tycoonRigs.factories[wid].root);
      const rRig = this.tycoonRigs.displayRacks[wid];
      if (rRig) dynamicRoots.add(rRig.root);
    }
    for (const padId of TYCOON_PAD_ORDER) {
      dynamicRoots.add(this.tycoonRigs.buildPads[padId].group);
    }
    for (const bay of this.world.blacksmithBays) {
      dynamicRoots.add(bay.root);
    }
    for (const light of this.world.torchLights) {
      dynamicRoots.add(light);
    }
    for (const flame of this.world.torchFlames) {
      dynamicRoots.add(flame);
    }
    for (const smoke of this.world.tier3SmokeSprites) {
      dynamicRoots.add(smoke.mesh);
    }
    for (const heat of this.world.tier3HeatMeshes) {
      dynamicRoots.add(heat);
    }
    for (const glow of this.world.hearthGlowMeshes) {
      dynamicRoots.add(glow);
    }
    for (const slot of this.world.orderCollectionSlots) {
      dynamicRoots.add(slot);
    }
    for (const wId of WEAPON_ORDER) {
      for (const tierKey of [1, 2, 3] as const) {
        for (const s of this.world.rackSlotsByTier[tierKey][wId]) {
          dynamicRoots.add(s);
        }
        for (const p of this.world.rackPedestalsByTier[tierKey][wId]) {
          dynamicRoots.add(p);
        }
      }
      for (const s of this.world.forgeOutputSlots[wId]) {
        dynamicRoots.add(s);
      }
    }
    if (this.armyDriveThruRig) {
      dynamicRoots.add(this.armyDriveThruRig.root);
    }
    if (this.extraShelfRigs) {
      dynamicRoots.add(this.extraShelfRigs[1].root);
      dynamicRoots.add(this.extraShelfRigs[2].root);
    }

    this.frozenStaticNodeCount = freezeStaticSubtree(this.world.root, dynamicRoots);
  }

  public replaceState(nextState: ShopSaveState) {
    for (const c of this.customers) {
      if (c.hitbox) {
        const idx = this.world.interactables.indexOf(c.hitbox);
        if (idx >= 0) this.world.interactables.splice(idx, 1);
      }
      this.scene.remove(c.rig.group);
      c.rig.badgeTexture.dispose();
    }
    this.customers = [];
    this.state = nextState;
    this.tycoon = ensureTycoonModeState(this.state);
    this.state.gold = Math.max(this.state.gold, 7_000_000);
    this.tycoon.playerXp = Math.max(
      this.tycoon.playerXp,
      PLAYER_LEVEL_XP_TABLE[MAX_PLAYER_LEVEL],
    );
    this.tycoon.playerLevel = MAX_PLAYER_LEVEL;
    this.playerCarryStack = [];
    this.stockerCarryStack = [];
    ensureBoardOrders(this.state);
    refreshOrderStatuses(this.state);
    this.doorOpenAmount = nextState.shopOpen ? 1 : 0;
    this.spawnTimer = 3.0;
    this.specialSpawnTimer = 14;
    this.salaryTimer = 0;
    this.autoCraftCheckTimer = 0;
    this.lastEventText = null;
    this.goldenOfferAutoOpenedTxIds.clear();
    this.specialVisitorAutoOpenedIds.clear();
    this.incomingSpecialOffer = null;

    this.playerX = nextState.playerPos?.x ?? WAYPOINTS.playerSpawn.x;
    this.playerZ = nextState.playerPos?.z ?? WAYPOINTS.playerSpawn.z;
    this.playerRotY = Math.PI;
    this.clearCarryMesh(this.world.playerRig);
    this.playerCarrying = null;
    this.playerCarryingOrderId = null;

    this.stocker = {
      phase: 'idle',
      x: WORKER_IDLE_SLOTS[0].x,
      z: WORKER_IDLE_SLOTS[0].z,
      rotY: 0,
      walkCycle: 0,
      carrying: null,
      carryingOrderId: null,
      lastRack: null,
      targetWeapon: null,
      waypoints: [],
    };
    this.transportWorkers[2].agent = this.stocker;
    this.transportWorkers[2].stack = this.stockerCarryStack;
    for (const empId of [2, 3, 4, 5] as const) {
      const worker = this.transportWorkers[empId];
      worker.agent.phase = 'idle';
      worker.agent.x = worker.idleSpot.x;
      worker.agent.z = worker.idleSpot.z;
      worker.agent.rotY = 0;
      worker.agent.walkCycle = 0;
      worker.agent.carrying = null;
      worker.agent.carryingOrderId = null;
      worker.agent.lastRack = null;
      worker.agent.targetWeapon = null;
      worker.agent.waypoints = [];
      worker.stack.length = 0;
    }
    this.cashPile2SpawnCooldown = 0;
    this.hall2WallSlideT = this.tycoon.builtPads.hall_2_expansion ? 1 : 0;
    this.clearCarryMesh(this.world.staffRigs.stocker);
    this.clearCarryMesh(this.world.staffRigs.producer);
    this.clearCarryMesh(this.world.staffRigs.employee4);
    this.clearCarryMesh(this.world.staffRigs.employee5);
    this.world.staffRigs.stocker.group.position.set(
      this.transportWorkers[2].idleSpot.x,
      0,
      this.transportWorkers[2].idleSpot.z,
    );
    this.world.staffRigs.producer.group.position.set(
      this.transportWorkers[3].idleSpot.x,
      0,
      this.transportWorkers[3].idleSpot.z,
    );
    this.world.staffRigs.employee4.group.position.set(
      this.transportWorkers[4].idleSpot.x,
      0,
      this.transportWorkers[4].idleSpot.z,
    );
    this.world.staffRigs.employee5.group.position.set(
      this.transportWorkers[5].idleSpot.x,
      0,
      this.transportWorkers[5].idleSpot.z,
    );

    this.pendingLiveSpawnEntries.clear();
    this.clearStaffGreetingBubbles();
    this.cashierWalkIn = {
      active: false,
      x: CASHIER_1_STAND_SPOT.x,
      z: CASHIER_1_STAND_SPOT.z,
      rotY: 0,
      walkCycle: 0,
      stepIdx: 0,
      waypoints: [],
    };
    this.world.staffRigs.cashier.group.position.set(
      CASHIER_1_STAND_SPOT.x,
      0,
      CASHIER_1_STAND_SPOT.z,
    );
    this.world.staffRigs.cashier.group.rotation.y = 0;

    this.treasurerAgent = {
      phase: 'idle',
      x: TREASURER_IDLE_SPOT.x,
      z: TREASURER_IDLE_SPOT.z,
      rotY: 0,
      walkCycle: 0,
      stepIdx: 0,
      targetPile: null,
      waypoints: [],
      collectCooldown: 0,
    };
    this.world.staffRigs.treasurer.group.position.set(
      TREASURER_IDLE_SPOT.x,
      0,
      TREASURER_IDLE_SPOT.z,
    );
    this.world.staffRigs.treasurer.group.rotation.y = 0;
    this.armyCashierAgent = {
      phase: 'idle',
      x: ARMY_CASHIER_STAND_SPOT.x,
      z: ARMY_CASHIER_STAND_SPOT.z,
      rotY: -Math.PI / 2,
      walkCycle: 0,
      stepIdx: 0,
      carryingWeapon: null,
      handoffCooldown: 0,
      waypoints: [],
    };
    this.clearCarryMesh(this.world.staffRigs.armyCashier);
    this.world.staffRigs.armyCashier.group.position.set(
      ARMY_CASHIER_STAND_SPOT.x,
      0,
      ARMY_CASHIER_STAND_SPOT.z,
    );
    this.world.staffRigs.armyCashier.group.rotation.y = -Math.PI / 2;
    this.armyCashPileCooldown = 0;
    this.hrStage?.syncFromTycoon(this.tycoon);
    this.grandMarketCinematic.cancel();
    this.worldMapActive = false;
    this.worldMapSelectedNode = 'stage1';
    this.unloadWorldMapStage();
    this.unloadGrandMarketArena();
    this.checkStage1CompletionAndSyncGate(false);

    migrateSaveToUnifiedLayout(this.state);
    this.playerX = this.state.playerPos?.x ?? SHOP_LAYOUT.playerSpawn.x;
    this.playerZ = this.state.playerPos?.z ?? SHOP_LAYOUT.playerSpawn.z;

    this.world.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.world.playerRig.group.rotation.y = this.playerRotY;
    this.world.playerRig.group.visible = true;
    const resetTarget = clampCameraTargetToShopBounds(this.playerX, this.playerZ, {
      hall2Open: Boolean(this.tycoon.builtPads.hall_2_expansion),
      armyDriveThruOpen: Boolean(this.tycoon.builtPads.army_drive_thru),
    });
    this.controls.target.set(resetTarget.x, PLAYER_EYE_Y, resetTarget.z);
    this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);
    this.controls.update();

    soundEngine.setMuted(nextState.muted);
    saveGameState(this.state);
    this.syncRackVisuals();
    this.syncWorldUpgradesAndStaff();
    this.refreshNearbyZone();
    this.emitHudSnapshot();
  }

  private clearCarryMesh(rig: StaffRig | CharacterRig) {
    while (rig.carryMount.children.length > 0) {
      const child = rig.carryMount.children[0];
      rig.carryMount.remove(child);
      this.disposeChildGeometries(child);
    }
    const rightHandAnchor = rig.group.userData?.rightHandAnchor as THREE.Group | undefined;
    if (rightHandAnchor) {
      while (rightHandAnchor.children.length > 0) {
        const child = rightHandAnchor.children[0];
        rightHandAnchor.remove(child);
        this.disposeChildGeometries(child);
      }
    }
  }

  private getActiveShopObstacles(): ObstacleBox[] {
    return getShopObstacles(
      this.state.officeUnlocked,
      this.state.shopTier,
      this.hasClearanceStock(),
      this.tycoon?.builtPads,
    );
  }

  private buildInteriorAvoidancePath(from: Point2D, to: Point2D, agentRadius = 0.34): Point2D[] {
    const obstacles = this.getActiveShopObstacles();
    return buildObstacleAwarePath(from, to, obstacles, {
      agentRadius,
      hall2Open: Boolean(this.tycoon?.builtPads.hall_2_expansion),
      officeUnlocked: this.state.officeUnlocked,
    });
  }

  private buildCustomerLeaveWithAvoidance(
    fromX: number,
    fromZ: number,
    exitSide: 'left' | 'right' | 'south',
  ): Point2D[] {
    const exitTail = buildLeaveShopPath(exitSide);
    if (fromZ < 8.45) {
      const toFoyer = this.buildInteriorAvoidancePath(
        { x: fromX, z: fromZ },
        { ...WAYPOINTS.foyer },
        0.4,
      );
      return [...toFoyer, ...exitTail.slice(1)];
    }
    return buildTycoonLeaveShopPath(fromX, exitSide);
  }

  private createGripPivotedWeapon(weaponId: WeaponId): THREE.Group {
    const tier = getWeaponVisualTier(this.state.productLevels[weaponId] ?? 1);
    const mesh = createWeaponMeshById(weaponId, this.materials, tier);
    // Shift weapon inside a grip pivot so its leather handle (y ≈ +0.12 in local weapon coordinates) rests directly at the character's right hand (0,0,0)
    const pivot = new THREE.Group();
    mesh.position.set(0, -0.12, 0);
    pivot.add(mesh);
    return pivot;
  }

  private createCenteredCarryWeapon(weaponId: WeaponId): THREE.Group {
    const tier = getWeaponVisualTier(this.state.productLevels[weaponId] ?? 1);
    const mesh = createWeaponMeshById(weaponId, this.materials, tier);
    // Centered at (0, 0, 0) so horizontally rotated weapons on the back/chest stack sit dead-center with zero lateral drift
    const pivot = new THREE.Group();
    mesh.position.set(0, 0, 0);
    pivot.add(mesh);
    return pivot;
  }

  private getSwordRackSlotWorldPosition(slotIndex: number): { x: number; y: number; z: number } {
    const clamped = Math.max(0, Math.min(5, slotIndex));
    const isTop = clamped >= 3;
    const col = clamped % 3;
    const px = -0.68 + col * 0.68;
    const py = isTop ? 1.1 : 0.42;
    const pz = isTop ? -0.14 : 0.24;
    // t1SwordRackGroup is at (-7.35, 0, 2.7) with rotY = Math.PI / 2 inside tier1Group (scale 1.2, 1, 1.2)
    return {
      x: (-7.35 + pz) * 1.2,
      y: py + 0.32,
      z: (2.7 - px) * 1.2,
    };
  }

  private getFactoryCollectionSlotWorldPosition(
    slotIndex: number,
    weaponId: TycoonWeaponId = 'woodenSword',
  ): { x: number; y: number; z: number } {
    const loc = getCollectionSlotLocalPosition(Math.max(0, slotIndex));
    const colPos = this.tycoonRigs?.factories[weaponId]?.collectionWorldPos ?? { x: -5.4, z: -3.45 };
    return {
      x: colPos.x + loc.x,
      y: loc.y + 0.14,
      z: colPos.z + loc.z,
    };
  }

  private getRackSlotWorldPosition(
    weaponId: WeaponId,
    slotIndex: number,
  ): { x: number; y: number; z: number } {
    if (isTycoonWeaponId(weaponId) && this.tycoonRigs?.unifiedCounters) {
      const counterId = getUnifiedCounterForWeapon(weaponId);
      const rig = this.tycoonRigs.unifiedCounters[counterId];
      if (rig) {
        const perRackCap = getPerRackCapacityForWeapon(this.tycoon, weaponId);
        const wp = rig.getSlotWorldPosition(weaponId, slotIndex, perRackCap);
        return { x: wp.x, y: wp.y, z: wp.z };
      }
    }
    if (isTycoonWeaponId(weaponId)) {
      const bay = getUnifiedCounterBayLayout(weaponId);
      const col = Math.max(0, slotIndex) % 3;
      const row = Math.floor(Math.max(0, slotIndex) / 3);
      return {
        x: bay.x - 0.62 + col * 0.62,
        y: 1.04,
        z: bay.z + (row === 0 ? 0.16 : -0.18),
      };
    }
    return this.getSwordRackSlotWorldPosition(slotIndex);
  }

  private setCarryMesh(rig: StaffRig, weaponId: WeaponId | null) {
    this.clearCarryMesh(rig);
    if (weaponId) {
      const m = this.createCenteredCarryWeapon(weaponId);
      configureStackCarryWeaponPose(weaponId, m, 0);
      rig.carryMount.add(m);
    }
  }

  private setCarryStackMeshes(rig: StaffRig, stack: WeaponId[]) {
    this.clearCarryMesh(rig);
    for (let i = 0; i < stack.length; i++) {
      const wId = stack[i];
      const m = this.createCenteredCarryWeapon(wId);
      configureStackCarryWeaponPose(wId, m, i);
      rig.carryMount.add(m);
    }
  }

  private spawnWeaponTransferArc(
    weaponId: WeaponId,
    fromX: number,
    fromY: number,
    fromZ: number,
    toX: number,
    toY: number,
    toZ: number,
    opts?: { delay?: number; soundKind?: 'pickup' | 'rack'; soundStep?: number },
  ) {
    const group = this.createGripPivotedWeapon(weaponId);
    group.scale.setScalar(0.76);
    group.position.set(fromX, fromY, fromZ);
    group.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    const delay = opts?.delay ?? 0;
    group.visible = delay <= 0;
    this.scene.add(group);
    const horizDist = Math.hypot(toX - fromX, toZ - fromZ);
    this.weaponTransferArcs.push({
      group,
      startX: fromX,
      startY: fromY,
      startZ: fromZ,
      endX: toX,
      endY: toY,
      endZ: toZ,
      arcPeak: Math.min(1.65, 0.86 + horizDist * 0.2),
      spinRate: 9.8 * (0.9 + Math.random() * 0.2),
      delay,
      elapsed: 0,
      duration: 0.165,
      soundKind: opts?.soundKind,
      soundStep: opts?.soundStep,
      soundPlayed: false,
    });
  }

  private triggerElasticBounce(target: THREE.Object3D | null | undefined) {
    if (!target) return;
    const existing = this.elasticBounces.find((b) => b.target === target);
    if (existing) {
      existing.elapsed = 0;
      return;
    }
    this.elasticBounces.push({
      target,
      baseScale: target.scale.clone(),
      elapsed: 0,
      duration: 0.26,
    });
  }

  private spawnFloatingProfitSprite(x: number, y: number, z: number, amount: number) {
    if (amount <= 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 96);
      // Sleek matte-slate pill with warm matte-gold border
      ctx.fillStyle = 'rgba(30, 37, 56, 0.92)';
      ctx.beginPath();
      ctx.roundRect(18, 16, 220, 64, 32);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#E0B354';
      ctx.stroke();

      // Small gold coin icon on left
      ctx.fillStyle = '#E0B354';
      ctx.beginPath();
      ctx.arc(54, 48, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5EFE2';
      ctx.beginPath();
      ctx.arc(50, 44, 5, 0, Math.PI * 2);
      ctx.fill();

      // Compact +N profit value
      ctx.fillStyle = '#F5EFE2';
      ctx.font = '800 34px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${amount.toLocaleString('en-US')}`, 144, 50);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      opacity: 1,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(1.55, 0.58, 1);
    sprite.renderOrder = 32;
    this.scene.add(sprite);
    this.floatingProfitSprites.push({
      sprite,
      texture,
      elapsed: 0,
      duration: 0.95,
      startY: y,
    });
  }

  private spawnFlyingGoldCoins(
    fromX: number,
    fromZ: number,
    count: number,
    targetPos?: { x: number; y: number; z: number },
  ) {
    const safeCount = targetPos ? Math.min(4, Math.max(1, count)) : Math.min(12, Math.max(6, count));
    for (let i = 0; i < safeCount; i++) {
      const coin = createSingleGoldCoinMesh();
      const angle = (i / safeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.65;
      const spreadR = targetPos ? 0.14 : 0.24 + Math.random() * 0.44;
      const spreadX = Math.cos(angle) * spreadR;
      const spreadZ = Math.sin(angle) * spreadR;
      const startY = targetPos ? 0.92 : 0.34 + (i % 3) * 0.08;
      coin.position.set(fromX + spreadX, startY, fromZ + spreadZ);
      coin.scale.setScalar(targetPos ? 0.92 : 1.15);
      this.scene.add(coin);
      this.flyingGoldCoins.push({
        mesh: coin,
        startX: fromX + spreadX,
        startY,
        startZ: fromZ + spreadZ,
        popX: targetPos ? 0 : Math.cos(angle) * (0.35 + Math.random() * 0.28),
        popZ: targetPos ? 0 : Math.sin(angle) * (0.35 + Math.random() * 0.28),
        spinRate: 14.5 * (0.9 + Math.random() * 0.2),
        targetPos: targetPos ? { ...targetPos } : undefined,
        soundStep: targetPos ? undefined : i,
        soundPlayed: false,
        elapsed: 0,
        delay: targetPos ? 0 : i * 0.032,
        duration: targetPos ? 0.22 : 0.34 + Math.random() * 0.06,
      });
    }
  }

  private updateCheckout3dProgressBar(counterIndex: 0 | 1, active: boolean, ratio: number) {
    const bar = this.checkout3dBars[counterIndex];
    if (!bar) return;
    if (!active) {
      bar.sprite.visible = false;
      bar.lastStep = -1;
      return;
    }
    bar.sprite.visible = true;
    const clamped = Math.max(0.03, Math.min(1, ratio));
    const step = Math.round(clamped * 32);
    if (bar.lastStep === step) return;
    bar.lastStep = step;

    const ctx = bar.canvas.getContext('2d');
    if (!ctx) return;
    const w = bar.canvas.width;
    const h = bar.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Calm slate-navy & matte-gold 3D progress capsule
    ctx.fillStyle = 'rgba(30, 37, 56, 0.94)';
    ctx.beginPath();
    ctx.roundRect(6, 10, w - 12, h - 20, 22);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#E0B354';
    ctx.stroke();

    // Inner track
    const padX = 16;
    const padY = 19;
    const trackW = w - padX * 2;
    const trackH = h - padY * 2;
    ctx.fillStyle = 'rgba(20, 25, 38, 0.92)';
    ctx.beginPath();
    ctx.roundRect(padX, padY, trackW, trackH, 12);
    ctx.fill();

    // Calm olive-emerald progress fill
    const fillW = Math.max(16, trackW * clamped);
    const grad = ctx.createLinearGradient(padX, padY, padX, padY + trackH);
    grad.addColorStop(0, '#3FD087');
    grad.addColorStop(1, '#2EB872');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(padX, padY, fillW, trackH, 12);
    ctx.fill();

    // Subtle top sheen
    ctx.fillStyle = 'rgba(245, 239, 226, 0.24)';
    ctx.beginPath();
    ctx.roundRect(padX + 4, padY + 3, Math.max(8, fillW - 8), trackH * 0.34, 6);
    ctx.fill();

    bar.texture.needsUpdate = true;
  }

  private updateWeaponTransferArcs(dt: number) {
    const stepDt = Math.min(dt, 0.05);
    for (let i = this.weaponTransferArcs.length - 1; i >= 0; i--) {
      const arc = this.weaponTransferArcs[i];
      arc.elapsed += stepDt;
      if (arc.elapsed < arc.delay) continue;
      if (!arc.group.visible) arc.group.visible = true;
      const localElapsed = arc.elapsed - arc.delay;
      if (!arc.soundPlayed && arc.soundKind && arc.soundStep !== undefined) {
        arc.soundPlayed = true;
        if (arc.soundKind === 'pickup') {
          soundEngine.playItemPickup(arc.soundStep);
        } else {
          soundEngine.playRackPlace(arc.soundStep);
        }
      }
      const t = Math.min(1, localElapsed / arc.duration);
      // Fast parabolic easeOutQuad flight
      const ease = 1 - (1 - t) * (1 - t);
      const x = THREE.MathUtils.lerp(arc.startX, arc.endX, ease);
      const z = THREE.MathUtils.lerp(arc.startZ, arc.endZ, ease);
      const baseY = THREE.MathUtils.lerp(arc.startY, arc.endY, ease);
      const arcHeight = Math.sin(t * Math.PI) * arc.arcPeak;
      arc.group.position.set(x, baseY + arcHeight, z);
      arc.group.rotation.y += stepDt * arc.spinRate;
      // 60ms anticipation wind-up scale-down -> snappy easeOutBack pop in mid-air/arrival
      const pop =
        localElapsed < 0.045
          ? 0.64 + (localElapsed / 0.045) * 0.14
          : 0.78 + Math.sin(t * Math.PI) * 0.28;
      arc.group.scale.setScalar(pop);
      if (t >= 1) {
        this.factoryVfx.emitSparkleBurst(arc.endX, arc.endY + 0.1, arc.endZ, 0xfef08a, 5);
        this.scene.remove(arc.group);
        this.disposeChildGeometries(arc.group);
        this.weaponTransferArcs.splice(i, 1);
      }
    }

    // 3D Magnetic Golden Coins (accelerating vacuum pull into live player, OR Player -> Build Pad spending)
    for (let i = this.flyingGoldCoins.length - 1; i >= 0; i--) {
      const fc = this.flyingGoldCoins[i];
      fc.elapsed += stepDt;
      if (fc.elapsed < fc.delay) continue;
      const localT = fc.elapsed - fc.delay;
      const t = Math.min(1, localT / fc.duration);
      const destX = fc.targetPos ? fc.targetPos.x : this.playerX;
      const destY = fc.targetPos ? fc.targetPos.y : 1.05;
      const destZ = fc.targetPos ? fc.targetPos.z : this.playerZ;

      let cx: number;
      let cy: number;
      let cz: number;
      if (fc.targetPos) {
        const ease = 1 - (1 - t) * (1 - t);
        cx = THREE.MathUtils.lerp(fc.startX, destX, ease);
        cz = THREE.MathUtils.lerp(fc.startZ, destZ, ease);
        cy = THREE.MathUtils.lerp(fc.startY, destY, ease) + Math.sin(t * Math.PI) * 0.52;
      } else {
        // Magnetic vacuum: quick radial pop-out, then rapid cubic acceleration directly into the player
        const popPhase = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.55;
        const magnetPull = t * t * (2.2 - 1.2 * t) * t + t * t * (1 - t) * 0.45;
        const pull = Math.min(1, Math.max(0, t * t * t * 0.72 + t * t * 0.28 + magnetPull * 0.15));
        cx = THREE.MathUtils.lerp(fc.startX + fc.popX * popPhase, destX, pull);
        cz = THREE.MathUtils.lerp(fc.startZ + fc.popZ * popPhase, destZ, pull);
        cy = THREE.MathUtils.lerp(fc.startY, destY, pull) + Math.sin(t * Math.PI) * 0.78;
      }

      fc.mesh.position.set(cx, cy, cz);
      fc.mesh.rotation.y += stepDt * fc.spinRate;
      fc.mesh.rotation.x += stepDt * 6.5;
      const baseS = fc.targetPos ? 0.92 : 1.18;
      // Anticipation pop on launch, then shrink cleanly into player on magnetic absorption
      const s =
        t < 0.15
          ? baseS * (0.78 + (t / 0.15) * 0.34)
          : t > 0.68
            ? baseS * (1 - (t - 0.68) / 0.32)
            : baseS;
      fc.mesh.scale.setScalar(Math.max(0.01, s));
      if (t >= 0.84 && !fc.soundPlayed && fc.soundStep !== undefined) {
        fc.soundPlayed = true;
        if (fc.soundStep < 8) {
          soundEngine.playCoinPickupRising(fc.soundStep);
        }
        if (!fc.targetPos && fc.soundStep % 2 === 0) {
          this.factoryVfx.emitSparkleBurst(destX, destY + 0.08, destZ, 0xfde047, 5);
        }
      }
      if (t >= 1) {
        this.scene.remove(fc.mesh);
        this.disposeChildGeometries(fc.mesh);
        this.flyingGoldCoins.splice(i, 1);
      }
    }

    // Elastic squash-and-stretch bounces on Factories and Display Racks
    for (let i = this.elasticBounces.length - 1; i >= 0; i--) {
      const b = this.elasticBounces[i];
      b.elapsed += dt;
      const t = Math.min(1, b.elapsed / b.duration);
      if (t >= 1) {
        b.target.scale.copy(b.baseScale);
        this.elasticBounces.splice(i, 1);
      } else {
        const wave = Math.sin(t * Math.PI * 2) * (1 - t) * 0.11;
        b.target.scale.set(
          b.baseScale.x * (1 + wave * 0.85),
          b.baseScale.y * (1 - wave * 0.75),
          b.baseScale.z * (1 + wave * 0.85),
        );
      }
    }

    // Sleek floating +N profit sprites above Cashier #1 & #2 counters
    for (let i = this.floatingProfitSprites.length - 1; i >= 0; i--) {
      const fp = this.floatingProfitSprites[i];
      fp.elapsed += dt;
      const t = Math.min(1, fp.elapsed / fp.duration);
      const easeOut = 1 - Math.pow(1 - t, 2);
      fp.sprite.position.y = fp.startY + easeOut * 0.78;
      const pop = t < 0.16 ? 0.75 + (t / 0.16) * 0.3 : 1.05 - (t - 0.16) * 0.1;
      fp.sprite.scale.set(1.55 * pop, 0.58 * pop, 1);
      const mat = fp.sprite.material as THREE.SpriteMaterial;
      mat.opacity = t > 0.62 ? Math.max(0, 1 - (t - 0.62) / 0.38) : 1;
      if (t >= 1) {
        this.scene.remove(fp.sprite);
        fp.texture.dispose();
        mat.dispose();
        this.floatingProfitSprites.splice(i, 1);
      }
    }

    // Player ground ring stays permanently hidden (zero floor circles)
    const pRing = this.world.playerRig.groundRing;
    if (pRing) {
      pRing.visible = false;
    }

    // Animate Arcane Staff glowing crystals & orbiting sparkle motes on Hall 2 racks & factory tray
    const arcaneRack = this.tycoonRigs.displayRacks.arcaneStaff;
    if (arcaneRack && arcaneRack.root.visible) {
      for (const slot of arcaneRack.slots) {
        if (!slot.visible) continue;
        slot.traverse((obj) => {
          if (obj.userData?.arcaneCrystal) {
            obj.rotation.y += dt * 2.2;
          } else if (obj.userData?.arcaneOrbiter) {
            obj.rotation.y -= dt * 3.1;
          }
        });
      }
    }
    const arcaneFactory = this.tycoonRigs.factories.arcaneStaff;
    if (arcaneFactory && arcaneFactory.root.visible) {
      for (const slot of arcaneFactory.collectionSwords) {
        if (!slot.visible) continue;
        slot.traverse((obj) => {
          if (obj.userData?.arcaneCrystal) {
            obj.rotation.y += dt * 2.2;
          } else if (obj.userData?.arcaneOrbiter) {
            obj.rotation.y -= dt * 3.1;
          }
        });
      }
    }
  }

  public triggerClaimStarterBonus(): number {
    if (!canClaimStarterBonus(this.tycoon)) return 0;
    const bonus = claimStarterBonus(this.state, this.tycoon);
    if (bonus > 0) {
      const msg =
        this.state.language === 'ar'
          ? `مكافأة البداية: +${bonus} $ (الرصيد: ${this.state.gold} $)`
          : `Starter Bonus: +${bonus} $ (Balance: ${this.state.gold} $)`;
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'gold');
      soundEngine.playGoldenRewardChime();
      this.emitParticles(this.playerX, 1.4, this.playerZ, 20, true);
      this.syncWorldUpgradesAndStaff();
      saveGameState(this.state);
      this.emitHudSnapshot();
    }
    return bonus;
  }

  public triggerClaimDailyReward(): number {
    if (!canClaimDailyLoginReward(this.tycoon)) return 0;
    const reward = claimDailyLoginReward(this.state, this.tycoon);
    if (reward > 0) {
      const msg =
        this.state.language === 'ar'
          ? `مكافأة الدخول اليومي: +${reward} $!`
          : `Daily Login Reward: +${reward} $!`;
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'gold');
      soundEngine.playGoldenRewardChime();
      this.emitParticles(this.playerX, 1.4, this.playerZ, 22, true);
      this.syncWorldUpgradesAndStaff();
      saveGameState(this.state);
      this.emitHudSnapshot();
    }
    return reward;
  }

  public setAdBoostMultipliers(incomeMultiplier: number, speedMultiplier: number): void {
    this.adIncomeMultiplier = Math.max(1, Number.isFinite(incomeMultiplier) ? incomeMultiplier : 1);
    this.adSpeedMultiplier = Math.max(1, Number.isFinite(speedMultiplier) ? speedMultiplier : 1);
  }

  public grantAdBonusGold(amount: number): number {
    const safeAmount = Math.max(0, Math.round(amount));
    if (safeAmount <= 0) return 0;
    this.state.gold += safeAmount;
    soundEngine.playGoldenRewardChime();
    this.emitParticles(this.playerX, 1.4, this.playerZ, 26, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return safeAmount;
  }

  public setSandboxTestBoost(enabled: boolean): boolean {
    const changed = toggleSandboxTestBoost(this.state, this.tycoon, enabled);
    if (!changed) return false;
    soundEngine.playUiClick(enabled ? 1.15 : 0.9);
    this.syncWorldUpgradesAndStaff();
    this.checkStage1CompletionAndSyncGate(true);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerClaimOfflineReward(multiplier = 1): number {
    const baseClaimed = claimOfflineEarnings(this.state, this.tycoon);
    const mult = Math.max(1, Math.round(multiplier));
    const bonus = baseClaimed > 0 && mult > 1 ? baseClaimed * (mult - 1) : 0;
    if (bonus > 0) {
      this.state.gold += bonus;
    }
    const claimed = baseClaimed + bonus;
    if (claimed > 0) {
      const msg =
        this.state.language === 'ar'
          ? `تم تحصيل أرباح الغياب: +${claimed} $!`
          : `Claimed Offline Earnings: +${claimed} $!`;
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'gold');
      soundEngine.playCoinSale();
      this.emitParticles(this.playerX, 1.4, this.playerZ, 20, true);
      this.syncWorldUpgradesAndStaff();
      saveGameState(this.state);
      this.emitHudSnapshot();
    }
    return claimed;
  }

  public triggerBuildPad(padId: TycoonPadId): boolean {
    const check = canBuildTycoonPad(this.state, this.tycoon, padId);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = buildTycoonPad(this.state, this.tycoon, padId);
    if (!ok) return false;

    const def = TYCOON_BUILD_PADS[padId];
    if (padId === 'hall_2_expansion') {
      const msg =
        this.state.language === 'ar'
          ? 'تمت توسعة المتجر! تم فتح الجناح الملكي'
          : 'Shop Expanded! Royal Wing Unlocked!';
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'gold');
      soundEngine.playGoldenRewardChime();
      soundEngine.playUpgradeFanfare();
      // Celebratory golden burst along the opened West dividing archway
      for (const zBurst of [-5.2, -2.0, 1.2, 4.4]) {
        this.emitParticles(-11.35, 1.4, zBurst, 12, true);
      }
      this.hall2WallSlideT = 0.01;
    } else if (padId === 'army_drive_thru') {
      const msg =
        this.state.language === 'ar'
          ? 'تم فتح توسعة إمداد الجيش (درايف ثرو)!'
          : 'Army Drive-Thru Supply Window Unlocked!';
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'gold');
      soundEngine.playGoldenRewardChime();
      soundEngine.playUpgradeFanfare();
      this.emitParticles(ARMY_COUNTER_POS.x, 1.5, ARMY_COUNTER_POS.z, 26, true);
      this.emitParticles(ARMY_SUPPLY_RACK_POS.x, 1.4, ARMY_SUPPLY_RACK_POS.z, 18, true);
    } else {
      const title = this.state.language === 'ar' ? def.titleAr : def.titleEn;
      const msg =
        this.state.language === 'ar'
          ? `تم بناء ${title}!`
          : `Built ${title}!`;
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'upgrade');
      soundEngine.playUpgradeFanfare();
      this.emitParticles(def.x, 1.1, def.z, 24, true);
    }
    this.syncRackVisuals();
    this.syncWorldUpgradesAndStaff();
    this.checkStage1CompletionAndSyncGate(true);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeFactory(weaponId: TycoonWeaponId = 'woodenSword'): boolean {
    const check = canUpgradeWeaponFactory(this.state, this.tycoon, weaponId);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = upgradeWeaponFactory(this.state, this.tycoon, weaponId);
    if (!ok) return false;

    const f = getWeaponFactoryInstance(this.tycoon, weaponId);
    const lv = f.level;
    const stats = getWeaponFactoryStats(weaponId, lv);
    const cfg = WEAPON_CATALOG[weaponId];
    const name = this.state.language === 'ar' ? cfg.factoryNameAr : cfg.factoryNameEn;
    const msg =
      this.state.language === 'ar'
        ? `تم تطوير ${name} إلى ${lv === 5 ? 'MAX' : `Lv.${lv}`} (${stats.productionSeconds.toFixed(1)}ث / سعة ${stats.bufferCapacity})!`
        : `${name} Upgraded to ${lv === 5 ? 'MAX' : `Lv.${lv}`} (${stats.productionSeconds.toFixed(1)}s / Cap ${stats.bufferCapacity})!`;
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.factoryUpgradeFlashTimers[weaponId] = 0.45;
    this.emitParticles(cfg.factoryX, 1.8, cfg.machineZ, 28, true);
    this.emitParticles(cfg.factoryX, 2.5, cfg.machineZ, 12, true);
    syncFactoryVisualLevel(this.tycoonRigs.factories[weaponId], lv, Boolean(f.mechanicalDual));
    this.syncWorldUpgradesAndStaff();
    this.checkStage1CompletionAndSyncGate(true);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeWeaponRack(weaponId: TycoonWeaponId = 'woodenSword'): boolean {
    const check = canUpgradeWeaponRack(this.state, this.tycoon, weaponId);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = upgradeWeaponRack(this.state, this.tycoon, weaponId);
    if (!ok) return false;

    const perRackCap = getPerRackCapacityForWeapon(this.tycoon, weaponId);
    const totalCap = getRackCapacityForWeapon(this.tycoon, weaponId);
    const cfg = WEAPON_CATALOG[weaponId];
    soundEngine.playUpgradeFanfare();

    // Sync 3D rack visuals first so upgraded dimensions & gold trim appear immediately on bounce!
    this.syncRackVisuals();

    const counterId = getUnifiedCounterForWeapon(weaponId);
    const bays = this.tycoonRigs?.unifiedCounters?.[counterId]?.getBaysForWeapon(weaponId) ?? [];
    let fxPlayed = false;
    for (const bay of bays) {
      if (!this.tycoon.builtPads[bay.padId]) continue;
      this.emitParticles(bay.layout.x, 1.35, bay.layout.z, 24, true);
      this.triggerElasticBounce(bay.bayGroup);
      fxPlayed = true;
    }
    if (!fxPlayed) {
      const fallbackBay = getUnifiedCounterBayLayout(weaponId, 1);
      this.emitParticles(fallbackBay.x, 1.35, fallbackBay.z, 24, true);
    }

    this.lastEventText =
      this.state.language === 'ar'
        ? `تم تطوير ${cfg.rackNameAr} إلى ${perRackCap} أسلحة/رف (الإجمالي ${totalCap})!`
        : `${cfg.rackNameEn} upgraded to ${perRackCap}/rack (${totalCap} total)!`;
    this.checkStage1CompletionAndSyncGate(true);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeFactoryMechanical(weaponId: TycoonWeaponId = 'woodenSword'): boolean {
    const check = canUpgradeFactoryMechanical(this.state, this.tycoon, weaponId);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = upgradeFactoryMechanical(this.state, this.tycoon, weaponId);
    if (!ok) return false;

    const f = getWeaponFactoryInstance(this.tycoon, weaponId);
    const cfg = WEAPON_CATALOG[weaponId];
    soundEngine.playUpgradeFanfare();
    this.factoryUpgradeFlashTimers[weaponId] = 0.55;
    const laneOffset = DUAL_CONVEYOR_LANE_OFFSET_X;
    this.emitParticles(cfg.factoryX - laneOffset, 1.15, cfg.collectionZ - 0.72, 18, true);
    this.emitParticles(cfg.factoryX + laneOffset, 1.15, cfg.collectionZ - 0.72, 18, true);
    this.emitParticles(cfg.factoryX, 2.2, cfg.machineZ, 18, true);
    this.factoryVfx.emitSparkleBurst(cfg.factoryX - laneOffset, 0.9, cfg.collectionZ - 0.65, 0x38bdf8, 12, false);
    this.factoryVfx.emitSparkleBurst(cfg.factoryX + laneOffset, 0.9, cfg.collectionZ - 0.65, 0x38bdf8, 12, false);
    this.factoryVfx.emitAirwaveRing(cfg.factoryX, 0.75, cfg.collectionZ - 0.65, 0x38bdf8, 2.5, 0.45, 0.3);
    this.lastEventText =
      this.state.language === 'ar'
        ? `تم تفعيل التطوير الميكانيكي (خط إنتاج مزدوج) في ${cfg.factoryNameAr}!`
        : `${cfg.factoryNameEn} Mechanical Dual-Line Activated!`;
    const upgradedRig = this.tycoonRigs.factories[weaponId];
    syncFactoryVisualLevel(upgradedRig, f.level, true);
    this.triggerElasticBounce(upgradedRig.collectionTrayGroup);
    this.syncRackVisuals();
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeArmySupplyRack(): boolean {
    const check = canUpgradeArmySupplyRack(this.state, this.tycoon);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    const ok = upgradeArmySupplyRack(this.state, this.tycoon);
    if (!ok) return false;
    soundEngine.playUpgradeFanfare();
    this.emitParticles(ARMY_SUPPLY_RACK_POS.x, 1.6, ARMY_SUPPLY_RACK_POS.z, 24, true);
    this.lastEventText =
      this.state.language === 'ar'
        ? 'تمت توسعة رف إمداد الجيش إلى سعة 10 أسلحة!'
        : 'Military Supply Rack upgraded to 10 weapons!';
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeExtraShelf(hall: 1 | 2): boolean {
    const check = canUpgradeExtraShelf(this.state, this.tycoon, hall);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    const ok = upgradeExtraShelf(this.state, this.tycoon, hall);
    if (!ok) return false;
    const pos = hall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS;
    soundEngine.playUpgradeFanfare();
    this.emitParticles(pos.x, 1.45, pos.z, 24, true);
    this.triggerElasticBounce(this.extraShelfRigs[hall].root);
    this.lastEventText =
      this.state.language === 'ar'
        ? `تمت توسعة ${hall === 1 ? 'رف العرض الإضافي' : 'الرف الملكي الإضافي'} إلى سعة 6 أسلحة!`
        : `Extra Display Shelf (Hall ${hall}) upgraded to 6 weapons!`;
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradePlayerCarry(): boolean {
    const check = canUpgradePlayerCarry(
      this.state.gold,
      this.tycoon.playerCarryLevel,
      this.tycoon.playerLevel,
    );
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = upgradePlayerCarry(this.state, this.tycoon);
    if (!ok) return false;

    const newCap = getPlayerCarryCapacity(this.tycoon.playerCarryLevel);
    const msg =
      this.state.language === 'ar'
        ? `سعة الحمل: ${newCap}`
        : `Carry Capacity: ${newCap}`;
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(this.playerX, 1.4, this.playerZ, 20, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradePlayerSpeed(): boolean {
    const check = canUpgradePlayerSpeed(
      this.state.gold,
      this.tycoon.playerSpeedLevel,
      this.tycoon.playerLevel,
    );
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = upgradePlayerSpeed(this.state, this.tycoon);
    if (!ok) return false;

    const newSpeed = getPlayerSpeedMultiplier(this.tycoon.playerSpeedLevel);
    const msg =
      this.state.language === 'ar'
        ? `سرعة اللاعب: ${newSpeed.toFixed(2)}`
        : `Player Speed: ${newSpeed.toFixed(2)}`;
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(this.playerX, 1.4, this.playerZ, 20, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public setHrRoomMode(active: boolean, initialEmpId?: EmployeeId): void {
    if (this.hrRoomActive === active) {
      if (active && initialEmpId) {
        this.hrStage.selectEmployee(initialEmpId);
      }
      return;
    }

    this.hrRoomActive = active;
    this.hrStage.setVisible(active);

    if (active) {
      this.clearHeldInputs();
      this.hrStage.syncFromTycoon(this.tycoon);
      if (initialEmpId) {
        this.hrStage.selectEmployee(initialEmpId);
      }
      this.controls.enabled = false;
    } else {
      this.controls.enabled = true;
      const w = Math.max(this.container.clientWidth, 320);
      const h = Math.max(this.container.clientHeight, 240);
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      this.launchPendingLiveSpawnEntries();
    }
    this.renderActiveView(0);
  }

  public selectHrRoomEmployee(empId: EmployeeId): void {
    this.hrStage?.selectEmployee(empId);
  }

  private isInGrandMarket(): boolean {
    return (
      this.tycoon?.activeWorldStage === 'stage2_market' &&
      Boolean(this.tycoon?.world1Stage1Completed)
    );
  }

  private ensureGrandMarketArenaMounted(): GrandMarketArena {
    if (!this.grandMarketArena) {
      const gmWorld = ensureGrandMarketWorldState(this.tycoon);
      this.grandMarketArena = new GrandMarketArena(this.materials, gmWorld);
      this.scene.add(this.grandMarketArena.root);
    }
    this.grandMarketArena.setVisible(true);
    this.grandMarketArena.syncModularShops(ensureGrandMarketWorldState(this.tycoon));
    return this.grandMarketArena;
  }

  private unloadGrandMarketArena(): void {
    if (!this.grandMarketArena) return;
    this.grandMarketArena.dispose();
    this.grandMarketArena = null;
  }

  private ensureWorldMapStageMounted(): WorldMapStage {
    if (!this.worldMapStage) {
      this.worldMapStage = new WorldMapStage();
      this.scene.add(this.worldMapStage.root);
    }
    return this.worldMapStage;
  }

  private unloadWorldMapStage(): void {
    if (!this.worldMapStage) return;
    this.worldMapStage.dispose();
    this.worldMapStage = null;
  }

  /**
   * Pre-compiles active Three.js materials & shaders before dismissing the loading screen.
   */
  public prepareSceneMaterials(): void {
    if (!this.isSoftwareGl && !this.disposed) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private syncWorldMapVisuals(): void {
    if (!this.worldMapStage || !this.tycoon) return;
    const snap = getWorld1Stage1CompletionProgress(this.tycoon);
    this.worldMapStage.syncState({
      progress01: snap.progress01,
      percent: snap.percent,
      stage1Completed: Boolean(this.tycoon.world1Stage1Completed),
      activeStage: this.isInGrandMarket() ? 'stage2_market' : 'stage1',
      selectedNode: this.worldMapSelectedNode,
    });
  }

  private checkStage1CompletionAndSyncGate(allowCoronation = true): void {
    if (!this.tycoon) return;
    const { completedNow, snapshot } = evaluateAndLatchStage1Completion(this.tycoon);
    this.grandMarketGate?.syncUnlocked(
      Boolean(this.tycoon.world1Stage1Completed),
      snapshot.percent,
    );
    if (this.worldMapActive) {
      this.syncWorldMapVisuals();
    }

    const shouldCelebrate =
      allowCoronation &&
      (completedNow ||
        (Boolean(this.tycoon.world1Stage1Completed) && !this.tycoon.world1CoronationShown));

    if (shouldCelebrate) {
      this.tycoon.world1CoronationShown = true;
      soundEngine.playGoldenRewardChime();
      soundEngine.playUpgradeFanfare();
      this.emitParticles(this.playerX, 1.5, this.playerZ, 28, true);
      if (!this.isInGrandMarket()) {
        this.emitParticles(GRAND_MARKET_GATE_POS.x, 1.8, GRAND_MARKET_GATE_POS.z, 26, true);
      }
      this.lastEventText =
        this.state.language === 'ar'
          ? 'تم ختم المرحلة الأولى — سيد ورشة المملكة!'
          : 'Stage 1 Mastered — Royal Workshop Sovereign!';
      saveGameState(this.state);
      this.emitHudSnapshot();
      this.callbacks.onStage1Coronation?.();
    }
  }

  public setWorldMapMode(active: boolean, focusNode?: WorldMapNodeId): void {
    if (active) {
      if (this.hrRoomActive) {
        this.setHrRoomMode(false);
      }
      if (this.tycoon.world1Stage1Completed && !this.tycoon.world1MapBadgeDismissed) {
        this.tycoon.world1MapBadgeDismissed = true;
        saveGameState(this.state);
        this.emitHudSnapshot();
      }
      const targetNode: WorldMapNodeId =
        focusNode ?? (this.isInGrandMarket() ? 'stage2_market' : 'stage1');
      this.worldMapSelectedNode = targetNode;
      this.worldMapActive = true;
      const mapStage = this.ensureWorldMapStageMounted();
      mapStage.setVisible(true);
      this.clearHeldInputs();
      this.controls.enabled = false;
      this.syncWorldMapVisuals();
      mapStage.focusNode(targetNode, true);
      this.renderActiveView(0);
      return;
    }

    if (!this.worldMapActive) return;
    this.worldMapActive = false;
    // Memory cleanup (D): dispose World Map diorama geometry/lights/sprites when closed (keeps GLB cache)
    this.unloadWorldMapStage();
    this.controls.enabled = this.screenState === 'playing' && !this.hrRoomActive;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    this.renderActiveView(0);
  }

  public panWorldMap(dxPx: number, dyPx: number): void {
    if (!this.worldMapActive || !this.worldMapStage) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.worldMapStage.panByScreenDelta(dxPx, dyPx, w, h);
  }

  public pickWorldMapNode(clientX: number, clientY: number): WorldMapNodeId | null {
    if (!this.worldMapActive || !this.worldMapStage) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    const hit = this.worldMapStage.pickNodeAtNdc(ndcX, ndcY);
    if (hit) {
      this.worldMapSelectedNode = hit;
      this.syncWorldMapVisuals();
      this.worldMapStage.focusNode(hit, false);
      soundEngine.playUiClick(1.08);
    }
    return hit;
  }

  public selectWorldMapNode(nodeId: WorldMapNodeId): void {
    this.worldMapSelectedNode = nodeId;
    this.syncWorldMapVisuals();
    this.worldMapStage?.focusNode(nodeId, false);
  }

  public focusWorldMapNode(nodeId: WorldMapNodeId, instant = false): void {
    this.worldMapSelectedNode = nodeId;
    this.syncWorldMapVisuals();
    this.worldMapStage?.focusNode(nodeId, instant);
  }

  public travelToWorldStage(stageId: WorldStageId, viaReturnGate = false): boolean {
    if (!canTravelToWorldStage(this.tycoon, stageId)) {
      const snap = getWorld1Stage1CompletionProgress(this.tycoon);
      const msg =
        this.state.language === 'ar'
          ? `أكمل المرحلة الأولى أولاً لفتح السوق الكبير (${snap.percent}%)`
          : `Complete Stage 1 first to unlock the Grand Market (${snap.percent}%)`;
      this.callbacks.onToast(msg, 'warn');
      soundEngine.playUiClick(0.75);
      return false;
    }

    const wasInGrandMarket = this.isInGrandMarket();
    if (this.worldMapActive) {
      this.setWorldMapMode(false);
    }
    this.clearHeldInputs();
    this.grandMarketCinematic.cancel();
    this.royalPortalTransition.complete();
    this.emitPortalTransitionVisual(this.royalPortalTransition.getSnapshot());

    if (stageId === 'stage2_market') {
      // Save Stage 1 position safely before departing
      if (!wasInGrandMarket) {
        this.state.playerPos.x = Number(this.playerX.toFixed(3));
        this.state.playerPos.z = Number(this.playerZ.toFixed(3));
      }
      const gmWorld = ensureGrandMarketWorldState(this.tycoon);
      const runFirstTimeCinematic = shouldStartGrandMarketIntroCinematic(gmWorld);

      this.tycoon.activeWorldStage = 'stage2_market';
      this.tycoon.grandMarketVisited = true;

      // On first entry, spawn player cleanly in the middle of the Grand Market street
      const desiredLocal = runFirstTimeCinematic
        ? GRAND_MARKET_STREET_SPAWN_LOCAL
        : (this.tycoon.stage2PlayerPos ?? GRAND_MARKET_PLAYER_SPAWN_LOCAL);
      const safeLocal = resolveGrandMarketObstacles(desiredLocal.x, desiredLocal.z, PLAYER_RADIUS);
      this.tycoon.stage2PlayerPos = {
        x: Number(safeLocal.x.toFixed(3)),
        z: Number(safeLocal.z.toFixed(3)),
        rotY: desiredLocal.rotY ?? GRAND_MARKET_PLAYER_SPAWN_LOCAL.rotY,
      };
      this.playerX = GRAND_MARKET_ORIGIN.x + safeLocal.x;
      this.playerZ = GRAND_MARKET_ORIGIN.z + safeLocal.z;
      this.playerRotY = this.tycoon.stage2PlayerPos.rotY;

      const arena = this.ensureGrandMarketArenaMounted();
      arena.syncModularShops(gmWorld);
      this.worldMapSelectedNode = 'stage2_market';

      const targetX = THREE.MathUtils.clamp(
        this.playerX,
        GRAND_MARKET_ORIGIN.x - 9.5,
        GRAND_MARKET_ORIGIN.x + 9.5,
      );
      const targetZ = THREE.MathUtils.clamp(
        this.playerZ,
        GRAND_MARKET_ORIGIN.z - 8.0,
        GRAND_MARKET_ORIGIN.z + 8.5,
      );
      this.controls.target.set(targetX, PLAYER_EYE_Y, targetZ);
      this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);
      this.camera.lookAt(this.controls.target);

      this.world.playerRig.group.position.set(this.playerX, 0, this.playerZ);
      this.world.playerRig.group.rotation.y = this.playerRotY;

      if (runFirstTimeCinematic) {
        const shop1Bp = GRAND_MARKET_SHOP_BLUEPRINTS[0];
        this.grandMarketCinematic.start(safeLocal, shop1Bp.showcaseTarget);
      }

      soundEngine.playGoldenRewardChime();
      this.emitParticles(this.playerX, 1.4, this.playerZ, 24, true);
      const msg =
        this.state.language === 'ar'
          ? 'مرحباً بك في السوق الكبير — قلب المملكة!'
          : 'Welcome to the Grand Market — Heart of the Kingdom!';
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'gold');
    } else {
      // Save Grand Market local position before returning to Stage 1
      if (wasInGrandMarket) {
        this.tycoon.stage2PlayerPos = {
          x: Number((this.playerX - GRAND_MARKET_ORIGIN.x).toFixed(3)),
          z: Number((this.playerZ - GRAND_MARKET_ORIGIN.z).toFixed(3)),
          rotY: Number(this.playerRotY.toFixed(3)),
        };
      }
      this.tycoon.activeWorldStage = 'stage1';
      // Memory cleanup (D): dispose Grand Market scene resources when returning to Stage 1
      this.unloadGrandMarketArena();
      this.worldMapSelectedNode = 'stage1';

      const desiredX = viaReturnGate
        ? GRAND_MARKET_GATE_STAND_SPOT.x
        : (this.state.playerPos?.x ?? SHOP_LAYOUT.playerSpawn.x);
      const desiredZ = viaReturnGate
        ? GRAND_MARKET_GATE_STAND_SPOT.z + 1.1
        : (this.state.playerPos?.z ?? SHOP_LAYOUT.playerSpawn.z);
      const safePos = resolveCircleObstacles(
        desiredX,
        desiredZ,
        PLAYER_RADIUS,
        this.state.officeUnlocked,
        this.state.shopTier,
        this.hasClearanceStock(),
        this.tycoon.builtPads,
      );
      this.playerX = safePos.x;
      this.playerZ = safePos.z;
      this.state.playerPos.x = Number(this.playerX.toFixed(3));
      this.state.playerPos.z = Number(this.playerZ.toFixed(3));
      this.playerRotY = 0;

      const clamped = clampCameraTargetToShopBounds(this.playerX, this.playerZ, {
        hall2Open: Boolean(this.tycoon.builtPads.hall_2_expansion),
        armyDriveThruOpen: Boolean(this.tycoon.builtPads.army_drive_thru),
      });
      this.controls.target.set(clamped.x, PLAYER_EYE_Y, clamped.z);
      this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);
      this.camera.lookAt(this.controls.target);

      this.world.playerRig.group.position.set(this.playerX, 0, this.playerZ);
      this.world.playerRig.group.rotation.y = this.playerRotY;
      soundEngine.playUiClick(1.12);
      this.emitParticles(this.playerX, 1.35, this.playerZ, 18, true);
      const msg =
        this.state.language === 'ar'
          ? 'عدت إلى المتجر الأول (القرى الخارجية)'
          : 'Returned to First Workshop (Outer Villages)';
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'upgrade');
    }

    this.syncWorldMapVisuals();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private emitPortalTransitionVisual(snap: RoyalPortalTransitionSnapshot): void {
    const key = `${snap.phase}:${snap.active ? 1 : 0}:${Math.round(snap.veilOpacity * 40)}:${Math.round(snap.progress01 * 40)}`;
    if (key === this.lastPortalVisualKey) return;
    this.lastPortalVisualKey = key;
    this.callbacks.onPortalTransitionVisual?.(snap);
  }

  private startRoyalPortalTransition(): boolean {
    if (!this.tycoon.world1Stage1Completed || this.isInGrandMarket()) {
      return false;
    }
    if (this.royalPortalTransition.isActive()) {
      return false;
    }
    this.clearHeldInputs();
    const started = this.royalPortalTransition.trigger(() => {
      if (this.callbacks.onRequestGrandMarketTransition) {
        this.callbacks.onRequestGrandMarketTransition();
      } else {
        this.travelToWorldStage('stage2_market', false);
      }
    });
    if (!started) return false;

    soundEngine.playGoldenRewardChime();
    this.emitParticles(this.playerX, 1.35, this.playerZ, 20, true);
    this.emitParticles(
      ROYAL_PORTAL_ACTIVATION_CENTER.x,
      2.3,
      ROYAL_PORTAL_ACTIVATION_CENTER.z,
      24,
      true,
    );
    this.emitPortalTransitionVisual(this.royalPortalTransition.getSnapshot());
    return true;
  }

  private handleGrandMarketGateInteract(): boolean {
    if (this.tycoon.world1Stage1Completed) {
      return this.startRoyalPortalTransition();
    }
    const snap = getWorld1Stage1CompletionProgress(this.tycoon);
    const msg =
      this.state.language === 'ar'
        ? `بوابة السوق الكبير مقفلة — تقدّم المرحلة الأولى ${snap.percent}%`
        : `Grand Market Gate Locked — Stage 1 Progress ${snap.percent}%`;
    this.callbacks.onToast(msg, 'warn');
    soundEngine.playUiClick(0.82);
    this.callbacks.onOpenWorldMap?.('stage2_market');
    return false;
  }

  private handleReturnToStage1Interact(): boolean {
    return this.travelToWorldStage('stage1', true);
  }

  private handleGrandMarketShopInteract(shopId: MarketShopId): boolean {
    const gmWorld = ensureGrandMarketWorldState(this.tycoon);
    if (shopId === 'market_shop_1' && gmWorld.goToShopQuestActive && !gmWorld.goToShopQuestCompleted) {
      gmWorld.goToShopQuestCompleted = true;
      gmWorld.goToShopQuestActive = false;
      this.grandMarketArena?.syncModularShops(gmWorld);
      soundEngine.playGoldenRewardChime();
      saveGameState(this.state);
      this.emitHudSnapshot();
    }
    gmWorld.activeShopId = shopId;
    soundEngine.playUiClick(1.06);
    this.callbacks.onOpenGrandMarketShop?.(shopId);
    return true;
  }

  public triggerGrandMarketFactoryAction(
    shopId: MarketShopId,
    factoryId: MarketFactoryId,
  ): boolean {
    const gmWorld = ensureGrandMarketWorldState(this.tycoon);
    const res = buildOrUpgradeMarketFactory(gmWorld, shopId, factoryId, this.state);
    if (!res.ok) {
      if (res.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    soundEngine.playUpgradeFanfare();
    this.emitParticles(this.playerX, 1.4, this.playerZ, 22, true);
    this.grandMarketArena?.syncModularShops(gmWorld);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerGrandMarketSellStock(shopId: MarketShopId): number {
    const gmWorld = ensureGrandMarketWorldState(this.tycoon);
    const res = sellGrandMarketShopStock(gmWorld, shopId, this.state);
    if (res.itemsSold <= 0) {
      soundEngine.playUiClick(0.75);
      return 0;
    }
    soundEngine.playCoinSale();
    this.emitParticles(this.playerX, 1.5, this.playerZ, 20, true);
    this.grandMarketArena?.syncModularShops(gmWorld);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return res.revenue;
  }

  public triggerUnlockGrandMarketShop(shopId: MarketShopId): boolean {
    const gmWorld = ensureGrandMarketWorldState(this.tycoon);
    const res = unlockGrandMarketShop(gmWorld, shopId, this.state);
    if (!res.ok) {
      if (res.reason === 'no_gold') {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    soundEngine.playGoldenRewardChime();
    soundEngine.playUpgradeFanfare();
    this.emitParticles(this.playerX, 1.6, this.playerZ, 28, true);
    this.grandMarketArena?.syncModularShops(gmWorld);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private getStaffGreetingBubbleTexture(): THREE.CanvasTexture {
    if (this.staffGreetingBubbleTex) return this.staffGreetingBubbleTex;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 128, 128);
      // Warm parchment speech bubble + pointer tail
      ctx.fillStyle = '#F5EFE2';
      ctx.strokeStyle = '#E0B354';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(14, 14, 100, 82, 26);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(52, 94);
      ctx.lineTo(64, 114);
      ctx.lineTo(76, 94);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden 5-point star icon (icon-only greeting, zero text)
      ctx.save();
      ctx.translate(64, 55);
      ctx.fillStyle = '#E0B354';
      ctx.strokeStyle = '#9C7222';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 25 : 11;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.staffGreetingBubbleTex = tex;
    return tex;
  }

  private clearStaffGreetingBubbles(): void {
    for (const entry of this.staffGreetingBubbles.values()) {
      entry.sprite.parent?.remove(entry.sprite);
      (entry.sprite.material as THREE.SpriteMaterial).dispose();
    }
    this.staffGreetingBubbles.clear();
  }

  private getShopStaffRig(empId: EmployeeId): StaffRig {
    switch (empId) {
      case 1:
        return this.world.staffRigs.cashier;
      case 2:
        return this.world.staffRigs.stocker;
      case 3:
        return this.world.staffRigs.producer;
      case 4:
        return this.world.staffRigs.employee4;
      case 5:
        return this.world.staffRigs.employee5;
      case 6:
        return this.world.staffRigs.treasurer;
      case 7:
        return this.world.staffRigs.armyCashier;
      case 8:
        return this.world.staffRigs.cashier2;
    }
  }

  private attachStaffGreetingBubble(empId: EmployeeId): void {
    const existing = this.staffGreetingBubbles.get(empId);
    if (existing) {
      existing.sprite.parent?.remove(existing.sprite);
      (existing.sprite.material as THREE.SpriteMaterial).dispose();
      this.staffGreetingBubbles.delete(empId);
    }
    const rig = this.getShopStaffRig(empId);
    const mat = new THREE.SpriteMaterial({
      map: this.getStaffGreetingBubbleTexture(),
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(0, 2.42, 0);
    sprite.scale.set(0.96, 0.96, 1);
    sprite.renderOrder = 28;
    rig.group.add(sprite);
    this.staffGreetingBubbles.set(empId, { sprite, timer: 0, duration: 2.8 });
  }

  private startEmployeeLiveSpawnEntry(empId: EmployeeId): void {
    const doorStart: Point2D = {
      x: SHOP_LAYOUT.hrRoom.insideStandSpot.x,
      z: SHOP_LAYOUT.hrRoom.doorCenterZ,
    };
    const doorExit: Point2D = {
      x: SHOP_LAYOUT.hrRoom.triggerSpot.x - 0.55,
      z: SHOP_LAYOUT.hrRoom.doorCenterZ,
    };

    if (empId === 1) {
      this.cashierWalkIn = {
        active: true,
        x: doorStart.x,
        z: doorStart.z,
        rotY: 0,
        walkCycle: 0,
        stepIdx: 0,
        waypoints: [
          doorExit,
          ...this.buildInteriorAvoidancePath(doorExit, CASHIER_1_STAND_SPOT, 0.32),
        ],
      };
      this.world.staffRigs.cashier.group.position.set(doorStart.x, 0, doorStart.z);
    } else if (empId === 6) {
      this.treasurerAgent.phase = 'returning';
      this.treasurerAgent.x = doorStart.x;
      this.treasurerAgent.z = doorStart.z;
      this.treasurerAgent.rotY = 0;
      this.treasurerAgent.walkCycle = 0;
      this.treasurerAgent.stepIdx = 0;
      this.treasurerAgent.targetPile = null;
      this.treasurerAgent.waypoints = [
        doorExit,
        ...this.buildInteriorAvoidancePath(doorExit, TREASURER_IDLE_SPOT, 0.32),
      ];
      this.world.staffRigs.treasurer.group.position.set(doorStart.x, 0, doorStart.z);
    } else if (empId === 7) {
      this.armyCashierAgent.phase = 'walk_in';
      this.armyCashierAgent.x = doorStart.x;
      this.armyCashierAgent.z = doorStart.z;
      this.armyCashierAgent.rotY = -Math.PI / 2;
      this.armyCashierAgent.walkCycle = 0;
      this.armyCashierAgent.stepIdx = 0;
      this.armyCashierAgent.carryingWeapon = null;
      this.clearCarryMesh(this.world.staffRigs.armyCashier);
      this.armyCashierAgent.waypoints = [
        doorExit,
        ...this.buildInteriorAvoidancePath(
          doorExit,
          { x: ARMY_CASHIER_STAND_SPOT.x, z: ARMY_CASHIER_STAND_SPOT.z },
          0.32,
        ),
      ];
      this.world.staffRigs.armyCashier.group.position.set(doorStart.x, 0, doorStart.z);
    } else if (empId === 8) {
      this.world.staffRigs.cashier2.group.position.set(
        CASHIER_2_STAND_SPOT.x,
        0,
        CASHIER_2_STAND_SPOT.z,
      );
      this.world.staffRigs.cashier2.group.rotation.y = 0;
    } else {
      const worker = this.transportWorkers[empId as 2 | 3 | 4 | 5];
      if (worker) {
        worker.agent.phase = 'returning';
        worker.agent.x = doorStart.x;
        worker.agent.z = doorStart.z;
        worker.agent.rotY = 0;
        worker.agent.walkCycle = 0;
        worker.agent.targetWeapon = null;
        worker.agent.waypoints = [
          doorExit,
          ...this.buildInteriorAvoidancePath(doorExit, worker.idleSpot, 0.32),
        ];
        this.getShopStaffRig(empId).group.position.set(doorStart.x, 0, doorStart.z);
      }
    }

    this.attachStaffGreetingBubble(empId);
    this.emitParticles(doorExit.x, 1.0, doorExit.z, 10, true);
  }

  private launchPendingLiveSpawnEntries(): void {
    if (this.pendingLiveSpawnEntries.size === 0) return;
    const queued = Array.from(this.pendingLiveSpawnEntries);
    this.pendingLiveSpawnEntries.clear();
    for (let i = 0; i < queued.length; i++) {
      this.startEmployeeLiveSpawnEntry(queued[i]);
    }
  }

  public triggerHireTycoonEmployee(empId: EmployeeId): boolean {
    const check = canHireEmployee(this.state, this.tycoon, empId);
    if (!check.ok) {
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = hireEmployee(this.state, this.tycoon, empId);
    if (!ok) return false;

    this.lastEventText = `Employee ${empId}`;
    soundEngine.playUpgradeFanfare();
    const fxPos =
      empId === 1
        ? { x: CASHIER_1_STAND_SPOT.x, z: CASHIER_1_STAND_SPOT.z }
        : empId === 8
          ? { x: CASHIER_2_STAND_SPOT.x, z: CASHIER_2_STAND_SPOT.z }
          : empId === 6
            ? { x: TREASURER_IDLE_SPOT.x, z: TREASURER_IDLE_SPOT.z }
            : empId === 7
              ? { x: ARMY_CASHIER_STAND_SPOT.x, z: ARMY_CASHIER_STAND_SPOT.z }
              : this.transportWorkers[empId as 2 | 3 | 4 | 5]?.idleSpot ?? { ...SHOP_LAYOUT.staffSlots.workerIdle[0] };
    this.emitParticles(fxPos.x, 1.2, fxPos.z, 14, true);

    if (this.hrRoomActive) {
      this.pendingLiveSpawnEntries.add(empId);
    } else {
      this.startEmployeeLiveSpawnEntry(empId);
    }

    this.syncWorldUpgradesAndStaff();
    this.hrStage?.triggerCelebrate(empId);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeTycoonEmployee(
    empId: EmployeeId,
    track: EmployeeUpgradeTrack = 'speed',
  ): boolean {
    const check = canUpgradeEmployee(this.state, this.tycoon, empId, track);
    if (!check.ok) {
      soundEngine.playUiClick(0.75);
      return false;
    }

    const ok = upgradeEmployee(this.state, this.tycoon, empId, track);
    if (!ok) return false;

    const stats = getEmployeeDualStats(empId, this.tycoon.employees[empId]);
    this.lastEventText =
      empId === 1 || empId === 8
        ? `Employee ${empId} (${stats.checkoutSeconds.toFixed(2)}s)`
        : `Employee ${empId} (${stats.moveSpeed.toFixed(2)} m/s / Carry ${stats.carry})`;
    soundEngine.playUpgradeFanfare();
    this.syncWorldUpgradesAndStaff();
    this.hrStage?.triggerCelebrate(empId);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerCollectCashPile(which: 1 | 2 | 3): number {
    let totalCollected = 0;
    let originWorldX = this.playerX;
    let originWorldZ = this.playerZ;
    if (which === 1) {
      const a1 = Math.max(0, Math.round(this.tycoon.cashPileGold ?? 0));
      if (a1 > 0) {
        this.tycoon.cashPileGold = 0;
        totalCollected += a1;
        originWorldX = this.tycoonRigs.cashPile.worldPos.x;
        originWorldZ = this.tycoonRigs.cashPile.worldPos.z;
        updateCashPileVisual(this.tycoonRigs.cashPile, 0);
        this.spawnFlyingGoldCoins(
          originWorldX,
          originWorldZ,
          Math.min(10, Math.max(6, Math.ceil(a1 / 25))),
        );
        this.emitParticles(originWorldX, 0.85, originWorldZ, 14, true);
        this.spawnFloatingProfitSprite(originWorldX, 2.05, originWorldZ, a1);
      }
    }
    if (which === 2) {
      const a2 = Math.max(0, Math.round(this.tycoon.cashPile2Gold ?? 0));
      if (a2 > 0) {
        this.tycoon.cashPile2Gold = 0;
        totalCollected += a2;
        originWorldX = this.tycoonRigs.cashPile2.worldPos.x;
        originWorldZ = this.tycoonRigs.cashPile2.worldPos.z;
        updateCashPileVisual(this.tycoonRigs.cashPile2, 0);
        this.spawnFlyingGoldCoins(
          originWorldX,
          originWorldZ,
          Math.min(10, Math.max(6, Math.ceil(a2 / 25))),
        );
        this.emitParticles(originWorldX, 0.85, originWorldZ, 14, true);
        this.spawnFloatingProfitSprite(originWorldX, 2.05, originWorldZ, a2);
      }
    }
    if (which === 3) {
      const ad = ensureArmyDriveThruState(this.tycoon);
      const a3 = Math.max(0, Math.round(ad.cashPileGold ?? 0));
      if (a3 > 0) {
        ad.cashPileGold = 0;
        totalCollected += a3;
        originWorldX = this.armyDriveThruRig.cashPile.worldPos.x;
        originWorldZ = this.armyDriveThruRig.cashPile.worldPos.z;
        updateCashPileVisual(this.armyDriveThruRig.cashPile, 0);
        this.spawnFlyingGoldCoins(
          originWorldX,
          originWorldZ,
          Math.min(12, Math.max(6, Math.ceil(a3 / 50))),
        );
        this.emitParticles(originWorldX, 0.85, originWorldZ, 16, true);
        this.spawnFloatingProfitSprite(ARMY_CASH_PILE_POS.x, 2.05, ARMY_CASH_PILE_POS.z, a3);
      }
    }
    if (totalCollected <= 0) return 0;
    const boostedTotal = Math.round(totalCollected * this.adIncomeMultiplier);
    this.state.gold += boostedTotal;
    this.factoryVfx.emitSparkleBurst(originWorldX, 0.92, originWorldZ, 0xfef08a, 14);
    soundEngine.playCoinPickupRising(0);

    // Project cash pile position to 2D viewport coordinates for HUD flying gold coins + counter bounce
    _vec3.set(originWorldX, 0.85, originWorldZ).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const screenX = rect.left + ((_vec3.x + 1) * 0.5) * rect.width;
    const screenY = rect.top + ((1 - _vec3.y) * 0.5) * rect.height;
    this.callbacks.onGoldCollected?.(boostedTotal, screenX, screenY);

    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return boostedTotal;
  }

  private disposeChildGeometries(root: THREE.Object3D) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
  }

  private replaceAnchorWeaponMesh(anchor: THREE.Group, weaponId: WeaponId, tier: WeaponVisualTier) {
    while (anchor.children.length > 0) {
      const child = anchor.children[0];
      anchor.remove(child);
      this.disposeChildGeometries(child);
    }
    anchor.add(createWeaponMeshById(weaponId, this.materials, tier));
  }

  public triggerCraft(weaponId: WeaponId, smithIndex?: 0 | 1 | 2): boolean {
    const t = STRINGS[this.state.language];
    if (!isWeaponUnlockedForTier(weaponId, this.state.shopTier)) {
      this.callbacks.onToast(
        WEAPONS[weaponId].unlockTier >= 3 ? t.unlocksAtIronShop : t.unlocksAtStoneShop,
        'warn',
      );
      soundEngine.playUiClick(0.7);
      return false;
    }
    if (!isWeaponCraftableForTier(weaponId, this.state.shopTier)) {
      this.callbacks.onToast(
        this.state.shopTier >= 3 ? t.discontinuedInIronShop : t.discontinuedInStoneShop,
        'warn',
      );
      soundEngine.playUiClick(0.7);
      return false;
    }
    const ok =
      smithIndex !== undefined
        ? startCraftOnBlacksmith(this.state, smithIndex, weaponId)
        : startOrQueueCraft(this.state, weaponId);
    if (!ok) {
      const maxSlots = getDisplaySlotsPerWeapon(this.state);
      let current = this.state.inventory[weaponId] + this.state.readyBuffer[weaponId];
      for (const smith of this.state.blacksmiths) {
        if (!smith.unlocked) continue;
        if (smith.activeCraft?.weaponId === weaponId) current += 1;
        current += smith.craftQueue.filter((w) => w === weaponId).length;
      }
      if (current >= maxSlots) {
        this.callbacks.onToast(t.rackFull, 'warn');
      } else if (this.state.gold < WEAPONS[weaponId].craftCost) {
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.7);
      return false;
    }

    const bayPos = SMITH_BAY_POSITIONS[smithIndex ?? 0];
    soundEngine.playForgeStrike(this.state.shopTier >= 3);
    this.emitParticles(bayPos.anvilX, 1.15, bayPos.anvilZ, 6, false);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUnlockBlacksmith(smithIndex: 0 | 1 | 2): boolean {
    const t = STRINGS[this.state.language];
    const ok = unlockBlacksmith(this.state, smithIndex);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }
    const msg = t.smithUnlockedToast(smithIndex + 1);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const bay = SMITH_BAY_POSITIONS[smithIndex];
    this.emitParticles(bay.centerX, 1.35, bay.anvilZ, 18, true);
    this.syncWorldUpgradesAndStaff();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeBlacksmith(smithIndex: 0 | 1 | 2): boolean {
    const t = STRINGS[this.state.language];
    const prevTier = getBlacksmithVisualTier(this.state.blacksmiths[smithIndex].level);
    const ok = upgradeBlacksmith(this.state, smithIndex);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }
    const nextLvl = this.state.blacksmiths[smithIndex].level;
    const nextTier = getBlacksmithVisualTier(nextLvl);
    const tierChanged = nextTier > prevTier;
    const msg = t.smithUpgradedToast(smithIndex + 1, nextLvl, tierChanged);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const bay = SMITH_BAY_POSITIONS[smithIndex];
    this.emitParticles(bay.centerX, 1.45, bay.anvilZ, tierChanged ? 24 : 12, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerToggleBlacksmithAuto(smithIndex: 0 | 1 | 2) {
    const smith = this.state.blacksmiths[smithIndex];
    if (!smith.unlocked) return;
    smith.autoActive = !smith.autoActive;
    soundEngine.playUiClick(1.0);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public triggerSetBlacksmithSpecialty(smithIndex: 0 | 1 | 2, weaponId: WeaponId | 'auto') {
    const smith = this.state.blacksmiths[smithIndex];
    if (!smith.unlocked) return;
    smith.preferredWeapon =
      weaponId === 'auto' || isWeaponCraftableForTier(weaponId, this.state.shopTier)
        ? weaponId
        : 'auto';
    soundEngine.playUiClick(1.05);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public triggerUpgradeProduct(weaponId: WeaponId): boolean {
    const t = STRINGS[this.state.language];
    const ok = purchaseProductUpgrade(this.state, weaponId);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }
    const newLevel = this.state.productLevels[weaponId];
    const msg = t.productUpgradedToast(t.weapons[weaponId].name, newLevel);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const rackTarget = getRackLookTarget(weaponId, this.state.shopTier);
    this.emitParticles(rackTarget.x, 1.45, rackTarget.z, 16, true);
    this.syncRackVisuals();
    if (this.playerCarrying === weaponId) {
      this.setCarryMesh(this.world.playerRig, weaponId);
    }
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgrade(upgradeId: UpgradeId): boolean {
    const t = STRINGS[this.state.language];
    const ok = purchaseUpgrade(this.state, upgradeId);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const newLevel = this.state.upgrades[upgradeId];
    const msg = t.upgradedToast(t.upgrades[upgradeId].name, newLevel);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(0, 1.6, 0.2, 12, true);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerRegisterUpgrade(): boolean {
    const t = STRINGS[this.state.language];
    const ok = purchaseRegisterUpgrade(this.state);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const msg = t.registerUpgradedToast(this.state.registerLevel);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(4.85, 1.45, 4.0, 14, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUnlockOffice(): boolean {
    const t = STRINGS[this.state.language];
    const check = canUnlockOffice(this.state);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.7);
      return false;
    }

    unlockOffice(this.state);
    this.lastEventText = t.officeUnlockedToast;
    this.callbacks.onToast(t.officeUnlockedToast, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(7.65, 1.4, -0.4, 16, true);
    this.syncWorldUpgradesAndStaff();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerHireStaff(role: StaffRole): boolean {
    const t = STRINGS[this.state.language];
    const ok = hireStaff(this.state, role);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const roleName = t.staffRoles[role].name;
    const msg = t.staffHiredToast(roleName);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const fxPos =
      role === 'cashier'
        ? { x: CASHIER_1_STAND_SPOT.x, z: CASHIER_1_STAND_SPOT.z }
        : role === 'producer'
          ? { x: 3.8, z: -5.8 }
          : { x: 3.2, z: -4.8 };
    this.emitParticles(fxPos.x, 1.2, fxPos.z, 12, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeStaff(role: StaffRole): boolean {
    const t = STRINGS[this.state.language];
    const ok = upgradeStaff(this.state, role);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const roleName = t.staffRoles[role].name;
    const msg = t.staffUpgradedToast(roleName, this.state.staff[role].level);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerToggleStaffAuto(role: StaffRole) {
    if (!this.state.staff[role].hired) return;
    this.state.staff[role].autoActive = !this.state.staff[role].autoActive;
    soundEngine.playUiClick(1.0);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public setShopOpen(open: boolean) {
    if (this.state.shopOpen === open) return;
    this.state.shopOpen = open;
    const t = STRINGS[this.state.language];
    soundEngine.playWoodenDoor(open);
    const msg = open ? t.shopOpenedToast : t.shopClosedToast;
    this.lastEventText = msg;
    this.callbacks.onToast(msg, open ? 'upgrade' : 'warn');
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public toggleShopOpen(): boolean {
    const next = !this.state.shopOpen;
    this.setShopOpen(next);
    return next;
  }

  public triggerUpgradeShopTier(): boolean {
    // Section 1: Wood/Stone/Iron era progression is permanently removed; unified store design only
    return false;
  }

  public triggerPrimaryInteract(): boolean {
    if (this.screenState !== 'playing' || this.grandMarketCinematic.isActive()) return false;
    this.refreshNearbyZone();
    const zone: InteractionZoneId | undefined = this.nearbyZone?.zone;

    if (zone === 'grand_market_gate') {
      return this.handleGrandMarketGateInteract();
    }
    if (zone === 'return_stage1_gate') {
      return this.handleReturnToStage1Interact();
    }
    if (zone === 'grand_market_shop_entry' && this.nearbyZone?.marketShopId) {
      return this.handleGrandMarketShopInteract(this.nearbyZone.marketShopId as MarketShopId);
    }
    if (zone === 'checkout') {
      return this.tryStartManualCheckout();
    }
    if (zone === 'office_door') {
      return this.triggerUnlockOffice();
    }
    if (zone === 'office_desk') {
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOfficeModal?.();
      return true;
    }
    if (zone === 'order_board') {
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOrdersModal?.('board');
      return true;
    }
    if (zone === 'order_collection') {
      if (this.playerCarrying && this.playerCarryingOrderId) {
        return this.tryPlaceOrderCarriedWeapon();
      }
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOrdersModal?.('active');
      return true;
    }
    if (zone === 'special_customer') {
      if (this.incomingSpecialOffer) {
        soundEngine.playUiClick(1.08);
        this.callbacks.onSpecialCustomerOffer?.({
          ...this.incomingSpecialOffer,
          items: this.incomingSpecialOffer.items.map((it) => ({ ...it })),
        });
        return true;
      }
      return false;
    }
    if (zone === 'forge_pickup') {
      return this.tryPickUpReadyWeapon();
    }
    if (zone === 'rack_swords' || zone === 'rack_daggers' || zone === 'rack_heavy') {
      const wId = this.nearbyZone?.weaponId;
      if (wId && this.playerCarrying === wId && !this.playerCarryingOrderId) {
        return this.tryPlaceCarriedWeapon(wId, getRackTypeForShopTier(this.state.shopTier));
      }
    }
    if (zone === 'rack_wood_clearance') {
      if (
        this.playerCarrying &&
        !this.playerCarryingOrderId &&
        isClearanceWeaponForTier(this.playerCarrying, this.state.shopTier)
      ) {
        return this.tryPlaceCarriedWeapon(this.playerCarrying, WEAPONS[this.playerCarrying].material);
      }
    }
    if (zone === 'smith_0' || zone === 'smith_1' || zone === 'smith_2') {
      const idx = this.nearbyZone?.smithIndex ?? 0;
      if (idx + 1 > getVisibleBlacksmithCount(this.state.shopTier)) {
        return false;
      }
      const smith = this.state.blacksmiths[idx];
      if (!smith.unlocked) {
        return this.triggerUnlockBlacksmith(idx);
      }
      if (smith.activeCraft) {
        return this.hammerSmithCraft(idx, 0.45);
      }
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenSmithsModal?.(idx);
      return true;
    }
    return false;
  }

  private hammerSmithCraft(smithIndex: 0 | 1 | 2, boostSeconds: number): boolean {
    const smith = this.state.blacksmiths[smithIndex];
    if (!smith.unlocked || !smith.activeCraft) return false;
    const bay = SMITH_BAY_POSITIONS[smithIndex];
    this.playerWorkSwing = 0.25;
    this.playerRotY = Math.atan2(bay.anvilX - this.playerX, bay.anvilZ - this.playerZ);
    const completed = advanceBlacksmithCrafting(this.state, smithIndex, boostSeconds);
    this.emitParticles(bay.anvilX, 1.15, bay.anvilZ, 6, false);
    soundEngine.playForgeStrike(this.state.shopTier >= 3);
    if (completed.length > 0) {
      this.handleCraftFinished(completed);
    }
    this.emitHudSnapshot();
    return true;
  }

  private tryPickUpReadyWeapon(): boolean {
    // Players may ONLY pick up ready weapons when standing inside an actual
    // built Factory Weapon Collection Platform trigger zone (never near decorative barrels).
    const maxCarry = getPlayerCarryCapacity(this.tycoon.playerCarryLevel);
    if (this.playerCarryStack.length >= maxCarry) {
      return false;
    }

    let targetWeaponId: TycoonWeaponId | null = null;
    let bestDist = Infinity;
    for (const wid of TYCOON_WEAPON_ORDER) {
      const f = getWeaponFactoryInstance(this.tycoon, wid);
      if (!f.built || f.readyCount <= 0) continue;
      const colPos = this.tycoonRigs.factories[wid].collectionWorldPos;
      const dist = Math.hypot(this.playerX - colPos.x, this.playerZ - colPos.z);
      if (dist <= 1.65 && dist < bestDist) {
        bestDist = dist;
        targetWeaponId = wid;
      }
    }
    if (!targetWeaponId) return false;

    const fInst = getWeaponFactoryInstance(this.tycoon, targetWeaponId);
    const slotIdxBeforePickup = Math.max(0, fInst.readyCount - 1);
    const pickedCount = pickupFromWeaponFactoryToStack(
      this.state,
      this.tycoon,
      targetWeaponId,
      this.playerCarryStack,
      Math.min(maxCarry, this.playerCarryStack.length + 1),
    );
    if (pickedCount <= 0) {
      return false;
    }

    const pickedWeapon = this.playerCarryStack[this.playerCarryStack.length - 1] ?? targetWeaponId;
    const slotWorld = this.getFactoryCollectionSlotWorldPosition(slotIdxBeforePickup, targetWeaponId);
    this.playerCarrying = this.playerCarryStack[0] ?? pickedWeapon;
    this.playerCarryingOrderId = null;
    this.setCarryStackMeshes(this.world.playerRig, this.playerCarryStack);
    this.spawnWeaponTransferArc(
      pickedWeapon,
      slotWorld.x,
      slotWorld.y,
      slotWorld.z,
      this.playerX,
      0.82 + this.playerCarryStack.length * 0.06,
      this.playerZ,
    );
    const t = STRINGS[this.state.language];
    const msg = t.pickedUpToast(t.weapons[pickedWeapon].name);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'craft');
    soundEngine.playItemPickup();
    this.syncRackVisuals();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private tryPlaceOrderCarriedWeapon(): boolean {
    if (!this.playerCarrying || !this.playerCarryingOrderId) return false;
    const wId = this.playerCarrying;
    const orderId = this.playerCarryingOrderId;
    const ok = depositWeaponToOrderCollection(this.state, orderId, wId);
    if (!ok) {
      // Order cancelled/expired while carrying — return cleanly to regular stock or buffer
      this.playerCarryingOrderId = null;
      if (!placeWeaponOnRack(this.state, wId, WEAPONS[wId].material)) {
        this.state.readyBuffer[wId] += 1;
      }
    }
    this.playerCarrying = null;
    this.playerCarryingOrderId = null;
    this.clearCarryMesh(this.world.playerRig);
    const t = STRINGS[this.state.language];
    if (ok) {
      const msg = t.specialOrderPlacedZoneToast(t.weapons[wId].name);
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'craft');
      soundEngine.playCraftComplete();
      this.emitParticles(1.85, 1.25, -8.45, 8, false);
    }
    this.syncRackVisuals();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private tryPlaceCarriedWeapon(targetWeapon: WeaponId, targetRackType?: WeaponMaterial): boolean {
    if (this.playerCarrying !== targetWeapon || this.playerCarryingOrderId) return false;
    if (!placeWeaponOnRack(this.state, targetWeapon, targetRackType)) {
      const t = STRINGS[this.state.language];
      if (targetRackType && !canPlaceWeaponOnRackType(targetWeapon, targetRackType)) {
        this.callbacks.onToast(t.wrongRackMaterialToast, 'warn');
      } else {
        this.callbacks.onToast(t.rackFull, 'warn');
      }
      return false;
    }
    this.playerCarrying = null;
    this.playerCarryingOrderId = null;
    this.clearCarryMesh(this.world.playerRig);
    const t = STRINGS[this.state.language];
    const msg = t.stockedRackToast(t.weapons[targetWeapon].name);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'craft');
    soundEngine.playCraftComplete();
    this.syncRackVisuals();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private isPlayerAtCheckout(checkoutId?: 1 | 2): boolean {
    if (checkoutId === 1) return isPointNearCheckoutCounter(this.playerX, this.playerZ);
    if (checkoutId === 2) {
      return (
        Boolean(this.tycoon?.builtPads.checkout_counter_2) &&
        isPointNearCheckout2Counter(this.playerX, this.playerZ)
      );
    }
    return (
      isPointNearCheckoutCounter(this.playerX, this.playerZ) ||
      (Boolean(this.tycoon?.builtPads.checkout_counter_2) &&
        isPointNearCheckout2Counter(this.playerX, this.playerZ))
    );
  }

  private getFrontCheckoutCustomer(checkoutId: 1 | 2 = 1): ActiveCustomerEntity | undefined {
    const filtered = this.customers.filter((c) => (c.agent.assignedCheckout ?? 1) === checkoutId);
    return selectFrontCheckoutCustomer(filtered);
  }

  private getActiveGoldenOffer(): GoldenCheckoutOffer | null {
    const golden = this.customers.find(
      (c) =>
        c.agent.kind === 'golden' &&
        c.agent.phase === 'waiting_golden_decision' &&
        !c.agent.despawned &&
        Boolean(c.agent.goldenTxId) &&
        Boolean(c.agent.carryingWeapon),
    );
    if (!golden || !golden.agent.goldenTxId || !golden.agent.carryingWeapon) {
      return null;
    }
    return {
      txId: golden.agent.goldenTxId,
      customerId: golden.agent.id,
      weaponId: golden.agent.carryingWeapon,
      originalPrice: getTycoonWeaponSellPrice(golden.agent.carryingWeapon, this.state),
    };
  }

  private tryStartManualCheckout(): boolean {
    const targetCheckout: 1 | 2 =
      this.isPlayerAtCheckout(2) ? 2 : 1;
    const playerNearCheckout = this.isPlayerAtCheckout(targetCheckout);
    const front = this.getFrontCheckoutCustomer(targetCheckout);
    const { outcome } = beginOrAdvanceManualCheckout({
      state: this.state,
      playerNearCheckout,
      frontAgent: front?.agent,
    });

    if (outcome === 'out_of_range') {
      return false;
    }
    if (outcome === 'no_customer') {
      soundEngine.playUiClick(0.8);
      return false;
    }
    if (!front) return false;

    if (outcome === 'golden_activate') {
      this.activateGoldenOfferForCustomer(front);
      soundEngine.playUiClick(1.15);
      return true;
    }
    if (outcome === 'golden_reopen') {
      const offer = this.getActiveGoldenOffer();
      if (offer) {
        this.callbacks.onGoldenCheckoutReady?.(offer);
      }
      soundEngine.playUiClick(1.15);
      return true;
    }

    this.playerRotY = Math.atan2(front.agent.x - this.playerX, front.agent.z - this.playerZ);
    if (outcome === 'started_paying') {
      this.playerWorkSwing = 0.25;
      soundEngine.playUiClick(1.15);
    } else {
      this.playerWorkSwing = 0.16;
      soundEngine.playUiClick(1.22);
    }
    this.emitHudSnapshot();
    return true;
  }

  private activateGoldenOfferForCustomer(entity: ActiveCustomerEntity) {
    const { agent } = entity;
    if (!agent.carryingWeapon) return;
    agent.phase = 'waiting_golden_decision';
    agent.rotY = Math.PI / 2;
    if (!agent.goldenTxId) {
      agent.goldenTxId = `golden_tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }
    const offer: GoldenCheckoutOffer = {
      txId: agent.goldenTxId,
      customerId: agent.id,
      weaponId: agent.carryingWeapon,
      originalPrice: getTycoonWeaponSellPrice(agent.carryingWeapon, this.state),
    };
    if (!this.goldenOfferAutoOpenedTxIds.has(agent.goldenTxId)) {
      this.goldenOfferAutoOpenedTxIds.add(agent.goldenTxId);
      this.callbacks.onGoldenCheckoutReady?.(offer);
    }
    this.emitHudSnapshot();
  }

  public resolveGoldenCheckout(
    txId: string,
    mode: 'normal' | 'ad_reward' | 'golden_10x',
    adRewardAmount?: number,
  ): { ok: boolean; payout: number } {
    const t = STRINGS[this.state.language];
    const entity = this.customers.find(
      (c) =>
        c.agent.kind === 'golden' &&
        c.agent.goldenTxId === txId &&
        c.agent.phase === 'waiting_golden_decision' &&
        !c.agent.despawned,
    );
    if (!entity || !entity.agent.carryingWeapon || entity.agent.paymentCompleted) {
      return { ok: false, payout: 0 };
    }

    const soldWeapon = entity.agent.carryingWeapon;
    const res = completeGoldenCheckout(
      this.state,
      txId,
      soldWeapon,
      mode,
      adRewardAmount,
    );
    if (!res.ok) {
      this.callbacks.onToast(t.goldenAlreadyClaimedToast, 'warn');
      return { ok: false, payout: 0 };
    }

    // Align payout with Tycoon 6-weapon sell pricing
    const tycoonBasePrice = getTycoonWeaponSellPrice(soldWeapon, this.state);
    const tycoonPayout =
      mode === 'golden_10x'
        ? tycoonBasePrice * 10
        : mode === 'normal'
          ? tycoonBasePrice
          : res.payout;
    const delta = tycoonPayout - res.payout;
    if (delta !== 0) {
      this.state.gold = Math.max(0, this.state.gold + delta);
      this.state.totalRevenue = Math.max(0, this.state.totalRevenue + delta);
      this.state.totalProfit = Math.max(0, this.state.totalProfit + delta);
      this.state.goldenSalesRevenue = Math.max(0, (this.state.goldenSalesRevenue ?? 0) + delta);
    }

    entity.agent.paymentCompleted = true;
    entity.agent.carryingWeapon = null;
    entity.agent.carryingWeapons = [];

    awardTycoonXp(this.tycoon, getTycoonWeaponSaleXp(soldWeapon));

    const msg =
      mode === 'ad_reward' || mode === 'golden_10x'
        ? t.goldenRewardToast(tycoonPayout)
        : t.goldenNormalToast(tycoonPayout);
    this.lastEventText = msg;
    const cid: 1 | 2 = entity.agent.assignedCheckout ?? 1;
    const fxX = SHOP_LAYOUT.counters[cid].cashierX;
    const fxZ = SHOP_LAYOUT.counters[cid].cashierZ;
    this.spawnFloatingProfitSprite(fxX, 2.05, fxZ, tycoonPayout);
    if (mode === 'ad_reward' || mode === 'golden_10x') {
      soundEngine.playGoldenRewardChime();
      this.emitParticles(fxX, 1.45, fxZ, 26, true);
    } else {
      soundEngine.playCoinSale();
      this.emitParticles(fxX, 1.35, fxZ, 14, true);
    }

    // Keep the primary purchased weapon gripped in the customer's right hand; keep thought cloud hidden after purchase
    entity.rig.badgePlane.visible = false;
    entity.agent.phase = 'leaving';
    entity.agent.queueSlot = 99;
    entity.agent.waypoints = this.buildCustomerLeaveWithAvoidance(
      entity.agent.x,
      entity.agent.z,
      'south',
    );
    this.packCustomerQueue(cid);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return { ok: true, payout: tycoonPayout };
  }

  public acceptIncomingSpecialOrder(): boolean {
    const t = STRINGS[this.state.language];
    const offer = this.incomingSpecialOffer;
    if (!offer) return false;
    const res = acceptSpecialOrder(this.state, offer);
    if (!res.ok) {
      this.callbacks.onToast(t.specialMaxActiveWarning, 'warn');
      soundEngine.playUiClick(0.75);
      return false;
    }

    const title = t.specialOrderTitles[offer.titleKey] ?? offer.titleKey;
    this.callbacks.onToast(t.specialOrderAcceptedToast(title), 'upgrade');
    soundEngine.playOrderCompleteChime();
    this.dismissSpecialVisitor('happy');
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public declineIncomingSpecialOrder(): void {
    if (!this.incomingSpecialOffer) return;
    soundEngine.playUiClick(0.85);
    this.dismissSpecialVisitor('none');
    this.emitHudSnapshot();
  }

  private dismissSpecialVisitor(badge: 'happy' | 'none') {
    const visitor = this.customers.find(
      (c) => c.agent.kind === 'special' && !c.agent.despawned && c.agent.phase !== 'leaving',
    );
    this.incomingSpecialOffer = null;
    if (visitor) {
      if (badge === 'happy') {
        drawCustomerBadge(visitor.rig.badgeCanvas, visitor.rig.badgeTexture, 'happy', null);
      } else {
        visitor.rig.badgePlane.visible = false;
      }
      visitor.agent.phase = 'leaving';
      visitor.agent.waypoints = this.buildCustomerLeaveWithAvoidance(
        visitor.agent.x,
        visitor.agent.z,
        'south',
      );
    }
  }

  public acceptBoardOrder(orderId: string): boolean {
    const t = STRINGS[this.state.language];
    const target = this.state.boardOrders.find((o) => o.id === orderId);
    if (!target) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    const res = acceptSpecialOrder(this.state, target);
    if (!res.ok) {
      if (res.reason === 'max_orders') {
        this.callbacks.onToast(t.specialMaxActiveWarning, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    ensureBoardOrders(this.state);
    const title = target ? t.specialOrderTitles[target.titleKey] ?? target.titleKey : t.ordersLabel;
    this.callbacks.onToast(t.specialOrderAcceptedToast(title), 'upgrade');
    soundEngine.playCraftComplete();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public refreshBoardOffers(): void {
    this.state.boardOrders = [];
    ensureBoardOrders(this.state);
    soundEngine.playUiClick(1.05);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public assignStockToSpecialOrder(orderId: string, weaponId: WeaponId): boolean {
    const t = STRINGS[this.state.language];
    const ok = assignStockToOrder(this.state, orderId, weaponId);
    if (!ok) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    this.callbacks.onToast(t.specialStockAssignedToast(t.weapons[weaponId].name), 'craft');
    soundEngine.playCraftComplete();
    this.emitParticles(1.85, 1.2, -8.45, 8, false);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public craftForSpecialOrder(orderId: string, weaponId: WeaponId): boolean {
    const t = STRINGS[this.state.language];
    const check = canCraftForOrder(this.state, orderId, weaponId);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    if (!startCraftForOrder(this.state, orderId, weaponId)) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    const bayPos = SMITH_BAY_POSITIONS[0];
    soundEngine.playForgeStrike(this.state.shopTier >= 3);
    this.emitParticles(bayPos.anvilX, 1.15, bayPos.anvilZ, 6, false);
    this.callbacks.onToast(t.specialOrderCraftStartedToast(t.weapons[weaponId].name), 'craft');
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public deliverActiveSpecialOrder(orderId: string): boolean {
    const t = STRINGS[this.state.language];
    const order = this.state.activeOrders.find((o) => o.id === orderId);
    const res = deliverSpecialOrder(this.state, orderId);
    if (!res.ok) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    const title = order ? t.specialOrderTitles[order.titleKey] ?? order.titleKey : t.ordersLabel;
    const msg = t.specialOrderDeliveredToast(title, res.rewardGold);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'gold');
    soundEngine.playOrderCompleteChime();
    this.emitParticles(1.85, 1.35, -8.45, 22, true);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public cancelActiveSpecialOrder(orderId: string): boolean {
    const t = STRINGS[this.state.language];
    const order = this.state.activeOrders.find((o) => o.id === orderId);
    const ok = cancelSpecialOrder(this.state, orderId);
    if (!ok) return false;
    const title = order ? t.specialOrderTitles[order.titleKey] ?? order.titleKey : t.ordersLabel;
    this.callbacks.onToast(t.specialOrderCancelledToast(title), 'warn');
    soundEngine.playUiClick(0.85);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private hasClearanceStock(
    shopTier = this.state.shopTier,
    inventory = this.state.inventory,
    carrying: WeaponId | null = this.playerCarrying,
  ): boolean {
    if (shopTier === 1) return false;
    if (shopTier === 2) {
      return (
        (inventory.woodenSword ?? 0) > 0 ||
        (inventory.woodenDagger ?? 0) > 0 ||
        (carrying !== null && WEAPONS[carrying].material === 'wood')
      );
    }
    return (
      WEAPON_ORDER.some((w) => WEAPONS[w].material !== 'iron' && (inventory[w] ?? 0) > 0) ||
      (carrying !== null && WEAPONS[carrying].material !== 'iron')
    );
  }

  private syncRackVisuals() {
    const woodRackCap = this.tycoon
      ? getRackCapacityForWeapon(this.tycoon, 'woodenSword')
      : getDisplaySlotsPerWeapon(this.state);
    const swordRackBuilt = Boolean(this.tycoon?.builtPads.rack_wooden_sword);
    const woodLayout: Array<{ x: number; y: number; z: number }> =
      woodRackCap <= 2
        ? [
            { x: -0.46, y: 0.32, z: 0.38 },
            { x: 0.46, y: 0.32, z: 0.38 },
          ]
        : woodRackCap <= 4
          ? [
              { x: -0.52, y: 0.32, z: 0.38 },
              { x: 0.52, y: 0.32, z: 0.38 },
              { x: -0.52, y: 0.7, z: -0.12 },
              { x: 0.52, y: 0.7, z: -0.12 },
            ]
          : [
              { x: -0.78, y: 0.32, z: 0.38 },
              { x: 0, y: 0.32, z: 0.38 },
              { x: 0.78, y: 0.32, z: 0.38 },
              { x: -0.78, y: 0.7, z: -0.12 },
              { x: 0, y: 0.7, z: -0.12 },
              { x: 0.78, y: 0.7, z: -0.12 },
            ];

    for (const wId of WEAPON_ORDER) {
      const tier = getWeaponVisualTier(this.state.productLevels[wId] ?? 1);
      const tierChanged = this.cachedWeaponTiers[wId] !== tier;
      const unlocked = wId === 'woodenSword' && swordRackBuilt;
      const wCap = wId === 'woodenSword' ? woodRackCap : getDisplaySlotsPerWeapon(this.state);
      const count = unlocked ? Math.min(wCap, this.state.inventory[wId] ?? 0) : 0;

      for (const tierKey of [1, 2, 3] as const) {
        const slots = this.world.rackSlotsByTier[tierKey][wId];
        const pedestals = this.world.rackPedestalsByTier[tierKey][wId];
        for (let i = 0; i < slots.length; i++) {
          if (tierChanged) {
            this.replaceAnchorWeaponMesh(slots[i], wId, tier);
          }
          if (wId === 'woodenSword' && tierKey === 1 && i < woodLayout.length) {
            const pt = woodLayout[i];
            pedestals[i].position.set(pt.x, pt.y, pt.z);
            slots[i].position.set(pt.x, pt.y + 0.052, pt.z + 0.02);
            slots[i].userData.baseY = pt.y + 0.052;
          }
          if (wId === 'woodenSword' && tierKey === 1 && i < count && i >= this.lastSwordRackCount) {
            this.swordRackSlotAnimScales[i] = 0.28;
            slots[i].scale.setScalar(0.28);
          }
          slots[i].visible = i < count;
          pedestals[i].visible = unlocked && i < wCap;
        }
      }

      if (wId === 'woodenSword') {
        this.lastSwordRackCount = count;
        const statusStrip = this.world.t1SwordRackGroup.userData.statusStrip as THREE.Mesh | undefined;
        if (statusStrip) {
          const mat = statusStrip.material as THREE.MeshStandardMaterial;
          if (count <= 0) {
            mat.color.setHex(0x64748b);
            mat.emissive.setHex(0x334155);
            mat.emissiveIntensity = 0.35;
          } else if (count >= woodRackCap) {
            mat.color.setHex(0xef4444);
            mat.emissive.setHex(0xdc2626);
            mat.emissiveIntensity = 0.92;
          } else {
            mat.color.setHex(0x22c55e);
            mat.emissive.setHex(0x16a34a);
            mat.emissiveIntensity = 0.78;
          }
        }
      }

      const outSlots = this.world.forgeOutputSlots[wId];
      for (let i = 0; i < outSlots.length; i++) {
        outSlots[i].visible = false;
      }
      this.cachedWeaponTiers[wId] = tier;
    }

    if (this.tycoonRigs && this.tycoon) {
      for (const wid of TYCOON_WEAPON_ORDER) {
        const f = getWeaponFactoryInstance(this.tycoon, wid);
        const effectiveCap = getEffectiveFactoryBufferCapacity(f);
        const fRig = this.tycoonRigs.factories[wid];
        if (fRig) {
          for (let i = 0; i < fRig.collectionSwords.length; i++) {
            fRig.collectionSwords[i].visible = i < f.readyCount;
          }
          for (let i = 0; i < fRig.collectionSlotCradles.length; i++) {
            fRig.collectionSlotCradles[i].visible = i < effectiveCap;
          }
        }
        const rRig = this.tycoonRigs.displayRacks[wid];
        if (rRig) {
          rRig.root.visible = false;
        }
      }

      // Sync both Hall Fixtures (12 evolving display racks + standalone cashiers)
      const hall2Open = Boolean(this.tycoon.builtPads.hall_2_expansion);
      const rackLevels = ensureTycoonRackLevelsMap(this.tycoon);
      const capacities = {} as Record<TycoonWeaponId, number>;
      for (const w of TYCOON_WEAPON_ORDER) {
        capacities[w] = getPerRackCapacityForWeapon(this.tycoon, w);
      }
      for (const counterId of [1, 2] as const) {
        const cRig = this.tycoonRigs.unifiedCounters[counterId];
        if (!cRig) continue;
        cRig.syncState({
          visible: counterId === 1 ? true : hall2Open,
          builtPads: this.tycoon.builtPads,
          inventory: this.state.inventory,
          capacities,
          rackLevels,
          cashierBuilt:
            counterId === 1
              ? Boolean(this.tycoon.builtPads.checkout_counter)
              : Boolean(this.tycoon.builtPads.checkout_counter_2),
        });
      }
    }

    // Sync Order Collection Zone 3D weapon slots
    const collectedWeapons = getTotalOrderCollectedItems(this.state);
    const sig = collectedWeapons
      .map((wId) => `${wId}:${getWeaponVisualTier(this.state.productLevels[wId] ?? 1)}`)
      .join('|');
    if (sig !== this.cachedOrderCollectionSig) {
      this.cachedOrderCollectionSig = sig;
      const slots = this.world.orderCollectionSlots;
      for (let i = 0; i < slots.length; i++) {
        const anchor = slots[i];
        while (anchor.children.length > 0) {
          const child = anchor.children[0];
          anchor.remove(child);
          this.disposeChildGeometries(child);
        }
        if (i < collectedWeapons.length) {
          const wId = collectedWeapons[i];
          const wTier = getWeaponVisualTier(this.state.productLevels[wId] ?? 1);
          anchor.add(createWeaponMeshById(wId, this.materials, wTier));
          anchor.visible = true;
        } else {
          anchor.visible = false;
        }
      }
    }

    this.world.tier2WoodClearanceRack.visible = false;
    this.world.tier3ClearanceRack.visible = false;
  }

  private syncWorldUpgradesAndStaff() {
    // Section 1: Unified store design throughout the game (no Wood/Stone/Iron era switching)
    this.state.shopTier = 1;
    const tier = 1;

    this.world.tier1Group.visible = true;
    this.world.tier2Group.visible = false;
    this.world.tier3Group.visible = false;
    this.world.doorLeftWood.visible = true;
    this.world.doorRightWood.visible = true;
    this.world.doorLeftStone.visible = false;
    this.world.doorRightStone.visible = false;
    this.world.doorLeftIron.visible = false;
    this.world.doorRightIron.visible = false;
    this.world.doorLeftPivot.rotation.y = this.doorOpenAmount * 1.42;
    this.world.doorRightPivot.rotation.y = -this.doorOpenAmount * 1.42;
    // Permanently hide all legacy separate counter, register, office annex, and display racks
    this.world.registerGroup.visible = false;
    this.world.t1Counter.visible = false;
    this.world.t1SwordRackGroup.visible = false;
    this.world.t1DaggerRackGroup.visible = false;
    this.world.t1ForgeOutputBenchGroup.visible = false;
    this.world.orderBoardGroup.visible = false;
    this.world.orderCollectionGroup.visible = false;

    const lightCfg = getTierLightingConfig(tier);
    this.currentLightCfg = lightCfg;
    this.renderer.toneMappingExposure = lightCfg.exposure;
    this.scene.environmentIntensity = lightCfg.environmentIntensity;
    this.hemiLight.color.setHex(lightCfg.hemi.skyColor);
    this.hemiLight.groundColor.setHex(lightCfg.hemi.groundColor);
    this.hemiLight.intensity = lightCfg.hemi.intensity;
    this.keyLight.color.setHex(lightCfg.key.color);
    this.keyLight.intensity = lightCfg.key.intensity;
    this.keyLight.position.set(...lightCfg.key.position);
    this.fillLight.color.setHex(lightCfg.fill.color);
    this.fillLight.intensity = lightCfg.fill.intensity;
    this.fillLight.position.set(...lightCfg.fill.position);
    this.rimLight.color.setHex(lightCfg.rim.color);
    this.rimLight.intensity = lightCfg.rim.intensity;
    this.rimLight.position.set(...lightCfg.rim.position);

    this.world.forgeLight.intensity = 0;
    this.world.forgeLightBay1.intensity = 0;

    soundEngine.setForgeAmbient(false);

    for (let i = 0; i < this.world.registerTiers.length; i++) {
      this.world.registerTiers[i].visible = false;
    }

    this.world.officeDoorBarrier.visible = !Boolean(this.tycoon?.builtPads.hr_room);

    // Section 4: Staff positions aligned to Unified Counters (Cashier #1 & #2 face +Z toward straight customer queues)
    const cashier2Built = Boolean(this.tycoon?.builtPads.checkout_counter_2);
    const hall2Open = Boolean(this.tycoon?.builtPads.hall_2_expansion);
    this.world.staffRigs.cashier.group.visible =
      Boolean(this.tycoon?.builtPads.checkout_counter) &&
      Boolean(this.tycoon?.employees[1].hired);
    if (!this.cashierWalkIn.active) {
      this.world.staffRigs.cashier.group.position.set(
        CASHIER_1_STAND_SPOT.x,
        0,
        CASHIER_1_STAND_SPOT.z,
      );
      this.world.staffRigs.cashier.group.rotation.y = 0;
    }
    this.world.staffRigs.cashier2.group.visible =
      cashier2Built && Boolean(this.tycoon?.employees[8]?.hired);
    this.world.staffRigs.cashier2.group.position.set(
      CASHIER_2_STAND_SPOT.x,
      0,
      CASHIER_2_STAND_SPOT.z,
    );
    this.world.staffRigs.cashier2.group.rotation.y = 0;
    this.world.staffRigs.stocker.group.visible = Boolean(this.tycoon?.employees[2].hired);
    this.world.staffRigs.producer.group.visible = Boolean(this.tycoon?.employees[3].hired);
    this.world.staffRigs.employee4.group.visible = Boolean(this.tycoon?.employees[4].hired);
    this.world.staffRigs.employee5.group.visible = Boolean(this.tycoon?.employees[5].hired);
    this.world.staffRigs.treasurer.group.visible = Boolean(this.tycoon?.employees[6]?.hired);
    this.world.staffRigs.armyCashier.group.visible =
      Boolean(this.tycoon?.builtPads.army_drive_thru) &&
      Boolean(this.tycoon?.employees[7]?.hired);
    this.hrStage?.syncFromTycoon(this.tycoon);

    // Right Hall 2 dividing wall & pre-expansion outdoor props visibility
    this.world.hall2PreExpansionProps.visible = !hall2Open;
    if (!hall2Open) {
      this.hall2WallSlideT = 0;
      this.world.hall2DividingWallGroup.visible = true;
      this.world.hall2DividingWallGroup.position.y = 0;
    } else if (this.hall2WallSlideT === 0) {
      this.hall2WallSlideT = 1;
      this.world.hall2DividingWallGroup.visible = false;
    }

    // Hide all legacy blacksmith bays (replaced by Automated Weapon Factories)
    for (let idx = 0; idx < 3; idx++) {
      this.world.blacksmithBays[idx].root.visible = false;
    }

    if (this.tycoonRigs && this.tycoon) {
      for (const wid of TYCOON_WEAPON_ORDER) {
        const f = getWeaponFactoryInstance(this.tycoon, wid);
        const fRig = this.tycoonRigs.factories[wid];
        fRig.root.visible = Boolean(f.built);
        if (f.built) {
          syncFactoryVisualLevel(fRig, f.level, Boolean(f.mechanicalDual));
        }
        const rRig = this.tycoonRigs.displayRacks[wid];
        if (rRig) {
          rRig.root.visible = false;
        }
      }

      const armyBuilt = Boolean(this.tycoon.builtPads.army_drive_thru);
      this.tycoonRigs.hall2Wing.root.visible = hall2Open;
      this.tycoonRigs.hall2Wing.cashier2CounterGroup.visible = false;
      this.tycoonRigs.hall2Wing.setArmyDriveThruOpen(armyBuilt);
      this.world.setArmyDriveThruOpen(armyBuilt);

      if (this.armyDriveThruRig) {
        const ad = ensureArmyDriveThruState(this.tycoon);
        this.armyDriveThruRig.syncFromState(armyBuilt, ad, this.elapsed);
        this.armyDriveThruRig.cashPile.group.visible = armyBuilt;
        updateCashPileVisual(this.armyDriveThruRig.cashPile, ad.cashPileGold);
      }

      // Legacy extra display shelves are permanently hidden
      if (this.extraShelfRigs) {
        this.extraShelfRigs[1].root.visible = false;
        this.extraShelfRigs[2].root.visible = false;
      }

      this.tycoonRigs.cashPile.group.visible = Boolean(this.tycoon.builtPads.checkout_counter);
      updateCashPileVisual(this.tycoonRigs.cashPile, this.tycoon.cashPileGold);

      this.tycoonRigs.cashPile2.group.visible = cashier2Built;
      updateCashPileVisual(this.tycoonRigs.cashPile2, this.tycoon.cashPile2Gold ?? 0);

      // Sync both Unified Counters on every upgrade / state refresh
      this.syncRackVisuals();

      for (const padId of TYCOON_PAD_ORDER) {
        const padRig = this.tycoonRigs.buildPads[padId];
        // Permanently omit legacy extra standalone display rack pads
        const isLegacyExtraRackPad =
          padId === 'extra_rack_hall_1' || padId === 'extra_rack_hall_2';
        const visible = !isLegacyExtraRackPad && isPadVisibleForPurchase(this.tycoon, padId);
        if (!visible) {
          padRig.group.visible = false;
          padRig.wasVisible = false;
        } else {
          if (!padRig.wasVisible) {
            padRig.group.visible = true;
            padRig.revealAnim01 = 0.01;
            padRig.wasVisible = true;
          }
          updateGroundBuildPadTexture(
            padRig,
            this.state.gold >= padRig.def.cost,
            this.state.language,
          );
        }
      }
    }
  }

  private updateTycoonFactory(dt: number) {
    if (!this.tycoon || !this.tycoonRigs) return;

    // Smooth dividing-wall drop animation when Hall 2 unlocks
    if (this.hall2WallSlideT > 0 && this.hall2WallSlideT < 1) {
      this.hall2WallSlideT = Math.min(1, this.hall2WallSlideT + dt / 0.55);
      const ease = this.hall2WallSlideT * this.hall2WallSlideT;
      this.world.hall2DividingWallGroup.position.y = -ease * 4.8;
      if (this.hall2WallSlideT >= 1) {
        this.world.hall2DividingWallGroup.visible = false;
      }
    }

    // Smoothly animate newly placed wooden swords popping into their exact rack slots
    const swordSlots = this.world.rackSlotsByTier[1].woodenSword;
    for (let i = 0; i < swordSlots.length; i++) {
      if (this.swordRackSlotAnimScales[i] < 0.999) {
        this.swordRackSlotAnimScales[i] = Math.min(1, this.swordRackSlotAnimScales[i] + dt * 5.2);
        const s = this.swordRackSlotAnimScales[i];
        const eased = 1 - Math.pow(1 - s, 3);
        swordSlots[i].scale.setScalar(eased);
      }
    }

    // Refresh build pad Progressive Surprise Reveal pop-in, affordability & live payment progress
    for (const padId of TYCOON_PAD_ORDER) {
      const padRig = this.tycoonRigs.buildPads[padId];
      const isLegacyExtraRackPad =
        padId === 'extra_rack_hall_1' || padId === 'extra_rack_hall_2';
      const visible = !isLegacyExtraRackPad && isPadVisibleForPurchase(this.tycoon, padId);
      animateGroundBuildPadReveal(padRig, visible, dt, this.elapsed);
      if (padRig.group.visible) {
        const payProgress = this.activePayingPadId === padId ? this.activePayingPadProgress : 0;
        updateGroundBuildPadTexture(
          padRig,
          this.state.gold >= padRig.def.cost,
          this.state.language,
          payProgress,
        );
      }
    }

    const tickResults = tickAllTycoonFactories(this.state, this.tycoon, dt);
    let anyArrived = false;

    // Tick Army Drive-Thru cart spawning, rolling wheels & visual sync + Extra Display Shelves badge float
    const armyBuilt = Boolean(this.tycoon.builtPads.army_drive_thru);
    if (armyBuilt) {
      const ad = ensureArmyDriveThruState(this.tycoon);
      const armyTick = tickArmyDriveThru(this.state, this.tycoon, dt);
      if (armyTick.arrivedCartId) {
        soundEngine.playDoorBell();
      }
      this.armyDriveThruRig.syncFromState(true, ad, this.elapsed);
      updateCashPileVisual(this.armyDriveThruRig.cashPile, ad.cashPileGold);
    } else if (this.armyDriveThruRig.root.visible) {
      this.armyDriveThruRig.root.visible = false;
    }

    if (this.extraShelfRigs) {
      this.extraShelfRigs[1].root.visible = false;
      this.extraShelfRigs[2].root.visible = false;
    }

    for (const wid of TYCOON_WEAPON_ORDER) {
      const f = getWeaponFactoryInstance(this.tycoon, wid);
      const rig = this.tycoonRigs.factories[wid];
      if (!f.built) {
        rig.root.visible = false;
        continue;
      }
      rig.root.visible = true;

      const tickRes = tickResults[wid];
      const effectiveCap = getEffectiveFactoryBufferCapacity(f);
      const isMax = isFactoryAtMaxBuffer(f);
      const isMech = Boolean(f.mechanicalDual);
      const cfg = WEAPON_CATALOG[wid];

      const emitLaunchVfx = (sx: number, sz: number) => {
        this.emitParticles(sx, 0.78, sz, 4, false);
        if (wid === 'royalBow') {
          this.factoryVfx.emitAirwaveRing(sx, 0.62, sz, 0x2dd4bf, 1.95, 0.36, 0.24);
          this.factoryVfx.emitSparkleBurst(sx, 0.68, sz, 0x5eead4, 7);
        } else if (wid === 'arcaneStaff') {
          this.factoryVfx.emitAirwaveRing(sx, 0.62, sz, 0x38bdf8, 1.75, 0.34, 0.2);
          this.factoryVfx.emitArcaneMotes(sx, 0.68, sz, 6);
        } else if (wid === 'woodenSword') {
          this.factoryVfx.emitSawdust(sx, 0.66, sz, 6);
        } else if (wid === 'ironSword') {
          this.factoryVfx.emitForgeEmbers(sx, 0.68, sz, 5);
        } else if (wid === 'knightShield') {
          this.factoryVfx.emitPressImpactSparks(sx, 0.68, sz, 7);
        } else if (wid === 'battleAxe') {
          this.factoryVfx.emitGrindingSparks(sx, 0.68, sz, 7);
        }
      };

      if (tickRes.spawnedOnConveyor) {
        emitLaunchVfx(
          cfg.factoryX + (isMech ? -DUAL_CONVEYOR_LANE_OFFSET_X : 0),
          cfg.machineZ + 0.86,
        );
      }
      if (tickRes.spawnedOnLane2) {
        emitLaunchVfx(cfg.factoryX + DUAL_CONVEYOR_LANE_OFFSET_X, cfg.machineZ + 0.86);
      }
      if (tickRes.arrivedAtCollection) {
        anyArrived = true;
      }

      updateFactoryConveyorAndArm(
        rig,
        dt,
        f.level,
        isMax,
        f.conveyorActive,
        f.conveyorProgress,
        f.readyCount,
        effectiveCap,
        this.elapsed,
        isMech,
        Boolean(f.lane2ConveyorActive),
        f.lane2ConveyorProgress ?? 0,
        this.factoryVfx,
      );

      const flashRem = this.factoryUpgradeFlashTimers[wid] ?? 0;
      if (flashRem > 0) {
        const nextFlash = Math.max(0, flashRem - dt);
        this.factoryUpgradeFlashTimers[wid] = nextFlash;
        const p = 1 - nextFlash / 0.45;
        const bounce = nextFlash > 0 ? 1 + Math.sin(p * Math.PI) * 0.12 : 1;
        rig.root.scale.set(bounce, 1 + Math.sin(p * Math.PI) * 0.16, bounce);
      } else if (rig.root.scale.x !== 1 || rig.root.scale.y !== 1) {
        rig.root.scale.set(1, 1, 1);
      }

      const progress01 = isMax ? 1 : getFactoryCycleProgress01(f);
      updateFactoryStatusBillboard(
        rig,
        f.level,
        f.readyCount,
        effectiveCap,
        progress01,
        isMax,
        this.state.language,
        isMech,
      );
    }

    if (anyArrived) {
      soundEngine.playCraftComplete();
      this.syncRackVisuals();
      saveGameState(this.state);
      this.emitHudSnapshot();
    }
  }

  private emitParticles(x: number, y: number, z: number, count: number, isCoin: boolean) {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.35;
      slot.y = y + Math.random() * 0.2;
      slot.z = z + (Math.random() - 0.5) * 0.35;
      slot.vx = (Math.random() - 0.5) * (isCoin ? 1.4 : 2.2);
      slot.vy = isCoin ? 2.4 + Math.random() * 1.4 : 1.6 + Math.random() * 2.0;
      slot.vz = (Math.random() - 0.5) * (isCoin ? 1.4 : 2.2);
      slot.life = 0;
      slot.maxLife = isCoin ? 0.85 : 0.55;
      slot.size = isCoin ? 0.78 : 0.62;
      slot.isCoin = isCoin;
      slot.isDust = false;

      _color.setHex(isCoin ? 0xe0b354 : 0xff7b24);
      this.particleMesh.setColorAt(
        (this.particleCursor - 1 + MAX_PARTICLES) % MAX_PARTICLES,
        _color,
      );
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private emitDustPuff(x: number, z: number) {
    for (let i = 0; i < 2; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.24;
      slot.y = 0.08 + Math.random() * 0.05;
      slot.z = z + (Math.random() - 0.5) * 0.24;
      slot.vx = (Math.random() - 0.5) * 0.45;
      slot.vy = 0.45 + Math.random() * 0.28;
      slot.vz = (Math.random() - 0.5) * 0.45;
      slot.life = 0;
      slot.maxLife = 0.42;
      slot.size = 0.82;
      slot.isCoin = false;
      slot.isDust = true;

      _color.setHex(0xdcccb2);
      this.particleMesh.setColorAt(
        (this.particleCursor - 1 + MAX_PARTICLES) % MAX_PARTICLES,
        _color,
      );
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateParticles(dt: number) {
    let anyActive = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }

      if (p.isDust) {
        p.vy *= Math.max(0, 1 - 2.2 * dt);
        p.vx *= Math.max(0, 1 - 3.0 * dt);
        p.vz *= Math.max(0, 1 - 3.0 * dt);
      } else {
        p.vy -= (p.isCoin ? 3.8 : 6.2) * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = 1 - p.life / p.maxLife;
      const s = p.isDust ? p.size * (0.55 + (1 - t) * 0.65) * t : p.size * t;
      _vec3.set(p.x, p.y, p.z);
      _euler.set(p.life * (p.isDust ? 1.8 : 6), p.life * (p.isDust ? 2.2 : 8), 0);
      _quat.setFromEuler(_euler);
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updatePlayer(dt: number) {
    let inX = this.joystickVec.x;
    let inY = this.joystickVec.y;

    if (this.keysDown.has('a') || this.keysDown.has('arrowleft')) inX -= 1;
    if (this.keysDown.has('d') || this.keysDown.has('arrowright')) inX += 1;
    if (this.keysDown.has('w') || this.keysDown.has('arrowup')) inY += 1;
    if (this.keysDown.has('s') || this.keysDown.has('arrowdown')) inY -= 1;

    const inGrandMarket = this.isInGrandMarket();
    const portalTransitionActive = this.royalPortalTransition.isActive();
    const controlsLocked =
      this.worldMapActive || this.grandMarketCinematic.isActive() || portalTransitionActive;
    const mag = Math.hypot(inX, inY);
    let movedDist = 0;
    this.playerLastSpeed = 0;
    if (portalTransitionActive && !inGrandMarket) {
      // Smoothly pull player into the glowing Royal Portal core during cinematic warp
      const pullAlpha = 1 - Math.exp(-5.4 * dt);
      const nextX = THREE.MathUtils.lerp(this.playerX, ROYAL_PORTAL_ACTIVATION_CENTER.x, pullAlpha);
      const nextZ = THREE.MathUtils.lerp(this.playerZ, ROYAL_PORTAL_ACTIVATION_CENTER.z - 0.12, pullAlpha);
      movedDist = Math.hypot(nextX - this.playerX, nextZ - this.playerZ);
      this.playerX = nextX;
      this.playerZ = nextZ;
      this.playerLastSpeed = movedDist / Math.max(0.001, dt);
      let diff = Math.PI - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * expSmoothingFactor(12, dt);
    } else if (mag > 0.05 && !controlsLocked) {
      const clampedMag = Math.min(1, mag);
      const nx = inX / mag;
      const ny = inY / mag;

      this.camera.getWorldDirection(_camFwd);
      _camFwd.y = 0;
      if (_camFwd.lengthSq() < 1e-6) _camFwd.set(-1, 0, -1);
      _camFwd.normalize();
      _camRight.crossVectors(_camFwd, _up).normalize();

      const worldDx = _camRight.x * nx + _camFwd.x * ny;
      const worldDz = _camRight.z * nx + _camFwd.z * ny;

      const speed =
        PLAYER_SPEED *
        getPlayerSpeedMultiplier(this.tycoon.playerSpeedLevel) *
        this.adSpeedMultiplier *
        this.moveSensitivity;
      this.playerLastSpeed = speed * clampedMag;
      const targetX = this.playerX + worldDx * speed * clampedMag * dt;
      const targetZ = this.playerZ + worldDz * speed * clampedMag * dt;
      if (inGrandMarket) {
        const resolvedLocal = resolveGrandMarketObstacles(
          targetX - GRAND_MARKET_ORIGIN.x,
          targetZ - GRAND_MARKET_ORIGIN.z,
          PLAYER_RADIUS,
        );
        const worldResolvedX = GRAND_MARKET_ORIGIN.x + resolvedLocal.x;
        const worldResolvedZ = GRAND_MARKET_ORIGIN.z + resolvedLocal.z;
        movedDist = Math.hypot(worldResolvedX - this.playerX, worldResolvedZ - this.playerZ);
        this.playerX = worldResolvedX;
        this.playerZ = worldResolvedZ;

        // Check «اذهب إلى المتجر» quest arrival at Shop #1 entryPoint
        const gmWorld = ensureGrandMarketWorldState(this.tycoon);
        if (checkGrandMarketGoToShopQuestArrival(gmWorld, resolvedLocal.x, resolvedLocal.z)) {
          this.grandMarketArena?.syncModularShops(gmWorld);
          soundEngine.playGoldenRewardChime();
          this.emitParticles(this.playerX, 1.4, this.playerZ, 22, true);
          const msg =
            this.state.language === 'ar'
              ? 'وصلت إلى المتجر الأول في السوق الكبير!'
              : 'Arrived at your first Grand Market Shop!';
          this.lastEventText = msg;
          this.callbacks.onToast(msg, 'gold');
          saveGameState(this.state);
          this.emitHudSnapshot();
        }
      } else {
        const resolved = resolveCircleObstacles(
          targetX,
          targetZ,
          PLAYER_RADIUS,
          this.state.officeUnlocked,
          this.state.shopTier,
          this.hasClearanceStock(),
          this.tycoon.builtPads,
        );

        movedDist = Math.hypot(resolved.x - this.playerX, resolved.z - this.playerZ);
        this.playerX = resolved.x;
        this.playerZ = resolved.z;
        this.state.playerPos.x = Number(this.playerX.toFixed(3));
        this.state.playerPos.z = Number(this.playerZ.toFixed(3));

        // Walking across the unlocked Royal Portal Core launches the cinematic transition
        if (this.tycoon.world1Stage1Completed) {
          const prox = computeRoyalPortalProximity(this.playerX, this.playerZ);
          if (prox.crossedCore) {
            this.startRoyalPortalTransition();
          }
        }
      }

      if (Math.hypot(worldDx, worldDz) > 0.001) {
        const targetRot = Math.atan2(worldDx, worldDz);
        let diff = targetRot - this.playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerRotY += diff * expSmoothingFactor(14, dt);
      }
      if (inGrandMarket) {
        this.tycoon.stage2PlayerPos = {
          x: Number((this.playerX - GRAND_MARKET_ORIGIN.x).toFixed(3)),
          z: Number((this.playerZ - GRAND_MARKET_ORIGIN.z).toFixed(3)),
          rotY: Number(this.playerRotY.toFixed(3)),
        };
      }
      const prevStepIdx = Math.floor(this.playerWalkCycle / Math.PI);
      this.playerWalkCycle += movedDist * 3.8;
      const nextStepIdx = Math.floor(this.playerWalkCycle / Math.PI);
      if (nextStepIdx > prevStepIdx && movedDist > 0.004) {
        soundEngine.playFootstep(inGrandMarket || this.state.shopTier >= 2 || this.playerZ > 7.2);
        this.emitDustPuff(this.playerX, this.playerZ);
      }
    }

    if (!inGrandMarket) {
    // 1. Stepping onto an active Ground Build Pad fills its live progress bar & streams 3D gold coins into it
    let standingOnPad: TycoonPadId | null = null;
    for (const padId of TYCOON_PAD_ORDER) {
      if (padId === 'extra_rack_hall_1' || padId === 'extra_rack_hall_2') continue;
      if (!isPadVisibleForPurchase(this.tycoon, padId)) continue;
      const def = TYCOON_BUILD_PADS[padId];
      if (
        Math.abs(this.playerX - def.x) <= def.width * 0.56 &&
        Math.abs(this.playerZ - def.z) <= def.depth * 0.56
      ) {
        standingOnPad = padId;
        if (this.state.gold >= def.cost) {
          if (this.activePayingPadId !== padId) {
            this.activePayingPadId = padId;
            this.activePayingPadProgress = 0;
            this.padCoinSpawnTimer = 0;
          }
          this.activePayingPadProgress = Math.min(1, this.activePayingPadProgress + dt / 0.28);
          this.padCoinSpawnTimer -= dt;
          if (this.padCoinSpawnTimer <= 0) {
            this.padCoinSpawnTimer = 0.055;
            this.spawnFlyingGoldCoins(this.playerX, this.playerZ, 1, {
              x: def.x,
              y: 0.16,
              z: def.z,
            });
            soundEngine.playCoinPickupRising(Math.floor(this.activePayingPadProgress * 5));
          }
          if (this.activePayingPadProgress >= 1) {
            this.activePayingPadId = null;
            this.activePayingPadProgress = 0;
            this.padCoinSpawnTimer = 0;
            this.triggerBuildPad(padId);
          }
        } else {
          this.activePayingPadId = null;
          this.activePayingPadProgress = 0;
          this.padCoinSpawnTimer = 0;
        }
        break;
      }
    }
    if (!standingOnPad) {
      this.activePayingPadId = null;
      this.activePayingPadProgress = 0;
      this.padCoinSpawnTimer = 0;
    }

    // Decay escalating transfer combo timers when idle
    if (this.playerPickupComboReset > 0) {
      this.playerPickupComboReset -= dt;
      if (this.playerPickupComboReset <= 0) this.playerPickupComboStep = 0;
    }
    if (this.playerDepositComboReset > 0) {
      this.playerDepositComboReset -= dt;
      if (this.playerDepositComboReset <= 0) this.playerDepositComboStep = 0;
    }

    // 2. Gradual auto-pickup from ANY built Factory Collection Platform into player's mixed carry stack
    {
      const maxCarry = getPlayerCarryCapacity(this.tycoon.playerCarryLevel);
      let nearFactoryWeapon: TycoonWeaponId | null = null;
      if (this.playerCarryStack.length < maxCarry) {
        let bestDist = Infinity;
        for (const wid of TYCOON_WEAPON_ORDER) {
          const f = getWeaponFactoryInstance(this.tycoon, wid);
          if (!f.built || f.readyCount <= 0) continue;
          const colPos = this.tycoonRigs.factories[wid].collectionWorldPos;
          const dCol = Math.hypot(this.playerX - colPos.x, this.playerZ - colPos.z);
          if (dCol <= 2.08 && dCol < bestDist) {
            bestDist = dCol;
            nearFactoryWeapon = wid;
          }
        }
      }
      if (nearFactoryWeapon) {
        this.playerFactoryPickupTimer -= dt;
        if (this.playerFactoryPickupTimer <= 0) {
          this.playerFactoryPickupTimer = 0.045;
          const fInst = getWeaponFactoryInstance(this.tycoon, nearFactoryWeapon);
          const slotIdxBeforePickup = Math.max(0, fInst.readyCount - 1);
          const picked = pickupFromWeaponFactoryToStack(
            this.state,
            this.tycoon,
            nearFactoryWeapon,
            this.playerCarryStack,
            Math.min(maxCarry, this.playerCarryStack.length + 1),
          );
          if (picked > 0) {
            const slotWorld = this.getFactoryCollectionSlotWorldPosition(
              slotIdxBeforePickup,
              nearFactoryWeapon,
            );
            this.playerCarrying = this.playerCarryStack[0] ?? null;
            this.playerReachPulse = 0.24;
            this.setCarryStackMeshes(this.world.playerRig, this.playerCarryStack);
            this.spawnWeaponTransferArc(
              nearFactoryWeapon,
              slotWorld.x,
              slotWorld.y,
              slotWorld.z,
              this.playerX,
              0.82 + this.playerCarryStack.length * 0.06,
              this.playerZ,
            );
            this.triggerElasticBounce(this.tycoonRigs.factories[nearFactoryWeapon].collectionTrayGroup);
            this.factoryVfx.emitSparkleBurst(slotWorld.x, slotWorld.y + 0.14, slotWorld.z, 0xe0f2fe, 9);
            soundEngine.playItemPickup(this.playerPickupComboStep);
            this.playerPickupComboStep = Math.min(14, this.playerPickupComboStep + 1);
            this.playerPickupComboReset = 0.65;
            this.syncRackVisuals();
            saveGameState(this.state);
            this.emitHudSnapshot();
          }
        }
      } else {
        this.playerFactoryPickupTimer = 0;
      }
    }

    // 3. Smart Auto-Unload near any of the 12 Standalone Display Racks (Primary + Secondary)
    if (this.playerCarryStack.length > 0) {
      let matchedRackWeapon: TycoonWeaponId | null = null;
      let matchedRackPadId: import('./weaponCatalog').TycoonRackPadId | null = null;
      let bestDist = Infinity;
      const hall2Open = Boolean(this.tycoon.builtPads.hall_2_expansion);
      for (const wid of TYCOON_WEAPON_ORDER) {
        const cfg = WEAPON_CATALOG[wid];
        if (cfg.hall === 2 && !hall2Open) continue;
        if (!this.playerCarryStack.includes(wid)) continue;
        const rackCap = getRackCapacityForWeapon(this.tycoon, wid);
        if ((this.state.inventory[wid] ?? 0) >= rackCap) continue;

        const weaponRacks = getStandaloneRackLayoutsForWeapon(wid);
        for (const bay of weaponRacks) {
          if (!this.tycoon.builtPads[bay.padId]) continue;
          const d = Math.min(
            Math.hypot(this.playerX - bay.standSpot.x, this.playerZ - bay.standSpot.z),
            Math.hypot(this.playerX - bay.x, this.playerZ - bay.z),
            Math.hypot(this.playerX - bay.customerFrontSpot.x, this.playerZ - bay.customerFrontSpot.z),
          );
          if (d <= 2.62 && d < bestDist) {
            bestDist = d;
            matchedRackWeapon = wid;
            matchedRackPadId = bay.padId;
          }
        }
      }

      if (matchedRackWeapon) {
        this.playerRackDepositTimer -= dt;
        if (this.playerRackDepositTimer <= 0) {
          this.playerRackDepositTimer = 0.045;
          const targetSlotIdx = this.state.inventory[matchedRackWeapon] ?? 0;
          if (
            depositMatchingWeaponFromStackToRack(
              this.state,
              this.tycoon,
              matchedRackWeapon,
              this.playerCarryStack,
            )
          ) {
            const slotPos = this.getRackSlotWorldPosition(matchedRackWeapon, targetSlotIdx);
            this.playerCarrying = this.playerCarryStack[0] ?? null;
            this.playerReachPulse = 0.24;
            this.setCarryStackMeshes(this.world.playerRig, this.playerCarryStack);
            this.spawnWeaponTransferArc(
              matchedRackWeapon,
              this.playerX,
              0.85,
              this.playerZ,
              slotPos.x,
              slotPos.y,
              slotPos.z,
            );
            const cId = getUnifiedCounterForWeapon(matchedRackWeapon);
            const receivingSlot = resolveRackSlotForInventoryIndex(
              this.tycoon,
              matchedRackWeapon,
              targetSlotIdx,
            );
            const weaponBays =
              this.tycoonRigs.unifiedCounters[cId]?.getBaysForWeapon(matchedRackWeapon) ?? [];
            const bayRig =
              weaponBays.find((b) => b.rackSlot === receivingSlot) ??
              (matchedRackPadId
                ? this.tycoonRigs.unifiedCounters[cId]?.bays[matchedRackPadId]
                : weaponBays[0]);
            if (bayRig) {
              this.triggerElasticBounce(bayRig.bayGroup);
            }
            this.factoryVfx.emitSparkleBurst(slotPos.x, slotPos.y + 0.14, slotPos.z, 0xfef08a, 10);
            soundEngine.playRackPlace(this.playerDepositComboStep);
            this.playerDepositComboStep = Math.min(14, this.playerDepositComboStep + 1);
            this.playerDepositComboReset = 0.65;
            this.syncRackVisuals();
            saveGameState(this.state);
            this.emitHudSnapshot();
          }
        }
      } else {
        this.playerRackDepositTimer = 0;
      }

      // 3C. Army Drive-Thru: Military Supply Rack auto-deposit & Direct Window Delivery to waiting Army Cart
      if (this.tycoon.builtPads.army_drive_thru) {
        const nearSupplyRack =
          Math.hypot(this.playerX - ARMY_SUPPLY_RACK_STAND_SPOT.x, this.playerZ - ARMY_SUPPLY_RACK_STAND_SPOT.z) <= 1.95 ||
          Math.hypot(this.playerX - ARMY_SUPPLY_RACK_POS.x, this.playerZ - ARMY_SUPPLY_RACK_POS.z) <= 1.95;
        if (nearSupplyRack) {
          this.playerArmySupplyTimer -= dt;
          if (this.playerArmySupplyTimer <= 0) {
            this.playerArmySupplyTimer = 0.095;
            const deposited = depositOneWeaponToArmySupplyRack(
              this.tycoon,
              this.playerCarryStack,
            );
            if (deposited) {
              this.playerCarrying = this.playerCarryStack[0] ?? null;
              this.playerReachPulse = 0.24;
              this.setCarryStackMeshes(this.world.playerRig, this.playerCarryStack);
              this.spawnWeaponTransferArc(
                deposited,
                this.playerX,
                0.85,
                this.playerZ,
                ARMY_SUPPLY_RACK_POS.x,
                1.2,
                ARMY_SUPPLY_RACK_POS.z,
              );
              soundEngine.playRackPlace();
              this.armyDriveThruRig.syncFromState(
                true,
                ensureArmyDriveThruState(this.tycoon),
                this.elapsed,
              );
              saveGameState(this.state);
              this.emitHudSnapshot();
            }
          }
        } else {
          this.playerArmySupplyTimer = 0;
        }

        const nearDriveThruWindow =
          Math.hypot(this.playerX - ARMY_CASHIER_STAND_SPOT.x, this.playerZ - ARMY_CASHIER_STAND_SPOT.z) <= 1.85 ||
          Math.hypot(this.playerX - ARMY_COUNTER_POS.x, this.playerZ - ARMY_COUNTER_POS.z) <= 1.85;
        if (nearDriveThruWindow) {
          this.playerArmyDeliverTimer -= dt;
          if (this.playerArmyDeliverTimer <= 0) {
            this.playerArmyDeliverTimer = 0.14;
            const outcome = deliverOneFromStackToArmyCart(
              this.state,
              this.tycoon,
              this.playerCarryStack,
            );
            if (outcome.delivered && outcome.weaponId) {
              this.playerCarrying = this.playerCarryStack[0] ?? null;
              this.setCarryStackMeshes(this.world.playerRig, this.playerCarryStack);
              this.spawnWeaponTransferArc(
                outcome.weaponId,
                this.playerX,
                0.95,
                this.playerZ,
                ARMY_ROAD_X,
                1.35,
                ARMY_COUNTER_POS.z,
              );
              soundEngine.playRackPlace();
              if (outcome.completedOrder) {
                if (outcome.xpEarned > 0) {
                  awardTycoonXp(this.tycoon, outcome.xpEarned);
                }
                this.armyCashPileCooldown = 0.25;
                soundEngine.playGoldenRewardChime();
                if (outcome.torchIgnited) {
                  soundEngine.playHypeTorchIgnite(outcome.torchIgnited);
                }
                if (outcome.triggeredRoyalStreak || outcome.bannerLeveledUp) {
                  soundEngine.playRoyalHornFanfare();
                  this.emitParticles(ARMY_ROAD_X - 2.55, 2.2, -3.5, 26, true);
                }
                this.emitParticles(ARMY_COUNTER_POS.x, 1.4, ARMY_COUNTER_POS.z, 22, true);
                this.emitParticles(
                  ARMY_ROAD_X + 1.4,
                  1.55,
                  ARMY_COUNTER_POS.z,
                  outcome.convoyType === 'royal_chariot' ? 32 : 20,
                  true,
                );
                this.spawnFloatingProfitSprite(
                  ARMY_CASH_PILE_POS.x,
                  2.1,
                  ARMY_CASH_PILE_POS.z,
                  outcome.payoutGold,
                );
              }
              const ad = ensureArmyDriveThruState(this.tycoon);
              this.armyDriveThruRig.syncFromState(true, ad, this.elapsed);
              updateCashPileVisual(this.armyDriveThruRig.cashPile, ad.cashPileGold);
              saveGameState(this.state);
              this.emitHudSnapshot();
            }
          }
        } else {
          this.playerArmyDeliverTimer = 0;
        }
      }
    }

    // 4. Magnetic Vacuum auto-collect for Cash Pile #1, #2 & Army Drive-Thru Cash Pile #3 (forgiving +25%+ radius)
    if (this.cashPileSpawnCooldown > 0) {
      this.cashPileSpawnCooldown = Math.max(0, this.cashPileSpawnCooldown - dt);
    }
    if (this.tycoon.cashPileGold > 0 && this.cashPileSpawnCooldown <= 0) {
      const cp = this.tycoonRigs.cashPile.worldPos;
      if (Math.hypot(this.playerX - cp.x, this.playerZ - cp.z) <= 2.45) {
        this.triggerCollectCashPile(1);
      }
    }
    if (this.cashPile2SpawnCooldown > 0) {
      this.cashPile2SpawnCooldown = Math.max(0, this.cashPile2SpawnCooldown - dt);
    }
    if ((this.tycoon.cashPile2Gold ?? 0) > 0 && this.cashPile2SpawnCooldown <= 0) {
      const cp2 = this.tycoonRigs.cashPile2.worldPos;
      if (Math.hypot(this.playerX - cp2.x, this.playerZ - cp2.z) <= 2.45) {
        this.triggerCollectCashPile(2);
      }
    }
    if (this.armyCashPileCooldown > 0) {
      this.armyCashPileCooldown = Math.max(0, this.armyCashPileCooldown - dt);
    }
    if (this.tycoon.builtPads.army_drive_thru && this.armyCashPileCooldown <= 0) {
      const ad = ensureArmyDriveThruState(this.tycoon);
      if (ad.cashPileGold > 0) {
        const cp3 = this.armyDriveThruRig.cashPile.worldPos;
        if (Math.hypot(this.playerX - cp3.x, this.playerZ - cp3.z) <= 2.45) {
          this.triggerCollectCashPile(3);
        }
      }
    }
    } // end if (!inGrandMarket)

    const rig = this.world.playerRig;
    rig.group.position.set(this.playerX, 0, this.playerZ);
    rig.group.rotation.y = this.playerRotY;

    if (this.playerWorkSwing > 0) {
      this.playerWorkSwing = Math.max(0, this.playerWorkSwing - dt);
    }
    if (this.playerReachPulse > 0) {
      this.playerReachPulse = Math.max(0, this.playerReachPulse - dt);
    }

    let playerYawDelta = this.playerRotY - this.playerPrevRotY;
    while (playerYawDelta > Math.PI) playerYawDelta -= Math.PI * 2;
    while (playerYawDelta < -Math.PI) playerYawDelta += Math.PI * 2;
    this.playerPrevRotY = this.playerRotY;
    const playerTurnBank = Math.max(-0.14, Math.min(0.14, (playerYawDelta / Math.max(0.016, dt)) * 0.025));

    const playerMoving = movedDist > 0.002;
    const playerFastRun = playerMoving && this.playerLastSpeed >= 4.05;
    const playerGlbClip =
      this.playerWorkSwing > 0
        ? 'attack'
        : playerFastRun
          ? 'run'
          : playerMoving
            ? 'walk'
            : 'idle';
    const playerAnimSpeedMult = playerMoving
      ? Math.max(0.82, Math.min(1.5, this.playerLastSpeed / 3.45))
      : 1;
    const playerHandledByGlb = updateCharacterGlbAnimation(
      rig,
      dt,
      playerMoving,
      playerAnimSpeedMult,
      playerGlbClip,
    );

    const playerReachWeight =
      this.playerReachPulse > 0 ? Math.sin((this.playerReachPulse / 0.24) * Math.PI) * 0.72 : 0;
    applyUpperBodyPoseLayer(rig, dt, {
      reachWeight: playerReachWeight,
      torsoPitch: playerMoving ? (playerFastRun ? 0.1 : 0.055) : 0,
      torsoRoll: playerMoving ? -playerTurnBank : 0,
      walkCycle: this.playerWalkCycle,
      elapsed: this.elapsed,
      isMoving: playerMoving,
    });

    const leanAlpha = expSmoothingFactor(14, dt);
    if (playerMoving) {
      const swing = Math.sin(this.playerWalkCycle) * 0.48;
      if (!playerHandledByGlb) {
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = this.playerCarrying ? -0.6 : -swing * 0.55;
      }
      rig.rightArm.rotation.x = this.playerCarrying
        ? -0.6
        : playerHandledByGlb
          ? 0
          : swing * 0.55;
      rig.body.position.y = playerHandledByGlb
        ? 0.36
        : 0.36 + Math.abs(Math.cos(this.playerWalkCycle)) * 0.05;
      rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0.09, leanAlpha);
      rig.carryMount.rotation.z =
        Math.sin(this.playerWalkCycle) * (this.playerCarrying ? 0.055 : 0) - playerTurnBank * 0.45;
      rig.carryMount.rotation.x =
        -rig.body.rotation.x * 0.45 +
        Math.cos(this.playerWalkCycle * 2) * (this.playerCarrying ? 0.028 : 0);
    } else {
      if (!playerHandledByGlb) {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = this.playerCarrying ? -0.6 : 0;
      }
      rig.rightArm.rotation.x =
        this.playerWorkSwing > 0
          ? -0.9 * Math.sin((this.playerWorkSwing / 0.25) * Math.PI)
          : this.playerCarrying
            ? -0.6
            : 0;
      rig.body.position.y = 0.36;
      rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0, leanAlpha);
      rig.carryMount.rotation.z = THREE.MathUtils.lerp(rig.carryMount.rotation.z, 0, leanAlpha);
      rig.carryMount.rotation.x = THREE.MathUtils.lerp(rig.carryMount.rotation.x, 0, leanAlpha);
    }

    // Subtle golden pulse glow ONLY when the player's carried weapon stack is at Full Capacity
    if (rig.fullCapacityGlow) {
      const maxCarryCap = getPlayerCarryCapacity(this.tycoon.playerCarryLevel);
      const isFullCarry = maxCarryCap > 0 && this.playerCarryStack.length >= maxCarryCap;
      rig.fullCapacityGlow.visible = isFullCarry;
      if (isFullCarry) {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 4.4);
        const floorRing = rig.fullCapacityGlow.children[0] as THREE.Mesh | undefined;
        if (floorRing) {
          const s = 0.96 + pulse * 0.12;
          floorRing.scale.set(s, s, 1);
          const ringMat = floorRing.material as THREE.MeshBasicMaterial;
          ringMat.opacity = 0.24 + pulse * 0.26;
        }
        const backSprite = rig.fullCapacityGlow.children[1] as THREE.Sprite | undefined;
        if (backSprite) {
          const stackHeight = Math.min(1.4, this.playerCarryStack.length * 0.105);
          backSprite.position.set(0, 0.55 + stackHeight * 0.52, -0.38);
          backSprite.scale.set(1.25 + pulse * 0.22, 1.05 + stackHeight * 0.82 + pulse * 0.2, 1);
          const spMat = backSprite.material as THREE.SpriteMaterial;
          spMat.opacity = 0.44 + pulse * 0.3;
        }
      }
    }

    this.updateWeaponTransferArcs(dt);
    this.refreshNearbyZone();
  }

  private refreshNearbyZone() {
    if (this.isInGrandMarket()) {
      if (this.grandMarketCinematic.isActive()) {
        this.nearbyZone = null;
        this.world.interactionRing.visible = false;
        return;
      }
      const localX = this.playerX - GRAND_MARKET_ORIGIN.x;
      const localZ = this.playerZ - GRAND_MARKET_ORIGIN.z;
      const distToReturn = Math.hypot(
        localX - GRAND_MARKET_RETURN_STAND_LOCAL.x,
        localZ - GRAND_MARKET_RETURN_STAND_LOCAL.z,
      );
      if (distToReturn <= 2.35) {
        this.nearbyZone = { zone: 'return_stage1_gate', enabled: true };
        this.world.interactionRing.visible = false;
        return;
      }

      const gmWorld = ensureGrandMarketWorldState(this.tycoon);
      let nearestShop: { id: string; dist: number; unlocked: boolean } | null = null;
      for (const bp of GRAND_MARKET_SHOP_BLUEPRINTS) {
        const shopState = gmWorld.shops[bp.id];
        if (!shopState) continue;
        const d = Math.hypot(localX - shopState.entryPoint.x, localZ - shopState.entryPoint.z);
        if (d <= 2.65 && (!nearestShop || d < nearestShop.dist)) {
          nearestShop = { id: bp.id, dist: d, unlocked: shopState.unlocked };
        }
      }
      this.nearbyZone = nearestShop
        ? {
            zone: 'grand_market_shop_entry',
            enabled: nearestShop.unlocked,
            marketShopId: nearestShop.id,
          }
        : null;
      this.world.interactionRing.visible = false;
      return;
    }

    const front1 = this.getFrontCheckoutCustomer(1);
    const front2 = this.getFrontCheckoutCustomer(2);
    const totalFactoryReady = TYCOON_WEAPON_ORDER.reduce((sum, wid) => {
      const f = getWeaponFactoryInstance(this.tycoon, wid);
      return sum + (f.built ? f.readyCount : 0);
    }, 0);
    const next = detectNearbyZone({
      playerX: this.playerX,
      playerZ: this.playerZ,
      shopTier: this.state.shopTier,
      officeUnlocked: this.state.officeUnlocked,
      officeUnlockCost: OFFICE_UNLOCK_COST,
      playerCarrying: this.playerCarrying,
      playerCarryingOrderId: this.playerCarryingOrderId,
      hasWaitingCustomer: Boolean(front1 || front2),
      totalReadyCount: totalFactoryReady,
      canAffordOffice: this.state.gold >= OFFICE_UNLOCK_COST,
      blacksmithsUnlocked: [
        this.state.blacksmiths[0].unlocked,
        this.state.blacksmiths[1].unlocked,
        this.state.blacksmiths[2].unlocked,
      ],
      blacksmithUnlockCosts: BLACKSMITH_UNLOCK_COSTS,
      gold: this.state.gold,
      tycoonMode: true,
      factoryBuilt: TYCOON_WEAPON_ORDER.some((w) => getWeaponFactoryInstance(this.tycoon, w).built),
      factoryCollectionSpot: this.tycoonRigs.woodenSwordFactory.collectionWorldPos,
      builtPads: this.tycoon.builtPads,
      stage1Completed: Boolean(this.tycoon.world1Stage1Completed),
      activeWorldStage: this.tycoon.activeWorldStage ?? 'stage1',
      specialCustomerWaiting: this.incomingSpecialOffer
        ? {
            x: WAYPOINTS.specialCustomerWaitSpot.x,
            z: WAYPOINTS.specialCustomerWaitSpot.z,
            orderId: this.incomingSpecialOffer.id,
          }
        : null,
    });
    this.nearbyZone = next;

    // Section 9: Do not draw any circular ring on the ground
    this.world.interactionRing.visible = false;
  }

  private getFreeQueueSlot(checkoutId: 1 | 2 = 1): number {
    const list = this.customers
      .filter((c) => (c.agent.assignedCheckout ?? 1) === checkoutId)
      .map((c) => c.agent);
    if (checkoutId === 2) {
      const taken = new Set(
        list
          .filter(
            (a) =>
              a.phase === 'walking_to_checkout' ||
              a.phase === 'waiting_checkout' ||
              a.phase === 'paying' ||
              a.phase === 'waiting_golden_decision',
          )
          .map((a) => a.queueSlot),
      );
      for (let i = 0; i < CASHIER_2_QUEUE_SLOTS.length; i++) {
        if (!taken.has(i)) return i;
      }
      return CASHIER_2_QUEUE_SLOTS.length - 1;
    }
    return selectFreeQueueSlot(list);
  }

  private packCustomerQueue(checkoutId: 1 | 2 = 1) {
    const list = this.customers
      .filter((c) => (c.agent.assignedCheckout ?? 1) === checkoutId)
      .map((c) => c.agent);
    const maxSlots =
      checkoutId === 2 ? CASHIER_2_QUEUE_SLOTS.length : CHECKOUT_QUEUE_SLOTS.length;
    const queued = list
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
      const desiredSlot = Math.min(idx, maxSlots - 1);
      if (agent.queueSlot !== desiredSlot) {
        agent.queueSlot = desiredSlot;
        if (agent.phase === 'waiting_checkout') {
          const targetSlot = getCheckoutQueueSlot(checkoutId, desiredSlot);
          agent.waypoints = this.buildInteriorAvoidancePath(
            { x: agent.x, z: agent.z },
            targetSlot,
            0.4,
          );
        }
      }
    }
  }

  private spawnCustomer(forceGolden = false): boolean {
    const builtLines = getBuiltWeaponLines(this.tycoon);
    if (builtLines.length === 0 || !this.tycoon.builtPads.checkout_counter) {
      return false;
    }
    const stockedLines = builtLines.filter((w) => (this.state.inventory[w] ?? 0) > 0);
    const totalStock = stockedLines.reduce((sum, w) => sum + (this.state.inventory[w] ?? 0), 0);
    if (totalStock <= 0) return false;

    const hasActiveGolden = this.customers.some(
      (c) => c.agent.kind === 'golden' && !c.agent.despawned && c.agent.phase !== 'leaving',
    );
    const isGolden =
      forceGolden ? !hasActiveGolden : shouldSpawnGoldenCustomer(this.state, hasActiveGolden);
    const kind: CustomerKind = isGolden ? 'golden' : 'regular';

    const profileRoll = rollCustomerBuyerProfile(kind, totalStock);
    let targetWeapon: TycoonWeaponId = stockedLines[0];
    if (isGolden) {
      const highestBuilt = getHighestTierBuiltWeapon(this.tycoon);
      targetWeapon =
        (this.state.inventory[highestBuilt] ?? 0) > 0
          ? highestBuilt
          : stockedLines[stockedLines.length - 1];
    } else {
      // Weight slightly toward newer higher-tier stocked weapons so unlocked lines shine
      const weights = stockedLines.map((w) => 1 + WEAPON_CATALOG[w].index * 0.45);
      const totalW = weights.reduce((a, b) => a + b, 0);
      let pick = Math.random() * totalW;
      for (let idx = 0; idx < stockedLines.length; idx++) {
        pick -= weights[idx];
        if (pick <= 0) {
          targetWeapon = stockedLines[idx];
          break;
        }
      }
    }

    const targetExtraShelfHall: 1 | 2 | undefined = undefined;

    recordCustomerKindSpawned(this.state, kind);

    const r = Math.random();
    const side: 'left' | 'right' | 'south' = isGolden
      ? 'south'
      : r < 0.36
        ? 'left'
        : r < 0.72
          ? 'right'
          : 'south';
    const rackSlotIndex = selectFreeRackBrowseSlot(
      targetWeapon,
      this.state.shopTier,
      this.customers.map((c) => c.agent),
    );
    const chosenRackSlot: 1 | 2 = resolveTargetRackSlotForCustomer(
      this.tycoon,
      targetWeapon,
      this.state.inventory[targetWeapon] ?? 0,
      Math.random(),
    );
    const basePath = buildTycoonEnterAndBrowsePath(
      side,
      targetWeapon,
      rackSlotIndex,
      chosenRackSlot,
    );
    let finalBrowseTarget = basePath[basePath.length - 1];
    if (targetExtraShelfHall) {
      const extraStand =
        targetExtraShelfHall === 1 ? EXTRA_RACK_HALL1_STAND_SPOT : EXTRA_RACK_HALL2_STAND_SPOT;
      const offsetX = (Math.random() - 0.5) * 0.9;
      finalBrowseTarget = { x: extraStand.x + offsetX, z: extraStand.z };
    }
    // Keep exterior approach -> foyer intact, then route interior leg around all racks/counters via A*
    const foyerIdx = basePath.findIndex(
      (p) => Math.abs(p.x - WAYPOINTS.foyer.x) < 0.05 && Math.abs(p.z - WAYPOINTS.foyer.z) < 0.05,
    );
    const exteriorPrefix = foyerIdx >= 0 ? basePath.slice(0, foyerIdx + 1) : basePath.slice(0, -1);
    const interiorStart = exteriorPrefix[exteriorPrefix.length - 1] ?? { ...WAYPOINTS.foyer };
    const interiorLeg = this.buildInteriorAvoidancePath(interiorStart, finalBrowseTarget, 0.4);
    const path = [...exteriorPrefix, ...interiorLeg];
    const variant = isGolden
      ? 0
      : (this.regularSpawnCounter++ + Math.floor(Math.random() * 2)) %
        REGULAR_CUSTOMER_GLB_POOL.length;
    const rig = isGolden
      ? createGoldenCustomerCharacter(this.materials)
      : createCustomerCharacter(variant, this.materials);

    const start = path[0];
    rig.group.position.set(start.x, 0, start.z);
    // Display smaller white thought-cloud with ONLY the real 3D snapshot of the requested weapon (zero text/numbers)
    const badgeMat = rig.badgePlane.material as THREE.MeshBasicMaterial;
    badgeMat.map = getSharedWeaponCloudTexture(targetWeapon, isGolden);
    badgeMat.needsUpdate = true;
    rig.badgePlane.visible = true;
    this.scene.add(rig.group);

    const agent: CustomerAgent = {
      id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      variant,
      phase: 'entering',
      targetWeapon,
      carryingWeapon: null,
      carryingWeapons: [],
      buyerProfile: profileRoll.buyerProfile,
      walkSpeedMultiplier: profileRoll.walkSpeedMultiplier,
      desiredQuantity: profileRoll.desiredQuantity,
      browsedRacksCount: 0,
      maxBrowseRacks: 1,
      rackSlotIndex,
      targetRackSlot: chosenRackSlot,
      targetExtraShelfHall,
      assignedCheckout: 1,
      paymentCompleted: false,
      leftEmptyHanded: false,
      queueWaitTimer: 0,
      x: start.x,
      z: start.z,
      rotY: 0,
      walkCycle: 0,
      waypoints: path.slice(1),
      queueSlot: 0,
      phaseTimer: 0,
      phaseDuration: profileRoll.browseDurationSeconds,
      hasReservedCheckout: false,
      despawned: false,
    };

    this.customers.push({ agent, rig });
    soundEngine.playDoorBell();
    return true;
  }

  private spawnSpecialCustomer(forcedArchetype?: SpecialCustomerArchetype): boolean {
    const alreadyPresent = this.customers.some(
      (c) => c.agent.kind === 'special' && !c.agent.despawned,
    );
    if (alreadyPresent) return false;

    const order = generateRandomSpecialOrder(this.state.shopTier, {
      archetype: forcedArchetype,
    });
    const rawSpecialPath = buildSpecialCustomerEnterPath('south');
    const specialFoyerIdx = rawSpecialPath.findIndex(
      (p) => Math.abs(p.x - WAYPOINTS.foyer.x) < 0.05 && Math.abs(p.z - WAYPOINTS.foyer.z) < 0.05,
    );
    const specialPrefix =
      specialFoyerIdx >= 0 ? rawSpecialPath.slice(0, specialFoyerIdx + 1) : rawSpecialPath.slice(0, -1);
    const specialInteriorStart = specialPrefix[specialPrefix.length - 1] ?? { ...WAYPOINTS.foyer };
    const specialTarget = rawSpecialPath[rawSpecialPath.length - 1] ?? { ...WAYPOINTS.specialCustomerWaitSpot };
    const path = [
      ...specialPrefix,
      ...this.buildInteriorAvoidancePath(specialInteriorStart, specialTarget, 0.4),
    ];
    const rig = createSpecialCustomerCharacter(order.archetype, this.materials);

    const start = path[0];
    rig.group.position.set(start.x, 0, start.z);
    drawCustomerBadge(rig.badgeCanvas, rig.badgeTexture, 'order_offer', null);
    rig.badgePlane.visible = true;

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.8, 0.95),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.position.set(0, 0.9, 0);
    hitbox.userData = { interactType: 'special_customer', orderId: order.id };
    rig.group.add(hitbox);
    this.world.interactables.push(hitbox);

    this.scene.add(rig.group);

    const agent: CustomerAgent = {
      id: `spec_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'special',
      specialArchetype: order.archetype,
      specialOrderId: order.id,
      variant: 0,
      phase: 'walking_to_order_spot',
      targetWeapon: null,
      carryingWeapon: null,
      carryingWeapons: [],
      x: start.x,
      z: start.z,
      rotY: 0,
      walkCycle: 0,
      waypoints: path.slice(1),
      queueSlot: 99,
      phaseTimer: 0,
      phaseDuration: 38,
      hasReservedCheckout: false,
      despawned: false,
    };

    this.customers.push({ agent, rig, hitbox });
    this.incomingSpecialOffer = order;
    soundEngine.playDoorBell();
    return true;
  }

  private attachCustomerCarriedWeapons(rig: CharacterRig, weapons: WeaponId[]) {
    this.clearCarryMesh(rig);
    const rightHandAnchor = rig.group.userData?.rightHandAnchor as THREE.Group | undefined;

    for (let idx = 0; idx < weapons.length; idx++) {
      const wId = weapons[idx];
      const tier = getWeaponVisualTier(this.state.productLevels[wId] ?? 1);
      const rawMesh = createWeaponMeshById(wId, this.materials, tier);
      const holder = new THREE.Group();
      holder.add(rawMesh);

      if (idx === 0) {
        configureCustomerHandWeaponPose(wId, holder);
        holder.userData.customerPrimaryWeapon = true;
        if (rightHandAnchor) {
          rightHandAnchor.add(holder);
        } else {
          rig.carryMount.add(holder);
        }
      } else {
        // Additional purchased item tucked neatly alongside the right side without body clipping
        holder.scale.setScalar(0.62);
        holder.position.set(-0.08, idx * 0.09, 0.08);
        holder.rotation.set(0.42, 0.1, -0.15);
        rig.carryMount.add(holder);
      }
    }
  }

  private transitionCustomerToCheckoutOrWait(agent: CustomerAgent, rig: CharacterRig) {
    const pickedList =
      agent.carryingWeapons && agent.carryingWeapons.length > 0
        ? agent.carryingWeapons
        : agent.carryingWeapon
          ? [agent.carryingWeapon]
          : [];
    const primaryWeapon = pickedList[0] ?? agent.targetWeapon;
    if (!primaryWeapon) return;

    // Immediately hide the request thought-cloud once the customer picks up/buys their weapon
    rig.badgePlane.visible = false;

    const cashier2Built = Boolean(this.tycoon.builtPads.checkout_counter_2);
    const activeQ1 = this.customers.filter(
      (c) =>
        !c.agent.despawned &&
        (c.agent.assignedCheckout ?? 1) === 1 &&
        (c.agent.phase === 'walking_to_checkout' ||
          c.agent.phase === 'waiting_checkout' ||
          c.agent.phase === 'paying' ||
          c.agent.phase === 'waiting_golden_decision'),
    );
    const activeQ2 = this.customers.filter(
      (c) =>
        !c.agent.despawned &&
        c.agent.assignedCheckout === 2 &&
        (c.agent.phase === 'walking_to_checkout' ||
          c.agent.phase === 'waiting_checkout' ||
          c.agent.phase === 'paying' ||
          c.agent.phase === 'waiting_golden_decision'),
    );

    const chosenCheckout = selectBestCheckoutCounter(
      agent.x,
      agent.z,
      cashier2Built,
      activeQ1.length,
      activeQ2.length,
    );
    const chosenFull =
      chosenCheckout === 2
        ? activeQ2.length >= CASHIER_2_QUEUE_SLOTS.length
        : activeQ1.length >= CHECKOUT_QUEUE_SLOTS.length;

    if (chosenFull && (agent.queueWaitTimer ?? 0) < 2.2) {
      agent.queueWaitTimer = (agent.queueWaitTimer ?? 0) + 0.45;
      agent.phaseTimer = Math.max(0, agent.phaseDuration - 0.35);
      return;
    }

    agent.assignedCheckout = chosenCheckout;
    const slotIdx = this.getFreeQueueSlot(chosenCheckout);
    agent.queueSlot = slotIdx;
    agent.phase = 'walking_to_checkout';
    const queueSlotPos = getCheckoutQueueSlot(chosenCheckout, slotIdx);
    agent.waypoints = this.buildInteriorAvoidancePath(
      { x: agent.x, z: agent.z },
      queueSlotPos,
      0.4,
    );
  }

  private updateCustomers(dt: number) {
    const t = STRINGS[this.state.language];
    const builtLines = getBuiltWeaponLines(this.tycoon);
    const maxCust = getMaxConcurrentCustomers(this.state) + (this.tycoon.builtPads.hall_2_expansion ? 4 : 0);
    const spawnInterval = getCustomerSpawnInterval(this.state);

    const canReceiveCustomers =
      builtLines.length > 0 && Boolean(this.tycoon?.builtPads.checkout_counter);

    if (this.state.shopOpen && this.doorOpenAmount >= 0.99 && canReceiveCustomers) {
      this.spawnTimer += dt;
      const regularCount = this.customers.filter((c) => c.agent.kind !== 'special').length;
      if (this.spawnTimer >= spawnInterval && regularCount < maxCust) {
        const shelves = ensureExtraDisplayShelvesState(this.tycoon);
        const hasExtraStock =
          (Boolean(this.tycoon.builtPads.extra_rack_hall_1) && shelves.hall1.stock.length > 0) ||
          (Boolean(this.tycoon.builtPads.extra_rack_hall_2) && shelves.hall2.stock.length > 0);
        const hasStock =
          hasExtraStock || builtLines.some((w) => (this.state.inventory[w] ?? 0) > 0);
        if (hasStock) {
          this.spawnTimer = 0;
          this.spawnCustomer();
        } else {
          this.spawnTimer = spawnInterval * 0.7;
        }
      }
    } else {
      this.spawnTimer = 0;
    }

    // Unified calm walking speed for ALL customers matching base delivery staff speed (2.45)
    const customerWalkSpeed = CUSTOMER_WALK_SPEED;
    const cashier1Hired = Boolean(this.tycoon.employees[1]?.hired);
    const cashier2Hired = Boolean(this.tycoon.employees[8]?.hired);
    const playerNearCheckout1 = isPointNearCheckoutCounter(this.playerX, this.playerZ);
    const playerNearCheckout1Hysteresis = isPointNearCheckoutCounter(
      this.playerX,
      this.playerZ,
      CHECKOUT_PAYING_HYSTERESIS_RADIUS,
    );
    const playerNearCheckout2 =
      Boolean(this.tycoon.builtPads.checkout_counter_2) &&
      isPointNearCheckout2Counter(this.playerX, this.playerZ);

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const entity = this.customers[i];
      const { agent, rig } = entity;
      const agentWalkSpeed = customerWalkSpeed;
      let isMoving = false;

      if (agent.phase === 'walking_to_order_spot') {
        if ((!this.state.shopOpen || this.doorOpenAmount < 0.95) && agent.z > 7.1) {
          if (this.incomingSpecialOffer?.id === agent.specialOrderId) {
            this.incomingSpecialOffer = null;
          }
          rig.badgePlane.visible = false;
          agent.phase = 'leaving';
          agent.waypoints = this.buildCustomerLeaveWithAvoidance(agent.x, agent.z, 'south');
        } else {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.phase = 'waiting_order_decision';
            agent.phaseTimer = 0;
            agent.rotY = Math.PI;
            if (
              this.incomingSpecialOffer &&
              this.incomingSpecialOffer.id === agent.specialOrderId &&
              !this.specialVisitorAutoOpenedIds.has(agent.specialOrderId)
            ) {
              this.specialVisitorAutoOpenedIds.add(agent.specialOrderId);
              this.callbacks.onSpecialCustomerOffer?.({
                ...this.incomingSpecialOffer,
                items: this.incomingSpecialOffer.items.map((it) => ({ ...it })),
              });
              this.emitHudSnapshot();
            }
          }
        }
      } else if (agent.phase === 'waiting_order_decision') {
        agent.phaseTimer += dt;
        agent.rotY = Math.atan2(this.playerX - agent.x, this.playerZ - agent.z);
        if (agent.phaseTimer >= agent.phaseDuration) {
          if (this.incomingSpecialOffer?.id === agent.specialOrderId) {
            this.incomingSpecialOffer = null;
          }
          rig.badgePlane.visible = false;
          agent.phase = 'leaving';
          agent.waypoints = this.buildCustomerLeaveWithAvoidance(agent.x, agent.z, 'south');
          this.emitHudSnapshot();
        }
      } else if (agent.phase === 'entering' || agent.phase === 'walking_to_rack') {
        if ((!this.state.shopOpen || this.doorOpenAmount < 0.95) && agent.z > 7.1) {
          rig.badgePlane.visible = false;
          agent.phase = 'leaving';
          agent.waypoints = this.buildCustomerLeaveWithAvoidance(agent.x, agent.z, 'south');
        } else {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.phase = 'browsing';
            agent.phaseTimer = 0;
            agent.browsedRacksCount = (agent.browsedRacksCount ?? 0) + 1;
            const desired = agent.targetWeapon;
            if (agent.targetExtraShelfHall) {
              const look =
                agent.targetExtraShelfHall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS;
              agent.rotY = Math.atan2(look.x - agent.x, look.z - agent.z);
            } else if (desired) {
              const p1 = getTycoonRackLookTarget(desired, 1);
              const p2 = getTycoonRackLookTarget(desired, 2);
              const use2 =
                agent.targetRackSlot === 2 ||
                (isTycoonWeaponId(desired) &&
                  Boolean(this.tycoon.builtPads[WEAPON_CATALOG[desired].secondaryRackPadId]) &&
                  Math.hypot(agent.x - p2.x, agent.z - p2.z) <
                    Math.hypot(agent.x - p1.x, agent.z - p1.z));
              const look = use2 ? p2 : p1;
              agent.rotY = Math.atan2(look.x - agent.x, look.z - agent.z);
            }
          }
        }
      } else if (agent.phase === 'browsing') {
        agent.phaseTimer += dt;

        if (agent.carryingWeapon) {
          if (agent.phaseTimer >= agent.phaseDuration) {
            this.transitionCustomerToCheckoutOrWait(agent, rig);
          }
        } else {
          const desired = agent.targetWeapon;
          if (agent.targetExtraShelfHall) {
            const look =
              agent.targetExtraShelfHall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS;
            const baseYaw = Math.atan2(look.x - agent.x, look.z - agent.z);
            agent.rotY = baseYaw + Math.sin(agent.phaseTimer * 3.6) * 0.16;
          } else if (desired) {
            const p1 = getTycoonRackLookTarget(desired, 1);
            const p2 = getTycoonRackLookTarget(desired, 2);
            const use2 =
              agent.targetRackSlot === 2 ||
              (isTycoonWeaponId(desired) &&
                Boolean(this.tycoon.builtPads[WEAPON_CATALOG[desired].secondaryRackPadId]) &&
                Math.hypot(agent.x - p2.x, agent.z - p2.z) <
                  Math.hypot(agent.x - p1.x, agent.z - p1.z));
            const look = use2 ? p2 : p1;
            const baseYaw = Math.atan2(look.x - agent.x, look.z - agent.z);
            agent.rotY = baseYaw + Math.sin(agent.phaseTimer * 3.6) * 0.16;
          }

          if (agent.phaseTimer >= agent.phaseDuration) {
            // Attempt to reserve 1 or 2 weapons from the target Extra Shelf or regular display rack
            const pickedWeapons: WeaponId[] = [];
            let pickedFromExtraHall: 1 | 2 | null = null;
            const wantQty = agent.kind === 'golden' ? 1 : (agent.desiredQuantity ?? 1);

            if (agent.targetExtraShelfHall) {
              const pref =
                agent.targetWeapon && isTycoonWeaponId(agent.targetWeapon)
                  ? agent.targetWeapon
                  : undefined;
              const firstExtra = takeWeaponFromExtraShelf(
                this.tycoon,
                agent.targetExtraShelfHall,
                pref,
              );
              if (firstExtra) {
                pickedFromExtraHall = agent.targetExtraShelfHall;
                pickedWeapons.push(firstExtra);
                if (wantQty > 1) {
                  const secondExtra = takeWeaponFromExtraShelf(
                    this.tycoon,
                    agent.targetExtraShelfHall,
                    firstExtra,
                  );
                  if (secondExtra) pickedWeapons.push(secondExtra);
                }
              }
            }

            if (pickedWeapons.length === 0) {
              let firstPick: WeaponId | null = agent.targetWeapon;
              if (!firstPick || !reserveWeaponFromRack(this.state, firstPick)) {
                const fallback = builtLines.find((w) => (this.state.inventory[w] ?? 0) > 0) ?? null;
                firstPick =
                  fallback && reserveWeaponFromRack(this.state, fallback) ? fallback : null;
              }
              if (firstPick) {
                pickedWeapons.push(firstPick);
                if (wantQty > 1 && reserveWeaponFromRack(this.state, firstPick)) {
                  pickedWeapons.push(firstPick);
                }
              }
            }

            if (pickedWeapons.length > 0) {
              const mainW = pickedWeapons[0];
              const pickupSlotIdx = (() => {
                const remInv = Math.max(0, this.state.inventory[mainW] ?? 0);
                if (isTycoonWeaponId(mainW)) {
                  const perCap = getPerRackCapacityForWeapon(this.tycoon, mainW);
                  if (agent.targetRackSlot === 2 && this.tycoon.builtPads[WEAPON_CATALOG[mainW].secondaryRackPadId]) {
                    return Math.max(perCap, remInv);
                  }
                }
                return remInv;
              })();
              const originPos = pickedFromExtraHall
                ? {
                    x: (pickedFromExtraHall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS).x,
                    y: 1.25,
                    z: (pickedFromExtraHall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS).z,
                  }
                : this.getRackSlotWorldPosition(mainW, pickupSlotIdx);
              this.spawnWeaponTransferArc(
                mainW,
                originPos.x,
                originPos.y,
                originPos.z,
                agent.x,
                0.85,
                agent.z,
              );
              if (pickedFromExtraHall) {
                this.extraShelfRigs[pickedFromExtraHall].syncFromSlot(
                  true,
                  getExtraShelfSlot(this.tycoon, pickedFromExtraHall),
                  this.elapsed,
                );
              }
              agent.carryingWeapon = mainW;
              agent.carryingWeapons = pickedWeapons;
              entity.pickupPulse = 0.42;
              this.attachCustomerCarriedWeapons(rig, pickedWeapons);
              soundEngine.playItemPickup();
              this.syncRackVisuals();
              this.transitionCustomerToCheckoutOrWait(agent, rig);
              saveGameState(this.state);
              this.emitHudSnapshot();
            } else {
              agent.leftEmptyHanded = true;
              recordCustomerLeftWithoutBuying(this.state);
              rig.badgePlane.visible = false;
              soundEngine.playCustomerLeaveEmpty();
              agent.phase = 'leaving';
              agent.waypoints = this.buildCustomerLeaveWithAvoidance(
                agent.x,
                agent.z,
                Math.random() > 0.5 ? 'left' : 'right',
              );
              saveGameState(this.state);
              this.emitHudSnapshot();
            }
          }
        }
      } else if (agent.phase === 'walking_to_checkout') {
        isMoving = true;
        const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
        if (arrived) {
          agent.phase = 'waiting_checkout';
          agent.rotY = Math.PI;
          this.packCustomerQueue(agent.assignedCheckout ?? 1);
          this.emitHudSnapshot();
        }
      } else if (agent.phase === 'waiting_checkout') {
        const cid: 1 | 2 = agent.assignedCheckout ?? 1;
        if (agent.waypoints.length > 0) {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.rotY = Math.PI;
          }
        }
        const frontEntity = this.getFrontCheckoutCustomer(cid);
        const frontSlot = getCheckoutQueueSlot(cid, 0);
        const readyAtFront =
          frontEntity?.agent.id === agent.id &&
          (agent.waypoints.length === 0 ||
            Math.hypot(agent.x - frontSlot.x, agent.z - frontSlot.z) <= 1.65);

        const playerNearThis = cid === 2 ? playerNearCheckout2 : playerNearCheckout1;
        const thisCashierHired = cid === 2 ? cashier2Hired : cashier1Hired;
        const thisCashierEmpId: EmployeeId = cid === 2 ? 8 : 1;
        if (readyAtFront) {
          const cashierCheckoutSec = thisCashierHired
            ? getEmployeeDualStats(thisCashierEmpId, this.tycoon.employees[thisCashierEmpId])
                .checkoutSeconds
            : getEffectiveCheckoutDuration(this.state, false);
          if (agent.kind === 'golden' && (thisCashierHired || playerNearThis)) {
            this.activateGoldenOfferForCustomer(entity);
            if (thisCashierHired) {
              agent.phaseTimer = 0;
              agent.phaseDuration = Math.max(0.35, cashierCheckoutSec);
            }
          } else if (agent.kind !== 'golden' && (thisCashierHired || playerNearThis)) {
            agent.phase = 'paying';
            agent.phaseTimer = 0;
            agent.phaseDuration = Math.max(0.35, cashierCheckoutSec);
            agent.rotY = Math.PI;
          }
        }
      } else if (agent.phase === 'waiting_golden_decision') {
        const cid: 1 | 2 = agent.assignedCheckout ?? 1;
        const thisCashierHired = cid === 2 ? cashier2Hired : cashier1Hired;
        agent.rotY = Math.PI;
        if (thisCashierHired && agent.goldenTxId) {
          agent.phaseTimer += dt;
          if (agent.phaseTimer >= Math.max(0.85, agent.phaseDuration)) {
            this.resolveGoldenCheckout(agent.goldenTxId, 'golden_10x');
          }
        }
      } else if (agent.phase === 'paying') {
        const cid: 1 | 2 = agent.assignedCheckout ?? 1;
        if (agent.waypoints.length > 0) {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.rotY = Math.PI;
          }
        }
        const playerNearThisHyst = cid === 2 ? playerNearCheckout2 : playerNearCheckout1Hysteresis;
        const thisCashierHired = cid === 2 ? cashier2Hired : cashier1Hired;
        if (!thisCashierHired && !playerNearThisHyst) {
          agent.phase = 'waiting_checkout';
          agent.phaseTimer = 0;
        } else {
          agent.phaseTimer += dt;
          if (agent.phaseTimer >= agent.phaseDuration) {
            const sale = completeCheckoutSaleForAgent(this.state, agent);
            if (sale) {
              // Compute true Tycoon 6-weapon sell revenue & XP
              const tycoonEarned = sale.soldWeapons.reduce(
                (sum, w) => sum + getTycoonWeaponSellPrice(w, this.state),
                0,
              );
              const revenueDelta = tycoonEarned - sale.earned;
              if (revenueDelta !== 0) {
                this.state.totalRevenue = Math.max(0, this.state.totalRevenue + revenueDelta);
                this.state.totalProfit = Math.max(0, this.state.totalProfit + revenueDelta);
                this.state.regularSalesRevenue = Math.max(
                  0,
                  (this.state.regularSalesRevenue ?? 0) + revenueDelta,
                );
              }
              awardTycoonXp(this.tycoon, getTycoonWeaponSaleXp(sale.soldWeapon));

              // Revert direct gold deposit and stack proceeds on Cashier #1 or Cashier #2 Cash Pile
              this.state.gold = Math.max(0, this.state.gold - sale.earned);
              if (cid === 2) {
                this.tycoon.cashPile2Gold = (this.tycoon.cashPile2Gold ?? 0) + tycoonEarned;
                this.cashPile2SpawnCooldown = 0.42;
                updateCashPileVisual(this.tycoonRigs.cashPile2, this.tycoon.cashPile2Gold);
              } else {
                this.tycoon.cashPileGold += tycoonEarned;
                this.cashPileSpawnCooldown = 0.42;
                updateCashPileVisual(this.tycoonRigs.cashPile, this.tycoon.cashPileGold);
              }

              const firstWeaponName = t.weapons[sale.soldWeapon].name;
              const itemSummary =
                sale.soldWeapons.length > 1
                  ? `${firstWeaponName} ×${sale.soldWeapons.length}`
                  : firstWeaponName;
              const msg = t.soldToast(itemSummary, tycoonEarned);
              this.lastEventText = msg;
              soundEngine.playCoinSale();
              const fxX = SHOP_LAYOUT.counters[cid].cashierX;
              const fxZ = SHOP_LAYOUT.counters[cid].cashierZ;
              this.spawnFloatingProfitSprite(fxX, 2.05, fxZ, tycoonEarned);
              this.emitParticles(fxX, 1.35, fxZ, 12 + (sale.soldWeapons.length - 1) * 5, true);
              this.factoryVfx.emitSparkleBurst(fxX, 1.25, fxZ, 0xfde047, 14);
              this.factoryVfx.emitAirwaveRing(fxX, 1.05, fxZ, 0xfacc15, 1.65, 0.38, 0.2);
              saveGameState(this.state);
              this.emitHudSnapshot();
            }
            // Keep the customer's primary purchased weapon in their right hand; cloud stays hidden
            rig.badgePlane.visible = false;
            agent.phase = 'leaving';
            agent.queueSlot = 99;
            const exitChoice: 'left' | 'right' | 'south' =
              Math.random() < 0.35 ? 'left' : Math.random() < 0.7 ? 'right' : 'south';
            agent.waypoints = this.buildCustomerLeaveWithAvoidance(agent.x, agent.z, exitChoice);
            this.packCustomerQueue(cid);
            this.emitHudSnapshot();
          }
        }
      } else if (agent.phase === 'leaving') {
        isMoving = true;
        const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
        if (arrived) {
          agent.despawned = true;
        }
      }

      // 2D sliding obstacle safety while moving inside the shop interior (keeps all customers cleanly off racks, counters, and walls)
      if (isMoving && !agent.despawned && agent.z < 8.45) {
        const safe = clampAgentCircleAgainstObstacles(
          agent.x,
          agent.z,
          0.38,
          this.getActiveShopObstacles(),
        );
        agent.x = safe.x;
        agent.z = safe.z;
      }

      if (agent.despawned) {
        if (entity.hitbox) {
          const idx = this.world.interactables.indexOf(entity.hitbox);
          if (idx >= 0) this.world.interactables.splice(idx, 1);
        }
        if (agent.kind === 'special' && this.incomingSpecialOffer?.id === agent.specialOrderId) {
          this.incomingSpecialOffer = null;
        }
        this.clearCarryMesh(rig);
        this.scene.remove(rig.group);
        rig.badgeTexture.dispose();
        this.customers.splice(i, 1);
        continue;
      }

      if (entity.pickupPulse && entity.pickupPulse > 0) {
        entity.pickupPulse = Math.max(0, entity.pickupPulse - dt);
      }

      const prevCustYaw = entity.visualRotY ?? agent.rotY;
      const nextCustYaw = smoothYawAngle(prevCustYaw, agent.rotY, isMoving ? 10.5 : 8.5, dt);
      entity.visualRotY = nextCustYaw;
      let custYawDelta = nextCustYaw - prevCustYaw;
      while (custYawDelta > Math.PI) custYawDelta -= Math.PI * 2;
      while (custYawDelta < -Math.PI) custYawDelta += Math.PI * 2;
      const custTurnBank = Math.max(
        -0.11,
        Math.min(0.11, (custYawDelta / Math.max(0.016, dt)) * 0.022),
      );

      const browsingPrePickup =
        !isMoving &&
        agent.phase === 'browsing' &&
        !agent.carryingWeapon &&
        agent.phaseTimer >= Math.max(0, agent.phaseDuration - 0.45);
      const pickupReachWeight =
        entity.pickupPulse && entity.pickupPulse > 0
          ? Math.sin((entity.pickupPulse / 0.42) * Math.PI)
          : browsingPrePickup
            ? 0.55
            : 0;

      const customerOverrideClip = isMoving
        ? 'walk'
        : browsingPrePickup
          ? 'pickup'
          : agent.phase === 'paying'
            ? 'special'
            : 'idle';

      const custWalkAnimScale = Math.max(0.76, Math.min(1.18, agentWalkSpeed / 2.1));
      const handledByGlb = updateCharacterGlbAnimation(
        rig,
        dt,
        isMoving,
        custWalkAnimScale,
        customerOverrideClip,
      );

      applyUpperBodyPoseLayer(rig, dt, {
        reachWeight: pickupReachWeight,
        holdRightWeight: agent.carryingWeapon ? 1 : 0,
        workWeight: !isMoving && agent.phase === 'paying' ? 0.85 : 0,
        torsoPitch: isMoving ? 0.04 : agent.phase === 'browsing' ? 0.06 : 0,
        torsoRoll: isMoving ? -custTurnBank : 0,
        headYaw:
          !isMoving && agent.phase === 'browsing'
            ? Math.sin(agent.phaseTimer * 3.1) * 0.24
            : 0,
        walkCycle: agent.walkCycle,
        elapsed: this.elapsed + i * 0.7,
        isMoving,
      });

      if (isMoving) {
        const swing = Math.sin(agent.walkCycle) * 0.42;
        if (!handledByGlb) {
          rig.leftLeg.rotation.x = swing;
          rig.rightLeg.rotation.x = -swing;
          rig.leftArm.rotation.x = -swing * 0.6;
        }
        rig.rightArm.rotation.x = agent.carryingWeapon ? -0.55 : handledByGlb ? 0 : swing * 0.6;
        rig.body.position.y = handledByGlb
          ? 0.36
          : 0.36 + Math.abs(Math.cos(agent.walkCycle)) * 0.045;
      } else if (agent.phase === 'browsing') {
        if (!handledByGlb) {
          rig.leftLeg.rotation.x = 0;
          rig.rightLeg.rotation.x = 0;
          rig.leftArm.rotation.x = -0.22 + Math.sin(agent.phaseTimer * 4.5) * 0.12;
        }
        rig.rightArm.rotation.x = agent.carryingWeapon
          ? -0.55
          : handledByGlb
            ? 0
            : -0.35 + Math.cos(agent.phaseTimer * 4.5) * 0.15;
        rig.body.position.y = handledByGlb
          ? 0.36
          : 0.36 + Math.sin(agent.phaseTimer * 3.2) * 0.015;
      } else if (agent.phase === 'paying') {
        if (!handledByGlb) {
          rig.leftLeg.rotation.x = 0;
          rig.rightLeg.rotation.x = 0;
          rig.leftArm.rotation.x = -0.3 + Math.sin(this.elapsed * 8) * 0.14;
        }
        rig.rightArm.rotation.x = -0.55;
        rig.body.position.y = 0.36;
      } else {
        if (!handledByGlb) {
          rig.leftLeg.rotation.x = 0;
          rig.rightLeg.rotation.x = 0;
          rig.leftArm.rotation.x = 0;
        }
        rig.rightArm.rotation.x = agent.carryingWeapon ? -0.55 : 0;
        rig.body.position.y = 0.36;
      }

      // VIP Ground Ring stays permanently hidden (zero floor circles); floating crown animates smoothly
      if (rig.groundRing) {
        rig.groundRing.visible = false;
      }
      if (rig.floatingCrown) {
        rig.floatingCrown.position.y = 1.72 + Math.sin(this.elapsed * 3.6) * 0.08;
        rig.floatingCrown.rotation.y = this.elapsed * 1.8;
      }
    }

    // Update 3D floating checkout progress bars above Cashier #1 & Cashier #2 counters
    const f1 = this.getFrontCheckoutCustomer(1);
    const f1Paying = Boolean(f1 && f1.agent.phase === 'paying');
    this.updateCheckout3dProgressBar(
      0,
      f1Paying,
      f1Paying && f1 ? f1.agent.phaseTimer / Math.max(0.05, f1.agent.phaseDuration) : 0,
    );
    const f2 = this.getFrontCheckoutCustomer(2);
    const f2Paying = Boolean(f2 && f2.agent.phase === 'paying');
    this.updateCheckout3dProgressBar(
      1,
      f2Paying,
      f2Paying && f2 ? f2.agent.phaseTimer / Math.max(0.05, f2.agent.phaseDuration) : 0,
    );

    // Apply subtle personal-space separation between customers, employees, and the player
    const activeWorkerPositions: Point2D[] = [];
    for (const empId of [2, 3, 4, 5] as const) {
      if (this.tycoon.employees[empId].hired) {
        activeWorkerPositions.push({
          x: this.transportWorkers[empId].agent.x,
          z: this.transportWorkers[empId].agent.z,
        });
      }
    }
    applyCustomerPersonalSpace(
      this.customers.map((c) => c.agent),
      dt,
      {
        playerPos: { x: this.playerX, z: this.playerZ },
        workerPositions: activeWorkerPositions,
        officeUnlocked: this.state.officeUnlocked,
        shopTier: this.state.shopTier,
        hasWoodClearance: this.hasClearanceStock(),
        tycoonBuiltPads: this.tycoon.builtPads,
      },
    );

    const interiorObstacles = this.getActiveShopObstacles();
    for (let i = 0; i < this.customers.length; i++) {
      const entity = this.customers[i];
      const { agent, rig } = entity;
      if (!agent.despawned && agent.z < 8.45) {
        const safe = clampAgentCircleAgainstObstacles(agent.x, agent.z, 0.38, interiorObstacles);
        agent.x = safe.x;
        agent.z = safe.z;
      }
      rig.group.position.set(agent.x, 0, agent.z);
      rig.group.rotation.y = entity.visualRotY ?? agent.rotY;
      rig.badgePlane.quaternion
        .copy(rig.group.quaternion)
        .invert()
        .multiply(this.camera.quaternion);
      if (rig.badgePlane.visible) {
        const baseCloudY = agent.kind === 'golden' ? 2.25 : 2.08;
        rig.badgePlane.position.y = baseCloudY + Math.sin(this.elapsed * 2.8 + i * 1.1) * 0.045;
      }
    }
  }

  private updateStaff(dt: number) {
    // 1. Employee 1 (Cashier) live spawn walk-in + animation at Checkout Counter #1 & Hall 2 Cashier #2
    if (this.tycoon.employees[1].hired && this.tycoon.builtPads.checkout_counter) {
      const cashierRig = this.world.staffRigs.cashier;
      const cashierStats = getEmployeeDualStats(1, this.tycoon.employees[1]);

      if (this.cashierWalkIn.active) {
        const done = advanceAgentAlongPath(this.cashierWalkIn, cashierStats.moveSpeed, dt);
        this.cashierWalkInVisualRotY = smoothYawAngle(
          this.cashierWalkInVisualRotY,
          this.cashierWalkIn.rotY,
          12,
          dt,
        );
        cashierRig.group.position.set(this.cashierWalkIn.x, 0, this.cashierWalkIn.z);
        cashierRig.group.rotation.y = this.cashierWalkInVisualRotY;
        const walkInGlb = updateCharacterGlbAnimation(
          cashierRig,
          dt,
          true,
          Math.max(0.75, cashierStats.moveSpeed / 1.95),
          'walk',
        );
        applyUpperBodyPoseLayer(cashierRig, dt, {
          torsoPitch: 0.05,
          walkCycle: this.cashierWalkIn.walkCycle,
          elapsed: this.elapsed,
          isMoving: true,
        });
        if (!walkInGlb) {
          const swing = Math.sin(this.cashierWalkIn.walkCycle) * 0.45;
          cashierRig.leftLeg.rotation.x = swing;
          cashierRig.rightLeg.rotation.x = -swing;
          cashierRig.leftArm.rotation.x = -swing * 0.55;
          cashierRig.rightArm.rotation.x = swing * 0.55;
          cashierRig.body.position.y = 0.36 + Math.abs(Math.cos(this.cashierWalkIn.walkCycle)) * 0.04;
        }
        const stepIdx = Math.floor(this.cashierWalkIn.walkCycle / Math.PI);
        if (stepIdx > this.cashierWalkIn.stepIdx) {
          this.emitDustPuff(this.cashierWalkIn.x, this.cashierWalkIn.z);
        }
        this.cashierWalkIn.stepIdx = stepIdx;
        if (done) {
          this.cashierWalkIn.active = false;
          this.cashierWalkInVisualRotY = 0;
          cashierRig.group.position.set(
            CASHIER_1_STAND_SPOT.x,
            0,
            CASHIER_1_STAND_SPOT.z,
          );
          cashierRig.group.rotation.y = 0;
          cashierRig.leftLeg.rotation.x = 0;
          cashierRig.rightLeg.rotation.x = 0;
          cashierRig.leftArm.rotation.x = 0;
          cashierRig.rightArm.rotation.x = 0;
          cashierRig.body.position.y = 0.36;
        }
      } else {
        const front = this.getFrontCheckoutCustomer(1);
        const cashierBusy =
          Boolean(front) &&
          (front?.agent.phase === 'paying' || front?.agent.phase === 'waiting_golden_decision');
        const cashierHandledByGlb = updateCharacterGlbAnimation(
          cashierRig,
          dt,
          false,
          cashierStats.speed,
          cashierBusy ? 'special' : 'idle',
        );
        applyUpperBodyPoseLayer(cashierRig, dt, {
          workWeight: cashierBusy ? 1 : 0,
          torsoPitch: cashierBusy ? 0.06 : 0,
          elapsed: this.elapsed,
          isMoving: false,
        });
        if (!cashierHandledByGlb) {
          cashierRig.rightArm.rotation.x = cashierBusy ? -0.45 + Math.sin(this.elapsed * 9) * 0.2 : 0;
        }
      }
    }

    // 1B. Employee 8 (Cashier #2) independent animation at Hall 2 Checkout Counter #2
    if (this.tycoon.employees[8]?.hired && this.tycoon.builtPads.checkout_counter_2) {
      const c2Rig = this.world.staffRigs.cashier2;
      const c2Stats = getEmployeeDualStats(8, this.tycoon.employees[8]);
      const front2 = this.getFrontCheckoutCustomer(2);
      const c2Busy =
        Boolean(front2) &&
        (front2?.agent.phase === 'paying' || front2?.agent.phase === 'waiting_golden_decision');
      const c2Glb = updateCharacterGlbAnimation(
        c2Rig,
        dt,
        false,
        c2Stats.speed,
        c2Busy ? 'special' : 'idle',
      );
      applyUpperBodyPoseLayer(c2Rig, dt, {
        workWeight: c2Busy ? 1 : 0,
        torsoPitch: c2Busy ? 0.06 : 0,
        elapsed: this.elapsed + 1.4,
        isMoving: false,
      });
      if (!c2Glb) {
        c2Rig.rightArm.rotation.x = c2Busy ? -0.45 + Math.sin(this.elapsed * 9) * 0.2 : 0;
      }
    }

    // 2. Smart HR Transport Workers (Employees 2..5) distributing across ALL built weapon lines (using per-weapon 2/4/6 rack capacities)
    const rigByEmployee: Record<2 | 3 | 4 | 5, StaffRig> = {
      2: this.world.staffRigs.stocker,
      3: this.world.staffRigs.producer,
      4: this.world.staffRigs.employee4,
      5: this.world.staffRigs.employee5,
    };

    const activeObstacles = this.getActiveShopObstacles();
    const hall2Open = Boolean(this.tycoon.builtPads.hall_2_expansion);
    const buildWorkerPath = (fromPt: Point2D, target: Point2D): Point2D[] =>
      buildObstacleAwarePath(fromPt, target, activeObstacles, {
        agentRadius: 0.33,
        hall2Open,
        officeUnlocked: this.state.officeUnlocked,
      });

    // Full Task Reservation tracking across Employees 2..5:
    // - claimedPickupCounts: workers currently heading to each factory
    // - reservedRackDeliveries: weapons already carried or en-route toward each display rack
    // - waitingCustomerCounts: active customers currently heading to or browsing each weapon rack
    const claimedPickupCounts: Partial<Record<TycoonWeaponId, number>> = {};
    const reservedRackDeliveries: Partial<Record<TycoonWeaponId, number>> = {};
    for (const empId of [2, 3, 4, 5] as const) {
      if (!this.tycoon.employees[empId].hired) continue;
      const wObj = this.transportWorkers[empId];
      const wAgent = wObj.agent;
      if (wAgent.phase === 'to_output' && wAgent.targetWeapon) {
        claimedPickupCounts[wAgent.targetWeapon] =
          (claimedPickupCounts[wAgent.targetWeapon] ?? 0) + 1;
        if ((wAgent.dropTarget ?? 'rack') === 'rack') {
          const wCap = getEmployeeDualStats(empId, this.tycoon.employees[empId]).carry;
          const fReady = getWeaponFactoryInstance(this.tycoon, wAgent.targetWeapon).readyCount;
          const expectedPickup = Math.max(1, Math.min(wCap, fReady));
          reservedRackDeliveries[wAgent.targetWeapon] =
            (reservedRackDeliveries[wAgent.targetWeapon] ?? 0) + expectedPickup;
        }
      } else if (
        wAgent.phase === 'to_rack' &&
        wAgent.targetWeapon &&
        (wAgent.dropTarget ?? 'rack') === 'rack'
      ) {
        const carriedQty = wObj.stack.filter((w) => w === wAgent.targetWeapon).length;
        if (carriedQty > 0) {
          reservedRackDeliveries[wAgent.targetWeapon] =
            (reservedRackDeliveries[wAgent.targetWeapon] ?? 0) + carriedQty;
        }
      }
    }

    const waitingCustomerCounts: Partial<Record<TycoonWeaponId, number>> = {};
    for (const c of this.customers) {
      if (c.agent.despawned) continue;
      if (
        (c.agent.phase === 'entering' ||
          c.agent.phase === 'walking_to_rack' ||
          c.agent.phase === 'browsing') &&
        c.agent.targetWeapon &&
        isTycoonWeaponId(c.agent.targetWeapon)
      ) {
        waitingCustomerCounts[c.agent.targetWeapon] =
          (waitingCustomerCounts[c.agent.targetWeapon] ?? 0) + 1;
      }
    }

    const activeWorkers: Array<{
      empId: 2 | 3 | 4 | 5;
      st: StockerAgentState;
      rig: StaffRig;
      moving: boolean;
      speedMult: number;
    }> = [];

    for (const empId of [2, 3, 4, 5] as const) {
      const empState = this.tycoon.employees[empId];
      if (!empState.hired) continue;

      const worker = this.transportWorkers[empId];
      const st = worker.agent;
      const stack = worker.stack;
      const rig = rigByEmployee[empId];
      const empStats = getEmployeeDualStats(empId, empState);
      const speed = empStats.moveSpeed;
      const carryCap = empStats.carry;
      let moving = false;

      const pickSecondaryTask = (): {
        action: 'pickup' | 'deliver' | 'idle';
        weaponId: TycoonWeaponId | null;
        dropTarget: 'rack' | 'army_supply' | 'extra_hall1' | 'extra_hall2';
      } => {
        // 1. Military Supply Rack priority when Army Drive-Thru is built and has capacity
        if (this.tycoon.builtPads.army_drive_thru) {
          const ad = ensureArmyDriveThruState(this.tycoon);
          const cap = getArmySupplyRackCapacity(ad);
          if (ad.supplyStock.length < cap) {
            const frontCart = getFrontQueuedOrWaitingArmyCart(ad);
            const neededW = frontCart?.weaponId ?? null;
            if (neededW && stack.includes(neededW)) {
              return { action: 'deliver', weaponId: neededW, dropTarget: 'army_supply' };
            }
            if (neededW) {
              const fInst = getWeaponFactoryInstance(this.tycoon, neededW);
              const inSupply = ad.supplyStock.filter((x) => x === neededW).length;
              const remainingNeed = Math.max(0, (frontCart?.requestedQty ?? 0) - (frontCart?.deliveredQty ?? 0));
              const alreadyHeading = claimedPickupCounts[neededW] ?? 0;
              if (
                fInst.built &&
                fInst.readyCount > alreadyHeading &&
                inSupply < remainingNeed
              ) {
                return { action: 'pickup', weaponId: neededW, dropTarget: 'army_supply' };
              }
            }
          }
        }
        // Legacy Extra Display Shelves are retired in the unified counter layout
        return { action: 'idle', weaponId: null, dropTarget: 'rack' };
      };

      const resolveDropWaypoint = (
        weaponId: TycoonWeaponId,
        dropTarget: 'rack' | 'army_supply' | 'extra_hall1' | 'extra_hall2' | undefined,
      ): Point2D => {
        if (dropTarget === 'army_supply') {
          return { x: ARMY_SUPPLY_RACK_STAND_SPOT.x, z: ARMY_SUPPLY_RACK_STAND_SPOT.z };
        }
        if (dropTarget === 'extra_hall1') {
          return { x: EXTRA_RACK_HALL1_STAND_SPOT.x, z: EXTRA_RACK_HALL1_STAND_SPOT.z };
        }
        if (dropTarget === 'extra_hall2') {
          return { x: EXTRA_RACK_HALL2_STAND_SPOT.x, z: EXTRA_RACK_HALL2_STAND_SPOT.z };
        }
        const rackSlot: 1 | 2 = resolveTargetRackSlotForDeposit(
          this.tycoon,
          weaponId,
          this.state.inventory[weaponId] ?? 0,
          reservedRackDeliveries[weaponId] ?? 0,
        );
        return getTycoonRackWorkerDropSlot(weaponId, worker.slotIndex, rackSlot);
      };

      const isCurrentDropDestinationFull = (): boolean => {
        const tw = st.targetWeapon;
        if (!tw) return false;
        if (st.dropTarget === 'army_supply') {
          if (!this.tycoon.builtPads.army_drive_thru) return true;
          const ad = ensureArmyDriveThruState(this.tycoon);
          return ad.supplyStock.length >= getArmySupplyRackCapacity(ad);
        }
        if (st.dropTarget === 'extra_hall1' || st.dropTarget === 'extra_hall2') {
          const hall: 1 | 2 = st.dropTarget === 'extra_hall1' ? 1 : 2;
          const padId = hall === 1 ? 'extra_rack_hall_1' : 'extra_rack_hall_2';
          if (!this.tycoon.builtPads[padId]) return true;
          return getExtraShelfSlot(this.tycoon, hall).stock.length >= getExtraShelfCapacity(this.tycoon, hall);
        }
        const cap = getRackCapacityForWeapon(this.tycoon, tw);
        return (this.state.inventory[tw] ?? 0) >= cap;
      };

      const assignNextWorkOrReturn = (returnToIdleIfNone: boolean): void => {
        const task = assignSmartEmployeeTask(
          this.state,
          this.tycoon,
          stack,
          undefined,
          claimedPickupCounts,
          { reservedRackDeliveries, waitingCustomerCounts },
        );
        if (task.action === 'deliver' && task.weaponId) {
          st.targetWeapon = task.weaponId;
          st.dropTarget = 'rack';
          const qty = stack.filter((w) => w === task.weaponId).length;
          reservedRackDeliveries[task.weaponId] =
            (reservedRackDeliveries[task.weaponId] ?? 0) + Math.max(1, qty);
          st.phase = 'to_rack';
          st.waypoints = buildWorkerPath(
            { x: st.x, z: st.z },
            resolveDropWaypoint(task.weaponId, 'rack'),
          );
          return;
        }
        if (task.action === 'pickup' && task.weaponId) {
          st.targetWeapon = task.weaponId;
          st.dropTarget = 'rack';
          claimedPickupCounts[task.weaponId] = (claimedPickupCounts[task.weaponId] ?? 0) + 1;
          const fReady = getWeaponFactoryInstance(this.tycoon, task.weaponId).readyCount;
          reservedRackDeliveries[task.weaponId] =
            (reservedRackDeliveries[task.weaponId] ?? 0) + Math.max(1, Math.min(carryCap, fReady));
          st.phase = 'to_output';
          const pickupPt = getTycoonFactoryWorkerPickupSlot(task.weaponId, worker.slotIndex);
          st.waypoints = buildWorkerPath({ x: st.x, z: st.z }, pickupPt);
          return;
        }
        const sec = pickSecondaryTask();
        if (sec.action === 'deliver' && sec.weaponId) {
          st.targetWeapon = sec.weaponId;
          st.dropTarget = sec.dropTarget;
          st.phase = 'to_rack';
          st.waypoints = buildWorkerPath(
            { x: st.x, z: st.z },
            resolveDropWaypoint(sec.weaponId, sec.dropTarget),
          );
          return;
        }
        if (sec.action === 'pickup' && sec.weaponId) {
          st.targetWeapon = sec.weaponId;
          st.dropTarget = sec.dropTarget;
          claimedPickupCounts[sec.weaponId] = (claimedPickupCounts[sec.weaponId] ?? 0) + 1;
          st.phase = 'to_output';
          const pickupPt = getTycoonFactoryWorkerPickupSlot(sec.weaponId, worker.slotIndex);
          st.waypoints = buildWorkerPath({ x: st.x, z: st.z }, pickupPt);
          return;
        }
        if (returnToIdleIfNone) {
          st.targetWeapon = null;
          st.dropTarget = 'rack';
          st.phase = 'returning';
          st.waypoints = buildWorkerPath({ x: st.x, z: st.z }, worker.idleSpot);
        }
      };

      if (st.actionTimer && st.actionTimer > 0) {
        st.actionTimer = Math.max(0, st.actionTimer - dt);
        if (st.actionFaceYaw !== undefined) {
          st.rotY = st.actionFaceYaw;
        }
        if (st.actionTimer <= 0) {
          st.actionKind = null;
        }
      } else if (st.phase === 'idle') {
        assignNextWorkOrReturn(false);
      } else if (st.phase === 'to_output') {
        // Dynamic mid-route check: if target factory emptied while en route and worker has no items, redirect immediately
        const tw = st.targetWeapon;
        if (tw && stack.length === 0 && getWeaponFactoryInstance(this.tycoon, tw).readyCount <= 0) {
          if (claimedPickupCounts[tw]) {
            claimedPickupCounts[tw] = Math.max(0, (claimedPickupCounts[tw] ?? 1) - 1);
          }
          st.targetWeapon = null;
          st.dropTarget = 'rack';
          assignNextWorkOrReturn(true);
        } else {
          moving = true;
          if (advanceAgentAlongPath(st, speed, dt)) {
            const targetW: TycoonWeaponId = st.targetWeapon ?? 'woodenSword';
            const fInst = getWeaponFactoryInstance(this.tycoon, targetW);
            const slotIdxBeforePickup = Math.max(0, fInst.readyCount - 1);
            const pickedCount = pickupFromWeaponFactoryToStack(
              this.state,
              this.tycoon,
              targetW,
              stack,
              carryCap,
            );
            if (pickedCount > 0 || stack.length > 0) {
              const slotWorld = this.getFactoryCollectionSlotWorldPosition(
                slotIdxBeforePickup,
                targetW,
              );
              if (pickedCount > 0) {
                this.spawnWeaponTransferArc(
                  targetW,
                  slotWorld.x,
                  slotWorld.y,
                  slotWorld.z,
                  st.x,
                  0.84,
                  st.z,
                );
                this.triggerElasticBounce(this.tycoonRigs.factories[targetW]?.collectionTrayGroup);
              }
              const deliverWeapon: TycoonWeaponId = isTycoonWeaponId(stack[0] ?? '')
                ? (stack[0] as TycoonWeaponId)
                : targetW;
              st.targetWeapon = deliverWeapon;
              st.carrying = stack[0] ?? deliverWeapon;
              st.carryingOrderId = null;
              st.actionKind = 'pickup';
              st.actionDuration = 0.26;
              st.actionTimer = 0.26;
              st.actionFaceYaw = Math.atan2(slotWorld.x - st.x, slotWorld.z - st.z);
              st.rotY = st.actionFaceYaw;
              moving = false;
              this.setCarryStackMeshes(rig, stack);
              this.syncRackVisuals();
              st.phase = 'to_rack';
              st.waypoints = buildWorkerPath(
                { x: st.x, z: st.z },
                resolveDropWaypoint(deliverWeapon, st.dropTarget ?? 'rack'),
              );
              saveGameState(this.state);
              this.emitHudSnapshot();
            } else {
              assignNextWorkOrReturn(true);
            }
          }
        }
      } else if (st.phase === 'to_rack' || st.phase === 'to_order_collection') {
        // Dynamic mid-route check: if target rack filled up before arrival, seamlessly redirect to another valid drop or next task!
        if (st.phase === 'to_rack' && isCurrentDropDestinationFull()) {
          const prevTarget = st.targetWeapon;
          const altSec = pickSecondaryTask();
          if (altSec.action === 'deliver' && altSec.weaponId) {
            st.targetWeapon = altSec.weaponId;
            st.dropTarget = altSec.dropTarget;
            st.waypoints = buildWorkerPath(
              { x: st.x, z: st.z },
              resolveDropWaypoint(altSec.weaponId, altSec.dropTarget),
            );
            moving = true;
          } else {
            // Return undeliverable carried excess cleanly to factory buffer & immediately grab next open task
            if (prevTarget) {
              let returned = 0;
              for (let si = stack.length - 1; si >= 0; si--) {
                if (stack[si] === prevTarget) {
                  stack.splice(si, 1);
                  returned++;
                }
              }
              if (returned > 0) {
                const fInst = getWeaponFactoryInstance(this.tycoon, prevTarget);
                fInst.readyCount += returned;
                this.state.readyBuffer[prevTarget] = fInst.readyCount;
              }
            }
            st.carrying = stack[0] ?? null;
            if (stack.length > 0) this.setCarryStackMeshes(rig, stack);
            else this.clearCarryMesh(rig);
            this.syncRackVisuals();
            assignNextWorkOrReturn(true);
          }
        } else {
          moving = true;
          if (advanceAgentAlongPath(st, speed, dt)) {
            const targetW: TycoonWeaponId =
              st.targetWeapon ?? (isTycoonWeaponId(stack[0] ?? '') ? (stack[0] as TycoonWeaponId) : 'woodenSword');
            let placedAny = false;
            let placeLookX = st.x;
            let placeLookZ = st.z + 1;
            if (st.dropTarget === 'army_supply') {
              placeLookX = ARMY_SUPPLY_RACK_POS.x;
              placeLookZ = ARMY_SUPPLY_RACK_POS.z;
              while (stack.includes(targetW)) {
                const dep = depositOneWeaponToArmySupplyRack(this.tycoon, stack, targetW);
                if (!dep) break;
                placedAny = true;
                this.spawnWeaponTransferArc(
                  dep,
                  st.x,
                  0.84,
                  st.z,
                  ARMY_SUPPLY_RACK_POS.x,
                  1.2,
                  ARMY_SUPPLY_RACK_POS.z,
                );
              }
              this.armyDriveThruRig.syncFromState(
                Boolean(this.tycoon.builtPads.army_drive_thru),
                ensureArmyDriveThruState(this.tycoon),
                this.elapsed,
              );
            } else if (st.dropTarget === 'extra_hall1' || st.dropTarget === 'extra_hall2') {
              const hall: 1 | 2 = st.dropTarget === 'extra_hall1' ? 1 : 2;
              const shelfPos = hall === 1 ? EXTRA_RACK_HALL1_POS : EXTRA_RACK_HALL2_POS;
              placeLookX = shelfPos.x;
              placeLookZ = shelfPos.z;
              let extraDropIdx = 0;
              while (stack.length > 0) {
                const dep = depositOneWeaponToExtraShelf(this.tycoon, hall, stack);
                if (!dep) break;
                placedAny = true;
                this.spawnWeaponTransferArc(dep, st.x, 0.84, st.z, shelfPos.x, 1.25, shelfPos.z, {
                  delay: extraDropIdx * 0.04,
                  soundKind: 'rack',
                  soundStep: extraDropIdx,
                });
                extraDropIdx += 1;
                this.triggerElasticBounce(this.extraShelfRigs[hall].root);
              }
              this.extraShelfRigs[hall].syncFromSlot(
                true,
                getExtraShelfSlot(this.tycoon, hall),
                this.elapsed,
              );
            } else {
              let rackDropIdx = 0;
              while (stack.includes(targetW)) {
                const targetSlotIdx = this.state.inventory[targetW] ?? 0;
                if (
                  !depositMatchingWeaponFromStackToRack(
                    this.state,
                    this.tycoon,
                    targetW,
                    stack,
                  )
                ) {
                  break;
                }
                placedAny = true;
                const slotPos = this.getRackSlotWorldPosition(targetW, targetSlotIdx);
                placeLookX = slotPos.x;
                placeLookZ = slotPos.z;
                this.spawnWeaponTransferArc(
                  targetW,
                  st.x,
                  0.84,
                  st.z,
                  slotPos.x,
                  slotPos.y,
                  slotPos.z,
                  {
                    delay: rackDropIdx * 0.04,
                    soundKind: 'rack',
                    soundStep: rackDropIdx,
                  },
                );
                rackDropIdx += 1;
                const cId = getUnifiedCounterForWeapon(targetW);
                const receivingSlot = resolveRackSlotForInventoryIndex(
                  this.tycoon,
                  targetW,
                  targetSlotIdx,
                );
                const weaponBays = this.tycoonRigs.unifiedCounters[cId]?.getBaysForWeapon(targetW) ?? [];
                const bayRig =
                  weaponBays.find((b) => b.rackSlot === receivingSlot) ?? weaponBays[0];
                if (bayRig) {
                  this.triggerElasticBounce(bayRig.bayGroup);
                }
              }
            }
            // Return any excess of targetW that could not fit back to that factory buffer
            let excessCount = 0;
            for (let si = stack.length - 1; si >= 0; si--) {
              if (stack[si] === targetW) {
                stack.splice(si, 1);
                excessCount++;
              }
            }
            if (excessCount > 0) {
              const fInst = getWeaponFactoryInstance(this.tycoon, targetW);
              fInst.readyCount += excessCount;
              this.state.readyBuffer[targetW] = fInst.readyCount;
            }

            st.carrying = stack[0] ?? null;
            st.carryingOrderId = null;
            st.dropTarget = 'rack';
            if (stack.length > 0) {
              this.setCarryStackMeshes(rig, stack);
            } else {
              this.clearCarryMesh(rig);
            }
            this.syncRackVisuals();
            if (placedAny) {
              st.actionKind = 'place';
              st.actionDuration = 0.24;
              st.actionTimer = 0.24;
              st.actionFaceYaw = Math.atan2(placeLookX - st.x, placeLookZ - st.z);
              st.rotY = st.actionFaceYaw;
              moving = false;
            }
            saveGameState(this.state);
            this.emitHudSnapshot();

            assignNextWorkOrReturn(true);
          }
        }
      } else if (st.phase === 'returning') {
        // Interrupt return-to-idle immediately if new work became available (unless still stepping out of HR doorway)
        if (st.x < 7.6) {
          const prevPhase = st.phase;
          assignNextWorkOrReturn(false);
          if (st.phase !== prevPhase) {
            moving = true;
          }
        }
        if (st.phase === 'returning') {
          moving = true;
          if (advanceAgentAlongPath(st, speed, dt)) {
            st.phase = 'idle';
            st.lastRack = null;
            st.targetWeapon = null;
            st.dropTarget = 'rack';
          }
        }
      }

      // Gentle 2D sliding obstacle safety while moving inside shop aisles
      if (moving) {
        const safe = clampAgentCircleAgainstObstacles(st.x, st.z, 0.31, activeObstacles);
        st.x = safe.x;
        st.z = safe.z;
      }

      activeWorkers.push({
        empId,
        st,
        rig,
        moving,
        speedMult: Math.max(0.76, speed / 1.95),
      });
    }

    // Apply mild separation steering among hired transport workers, customers, and player
    if (activeWorkers.length > 0) {
      applyWorkerSeparationSteering(
        activeWorkers.map((w) => w.st),
        dt,
        {
          playerPos: { x: this.playerX, z: this.playerZ },
          customerPositions: this.customers
            .filter((c) => !c.agent.despawned)
            .map((c) => ({ x: c.agent.x, z: c.agent.z })),
          officeUnlocked: this.state.officeUnlocked,
          shopTier: this.state.shopTier,
          hasWoodClearance: this.hasClearanceStock(),
          tycoonBuiltPads: this.tycoon.builtPads,
        },
      );
    }

    const workerLeanAlpha = expSmoothingFactor(14, dt);
    for (let i = 0; i < activeWorkers.length; i++) {
      const { empId, st, rig, moving, speedMult } = activeWorkers[i];
      const actionActive = Boolean(st.actionTimer && st.actionTimer > 0 && st.actionDuration);
      const actionProgress =
        actionActive && st.actionDuration
          ? 1 - (st.actionTimer ?? 0) / Math.max(0.05, st.actionDuration)
          : 0;
      const reachPulse = actionActive ? Math.sin(actionProgress * Math.PI) : 0;

      const desiredYaw =
        actionActive && st.actionFaceYaw !== undefined ? st.actionFaceYaw : st.rotY;
      const prevVisualYaw = st.visualRotY ?? desiredYaw;
      const nextVisualYaw = smoothYawAngle(prevVisualYaw, desiredYaw, actionActive ? 16 : 12.5, dt);
      st.visualRotY = nextVisualYaw;
      let yawDelta = nextVisualYaw - prevVisualYaw;
      while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
      while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
      const workerTurnBank = Math.max(
        -0.12,
        Math.min(0.12, (yawDelta / Math.max(0.016, dt)) * 0.022),
      );

      rig.group.position.set(st.x, 0, st.z);
      rig.group.rotation.y = nextVisualYaw;
      const workerClip = actionActive ? 'pickup' : moving ? 'walk' : 'idle';
      const workerHandledByGlb = updateCharacterGlbAnimation(
        rig,
        dt,
        moving && !actionActive,
        speedMult,
        workerClip,
      );

      // Layer smooth two-arm carry cradle + pickup/place forward reach over unbroken walk legs
      applyUpperBodyPoseLayer(rig, dt, {
        carryWeight: st.carrying ? 1 : 0,
        reachWeight: reachPulse,
        torsoPitch: actionActive ? reachPulse * 0.14 : moving ? (st.carrying ? 0.03 : 0.06) : 0,
        torsoRoll: moving && !actionActive ? -workerTurnBank : 0,
        walkCycle: st.walkCycle,
        elapsed: this.elapsed + empId * 0.5,
        isMoving: moving && !actionActive,
      });

      if (moving && !actionActive) {
        const swing = Math.sin(st.walkCycle) * 0.45;
        if (!workerHandledByGlb) {
          rig.leftLeg.rotation.x = swing;
          rig.rightLeg.rotation.x = -swing;
          rig.leftArm.rotation.x = st.carrying ? -0.58 : -swing * 0.55;
        }
        rig.rightArm.rotation.x = st.carrying
          ? -0.58
          : workerHandledByGlb
            ? 0
            : swing * 0.55;
        rig.body.position.y = workerHandledByGlb
          ? 0.36
          : 0.36 + Math.abs(Math.cos(st.walkCycle)) * 0.04;
        rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0.065, workerLeanAlpha);
        rig.carryMount.position.y = THREE.MathUtils.lerp(
          rig.carryMount.position.y,
          0.48 + (st.carrying ? Math.abs(Math.sin(st.walkCycle)) * 0.03 : 0),
          workerLeanAlpha,
        );
        rig.carryMount.position.z = THREE.MathUtils.lerp(rig.carryMount.position.z, 0.35, workerLeanAlpha);
        rig.carryMount.rotation.z =
          Math.sin(st.walkCycle) * (st.carrying ? 0.065 : 0) - workerTurnBank * 0.4;
        rig.carryMount.rotation.x = Math.cos(st.walkCycle * 2) * (st.carrying ? 0.03 : 0);

        const stepIdx = Math.floor(st.walkCycle / Math.PI);
        if (this.workerStepIndices[empId] !== undefined && stepIdx > this.workerStepIndices[empId]) {
          this.emitDustPuff(st.x, st.z);
        }
        this.workerStepIndices[empId] = stepIdx;
      } else {
        if (!workerHandledByGlb) {
          rig.leftLeg.rotation.x = 0;
          rig.rightLeg.rotation.x = 0;
          rig.leftArm.rotation.x = actionActive ? -0.85 * reachPulse : st.carrying ? -0.58 : 0;
        }
        rig.rightArm.rotation.x = actionActive ? -0.85 * reachPulse : st.carrying ? -0.58 : 0;
        rig.body.position.y = 0.36;
        rig.body.rotation.x = THREE.MathUtils.lerp(
          rig.body.rotation.x,
          actionActive ? 0.14 * reachPulse : 0,
          workerLeanAlpha,
        );
        rig.carryMount.position.y = THREE.MathUtils.lerp(
          rig.carryMount.position.y,
          0.48 - reachPulse * 0.05,
          workerLeanAlpha,
        );
        rig.carryMount.position.z = THREE.MathUtils.lerp(
          rig.carryMount.position.z,
          0.35 + reachPulse * 0.12,
          workerLeanAlpha,
        );
        rig.carryMount.rotation.z = THREE.MathUtils.lerp(rig.carryMount.rotation.z, 0, workerLeanAlpha);
        rig.carryMount.rotation.x = THREE.MathUtils.lerp(
          rig.carryMount.rotation.x,
          reachPulse * 0.18,
          workerLeanAlpha,
        );
      }
    }

    // 3. Employee 6 (Treasurer / أمين الخزينة) auto-collector AI
    this.updateTreasurer(dt, workerLeanAlpha);

    // 3B. Employee 7 (Army Window Cashier / كاشير نافذة الجيش) auto-delivery AI
    this.updateArmyCashier(dt, workerLeanAlpha);

    // 4. Floating icon-only golden-star greeting bubbles for newly spawned employees
    for (const [empId, entry] of this.staffGreetingBubbles.entries()) {
      entry.timer += dt;
      const t = entry.timer / entry.duration;
      if (t >= 1) {
        entry.sprite.parent?.remove(entry.sprite);
        (entry.sprite.material as THREE.SpriteMaterial).dispose();
        this.staffGreetingBubbles.delete(empId);
      } else {
        entry.sprite.position.y = 2.42 + Math.sin(entry.timer * 5.2) * 0.08;
        const fade = t > 0.76 ? 1 - (t - 0.76) / 0.24 : Math.min(1, t / 0.12);
        entry.sprite.scale.setScalar(0.96 * Math.max(0.01, fade));
        (entry.sprite.material as THREE.SpriteMaterial).opacity = fade;
      }
    }
  }

  private updateArmyCashier(dt: number, leanAlpha: number) {
    if (!this.tycoon.builtPads.army_drive_thru) return;
    const emp7 = this.tycoon.employees[7];
    if (!emp7?.hired) return;

    const rig = this.world.staffRigs.armyCashier;
    const ag = this.armyCashierAgent;
    const empStats = getEmployeeDualStats(7, emp7);
    const speed = empStats.moveSpeed;
    const maxUnitsPerHandoff = Math.max(1, 1 + empStats.carryLevel); // 1x -> 2x -> 3x
    const ad = ensureArmyDriveThruState(this.tycoon);

    if (ag.handoffCooldown > 0) {
      ag.handoffCooldown = Math.max(0, ag.handoffCooldown - dt);
    }

    let moving = false;
    if (ag.phase === 'walk_in') {
      moving = true;
      if (advanceAgentAlongPath(ag, speed * 1.15, dt)) {
        ag.phase = 'idle';
        ag.rotY = -Math.PI / 2;
      }
    } else if (ag.phase === 'idle') {
      const waitingCart = getActiveWaitingArmyCart(ad);
      const matchWeapon = waitingCart
        ? getUnfulfilledConvoyWeapons(waitingCart).find((w) => ad.supplyStock.includes(w))
        : undefined;
      if (waitingCart && ag.handoffCooldown <= 0 && matchWeapon) {
        ag.carryingWeapon = matchWeapon;
        ag.phase = 'to_supply_rack';
        ag.waypoints = [{ x: ARMY_SUPPLY_RACK_STAND_SPOT.x, z: ARMY_SUPPLY_RACK_STAND_SPOT.z }];
      } else {
        ag.rotY = -Math.PI / 2;
      }
    } else if (ag.phase === 'to_supply_rack') {
      moving = true;
      if (advanceAgentAlongPath(ag, speed, dt)) {
        const waitingCart = getActiveWaitingArmyCart(ad);
        const matchWeapon = waitingCart
          ? getUnfulfilledConvoyWeapons(waitingCart).find((w) => ad.supplyStock.includes(w))
          : undefined;
        if (waitingCart && matchWeapon) {
          ag.carryingWeapon = matchWeapon;
          this.armyCashierActionPulse = 0.28;
          this.setCarryStackMeshes(rig, [matchWeapon]);
          this.spawnWeaponTransferArc(
            matchWeapon,
            ARMY_SUPPLY_RACK_POS.x,
            1.15,
            ARMY_SUPPLY_RACK_POS.z,
            ag.x,
            0.9,
            ag.z,
          );
          soundEngine.playItemPickup();
        } else {
          ag.carryingWeapon = null;
          this.clearCarryMesh(rig);
        }
        ag.phase = 'to_window';
        ag.waypoints = [{ x: ARMY_CASHIER_STAND_SPOT.x, z: ARMY_CASHIER_STAND_SPOT.z }];
      }
    } else if (ag.phase === 'to_window') {
      moving = true;
      if (advanceAgentAlongPath(ag, speed, dt)) {
        ag.phase = 'idle';
        ag.rotY = -Math.PI / 2;
        this.clearCarryMesh(rig);
        ag.carryingWeapon = null;

        const outcome = deliverFromSupplyRackToArmyCart(
          this.state,
          this.tycoon,
          maxUnitsPerHandoff,
        );
        if (outcome.delivered && outcome.weaponId) {
          ag.handoffCooldown = Math.max(0.24, 0.56 / empStats.speed);
          this.armyCashierActionPulse = 0.3;
          this.spawnWeaponTransferArc(
            outcome.weaponId,
            ag.x,
            0.95,
            ag.z,
            ARMY_ROAD_X,
            1.35,
            ARMY_COUNTER_POS.z,
          );
          soundEngine.playRackPlace();
          if (outcome.completedOrder) {
            if (outcome.xpEarned > 0) {
              awardTycoonXp(this.tycoon, outcome.xpEarned);
            }
            this.armyCashPileCooldown = 0.2;
            soundEngine.playGoldenRewardChime();
            if (outcome.torchIgnited) {
              soundEngine.playHypeTorchIgnite(outcome.torchIgnited);
            }
            if (outcome.triggeredRoyalStreak || outcome.bannerLeveledUp) {
              soundEngine.playRoyalHornFanfare();
              this.emitParticles(ARMY_ROAD_X - 2.55, 2.2, -3.5, 26, true);
            }
            this.emitParticles(ARMY_COUNTER_POS.x, 1.4, ARMY_COUNTER_POS.z, 22, true);
            this.emitParticles(
              ARMY_ROAD_X + 1.4,
              1.55,
              ARMY_COUNTER_POS.z,
              outcome.convoyType === 'royal_chariot' ? 32 : 20,
              true,
            );
            this.spawnFloatingProfitSprite(
              ARMY_CASH_PILE_POS.x,
              2.1,
              ARMY_CASH_PILE_POS.z,
              outcome.payoutGold,
            );
          }
          this.armyDriveThruRig.syncFromState(true, ad, this.elapsed);
          updateCashPileVisual(this.armyDriveThruRig.cashPile, ad.cashPileGold);
          saveGameState(this.state);
          this.emitHudSnapshot();
        }
      }
    }

    if (this.armyCashierActionPulse > 0) {
      this.armyCashierActionPulse = Math.max(0, this.armyCashierActionPulse - dt);
    }
    this.armyCashierVisualRotY = smoothYawAngle(this.armyCashierVisualRotY, ag.rotY, 12.5, dt);

    rig.group.position.set(ag.x, 0, ag.z);
    rig.group.rotation.y = this.armyCashierVisualRotY;
    const armyReach =
      this.armyCashierActionPulse > 0
        ? Math.sin((this.armyCashierActionPulse / 0.3) * Math.PI)
        : 0;
    const handledByGlb = updateCharacterGlbAnimation(
      rig,
      dt,
      moving,
      Math.max(0.76, speed / 1.95),
      !moving && armyReach > 0.2 ? 'pickup' : moving ? 'walk' : 'idle',
    );
    applyUpperBodyPoseLayer(rig, dt, {
      carryWeight: ag.carryingWeapon ? 1 : 0,
      reachWeight: armyReach,
      torsoPitch: moving ? 0.05 : armyReach * 0.14,
      walkCycle: ag.walkCycle,
      elapsed: this.elapsed + 2.1,
      isMoving: moving,
    });
    if (moving) {
      const swing = Math.sin(ag.walkCycle) * 0.45;
      if (!handledByGlb) {
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = ag.carryingWeapon ? -0.58 : -swing * 0.55;
      }
      rig.rightArm.rotation.x = ag.carryingWeapon ? -0.58 : handledByGlb ? 0 : swing * 0.55;
      rig.body.position.y = handledByGlb ? 0.36 : 0.36 + Math.abs(Math.cos(ag.walkCycle)) * 0.04;
      rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0.07, leanAlpha);
      rig.carryMount.rotation.z = Math.sin(ag.walkCycle) * (ag.carryingWeapon ? 0.06 : 0);
    } else {
      if (!handledByGlb) {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = 0;
      }
      rig.rightArm.rotation.x = 0;
      rig.body.position.y = 0.36;
      rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, armyReach * 0.12, leanAlpha);
      rig.carryMount.rotation.z = THREE.MathUtils.lerp(rig.carryMount.rotation.z, 0, leanAlpha);
    }
  }

  private collectCashPileByTreasurer(which: 1 | 2 | 3): number {
    const ad = ensureArmyDriveThruState(this.tycoon);
    const pileGold =
      which === 1
        ? Math.max(0, Math.round(this.tycoon.cashPileGold ?? 0))
        : which === 2
          ? Math.max(0, Math.round(this.tycoon.cashPile2Gold ?? 0))
          : Math.max(0, Math.round(ad.cashPileGold ?? 0));
    if (pileGold <= 0) return 0;

    const pileRig =
      which === 1
        ? this.tycoonRigs.cashPile
        : which === 2
          ? this.tycoonRigs.cashPile2
          : this.armyDriveThruRig.cashPile;
    const originX = pileRig.worldPos.x;
    const originZ = pileRig.worldPos.z;
    if (which === 1) {
      this.tycoon.cashPileGold = 0;
    } else if (which === 2) {
      this.tycoon.cashPile2Gold = 0;
    } else {
      ad.cashPileGold = 0;
    }
    updateCashPileVisual(pileRig, 0);

    // Magnetic gold suction flying into the Treasurer's hands
    this.spawnFlyingGoldCoins(
      originX,
      originZ,
      Math.min(8, Math.max(4, Math.ceil(pileGold / 25))),
      { x: this.treasurerAgent.x, y: 0.96, z: this.treasurerAgent.z },
    );
    this.emitParticles(originX, 0.85, originZ, 12, true);

    const boostedPileGold = Math.round(pileGold * this.adIncomeMultiplier);
    if (which === 1) {
      this.spawnFloatingProfitSprite(originX, 2.05, originZ, boostedPileGold);
    } else if (which === 2) {
      this.spawnFloatingProfitSprite(originX, 2.05, originZ, boostedPileGold);
    } else {
      this.spawnFloatingProfitSprite(ARMY_CASH_PILE_POS.x, 2.05, ARMY_CASH_PILE_POS.z, boostedPileGold);
    }

    this.state.gold += boostedPileGold;
    soundEngine.playCoinPickupRising(0);

    if (!this.hrRoomActive) {
      _vec3.set(originX, 0.85, originZ).project(this.camera);
      const rect = this.renderer.domElement.getBoundingClientRect();
      const screenX = rect.left + ((_vec3.x + 1) * 0.5) * rect.width;
      const screenY = rect.top + ((1 - _vec3.y) * 0.5) * rect.height;
      this.callbacks.onGoldCollected?.(boostedPileGold, screenX, screenY);
    }

    saveGameState(this.state);
    this.emitHudSnapshot();
    return boostedPileGold;
  }

  private updateTreasurer(dt: number, leanAlpha: number) {
    const emp6 = this.tycoon.employees[6];
    if (!emp6?.hired) return;

    const rig = this.world.staffRigs.treasurer;
    const tr = this.treasurerAgent;
    const empStats = getEmployeeDualStats(6, emp6);
    const colStats = getTreasurerCollectionStats(empStats.carryLevel);
    const speed = empStats.moveSpeed;
    const standbySpot: Point2D = { ...TREASURER_IDLE_SPOT };

    if (tr.collectCooldown > 0) {
      tr.collectCooldown = Math.max(0, tr.collectCooldown - dt);
    }

    const pile1Gold = Math.round(this.tycoon.cashPileGold ?? 0);
    const pile2Gold = this.tycoon.builtPads.checkout_counter_2
      ? Math.round(this.tycoon.cashPile2Gold ?? 0)
      : 0;
    const pile3Gold = this.tycoon.builtPads.army_drive_thru
      ? Math.round(ensureArmyDriveThruState(this.tycoon).cashPileGold ?? 0)
      : 0;

    const pile1Pos = this.tycoonRigs.cashPile.worldPos;
    const pile2Pos = this.tycoonRigs.cashPile2.worldPos;
    const pile3Pos = this.armyDriveThruRig.cashPile.worldPos;

    const getPilePos = (which: 1 | 2 | 3) =>
      which === 1 ? pile1Pos : which === 2 ? pile2Pos : pile3Pos;
    const getPileGold = (which: 1 | 2 | 3 | null) =>
      which === 1 ? pile1Gold : which === 2 ? pile2Gold : which === 3 ? pile3Gold : 0;

    const activeObstacles = this.getActiveShopObstacles();
    const buildPath = (fromPt: Point2D, target: Point2D): Point2D[] =>
      buildObstacleAwarePath(fromPt, target, activeObstacles, {
        agentRadius: 0.33,
        hall2Open: Boolean(this.tycoon.builtPads.hall_2_expansion),
        officeUnlocked: this.state.officeUnlocked,
      });

    const pickTargetPile = (stickyTarget?: 1 | 2 | 3 | null): 1 | 2 | 3 | null =>
      pickBestTreasurerCashPile(
        [
          { id: 1, gold: pile1Gold, x: pile1Pos.x, z: pile1Pos.z },
          { id: 2, gold: pile2Gold, x: pile2Pos.x, z: pile2Pos.z },
          { id: 3, gold: pile3Gold, x: pile3Pos.x, z: pile3Pos.z },
        ],
        tr.x,
        tr.z,
        stickyTarget,
      );

    // Magnetic pickup check whenever Treasurer passes within pickupRadius of any cash pile
    if (tr.collectCooldown <= 0) {
      for (const pid of [1, 2, 3] as const) {
        const g = getPileGold(pid);
        const p = getPilePos(pid);
        if (g > 0 && Math.hypot(tr.x - p.x, tr.z - p.z) <= colStats.pickupRadius) {
          this.collectCashPileByTreasurer(pid);
          this.treasurerCollectPulse = 0.3;
          tr.collectCooldown = 0.25 / colStats.suctionRate;
          if (tr.targetPile === pid) tr.targetPile = null;
          break;
        }
      }
    }

    let moving = false;

    if (tr.phase === 'idle') {
      const nextPile = pickTargetPile(null);
      if (nextPile) {
        tr.targetPile = nextPile;
        tr.phase = 'to_pile';
        const targetPos = getPilePos(nextPile);
        tr.waypoints = buildPath({ x: tr.x, z: tr.z }, { x: targetPos.x, z: targetPos.z });
      }
    } else if (tr.phase === 'to_pile') {
      const targetGold = getPileGold(tr.targetPile);
      if (targetGold <= 0) {
        const alt = pickTargetPile(null);
        if (alt) {
          tr.targetPile = alt;
          const targetPos = getPilePos(alt);
          tr.waypoints = buildPath({ x: tr.x, z: tr.z }, { x: targetPos.x, z: targetPos.z });
        } else {
          tr.targetPile = null;
          tr.phase = 'returning';
          tr.waypoints = buildPath({ x: tr.x, z: tr.z }, standbySpot);
        }
      } else {
        moving = true;
        if (advanceAgentAlongPath(tr, speed, dt)) {
          if (tr.targetPile) {
            this.collectCashPileByTreasurer(tr.targetPile);
            this.treasurerCollectPulse = 0.3;
            tr.collectCooldown = 0.25 / colStats.suctionRate;
          }
          const nextPile = pickTargetPile(null);
          if (nextPile) {
            tr.targetPile = nextPile;
            const targetPos = getPilePos(nextPile);
            tr.waypoints = buildPath({ x: tr.x, z: tr.z }, { x: targetPos.x, z: targetPos.z });
          } else {
            tr.targetPile = null;
            tr.phase = 'returning';
            tr.waypoints = buildPath({ x: tr.x, z: tr.z }, standbySpot);
          }
        }
      }
    } else if (tr.phase === 'returning') {
      // Interrupt return walk if a cash pile just filled up (unless still stepping out of HR door)
      const nextPile = tr.x < 7.6 ? pickTargetPile(null) : null;
      if (nextPile) {
        tr.targetPile = nextPile;
        tr.phase = 'to_pile';
        const targetPos = getPilePos(nextPile);
        tr.waypoints = buildPath({ x: tr.x, z: tr.z }, { x: targetPos.x, z: targetPos.z });
        moving = true;
      } else {
        moving = true;
        if (advanceAgentAlongPath(tr, speed, dt)) {
          tr.phase = 'idle';
          tr.targetPile = null;
          tr.rotY = Math.PI * 0.85;
        }
      }
    }

    if (moving) {
      const safe = clampAgentCircleAgainstObstacles(tr.x, tr.z, 0.31, activeObstacles);
      tr.x = safe.x;
      tr.z = safe.z;
    }

    if (this.treasurerCollectPulse > 0) {
      this.treasurerCollectPulse = Math.max(0, this.treasurerCollectPulse - dt);
    }
    const prevTrYaw = this.treasurerVisualRotY;
    this.treasurerVisualRotY = smoothYawAngle(prevTrYaw, tr.rotY, 12.5, dt);
    let trYawDelta = this.treasurerVisualRotY - prevTrYaw;
    while (trYawDelta > Math.PI) trYawDelta -= Math.PI * 2;
    while (trYawDelta < -Math.PI) trYawDelta += Math.PI * 2;
    const trTurnBank = Math.max(
      -0.11,
      Math.min(0.11, (trYawDelta / Math.max(0.016, dt)) * 0.022),
    );
    const trCollectReach =
      this.treasurerCollectPulse > 0
        ? Math.sin((this.treasurerCollectPulse / 0.3) * Math.PI) * 0.85
        : 0;

    rig.group.position.set(tr.x, 0, tr.z);
    rig.group.rotation.y = this.treasurerVisualRotY;
    const treasurerGlb = updateCharacterGlbAnimation(
      rig,
      dt,
      moving,
      Math.max(0.76, speed / 1.95),
      !moving && trCollectReach > 0.2 ? 'pickup' : moving ? 'walk' : 'idle',
    );

    applyUpperBodyPoseLayer(rig, dt, {
      reachWeight: trCollectReach,
      torsoPitch: moving ? 0.05 : trCollectReach * 0.14,
      torsoRoll: moving ? -trTurnBank : 0,
      walkCycle: tr.walkCycle,
      elapsed: this.elapsed + 3.1,
      isMoving: moving,
    });

    if (moving) {
      const swing = Math.sin(tr.walkCycle) * 0.45;
      if (!treasurerGlb) {
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = -swing * 0.55;
        rig.rightArm.rotation.x = swing * 0.55;
      }
      rig.body.position.y = treasurerGlb ? 0.36 : 0.36 + Math.abs(Math.cos(tr.walkCycle)) * 0.04;
      rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0.07, leanAlpha);
      rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, 0, leanAlpha);

      const stepIdx = Math.floor(tr.walkCycle / Math.PI);
      if (stepIdx > tr.stepIdx) {
        this.emitDustPuff(tr.x, tr.z);
      }
      tr.stepIdx = stepIdx;
    } else {
      if (!treasurerGlb) {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = Math.sin(this.elapsed * 2.1) * 0.04;
        rig.rightArm.rotation.x = -Math.sin(this.elapsed * 2.1) * 0.04;
      }
      rig.body.position.y = 0.36 + Math.sin(this.elapsed * 2.3) * 0.015;
      rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, trCollectReach * 0.1, leanAlpha);
      rig.body.rotation.y = Math.sin(this.elapsed * 0.85) * 0.14;
    }
  }

  private handleCraftFinished(completed: WeaponId[]) {
    const t = STRINGS[this.state.language];
    const doneId = completed[completed.length - 1];
    const msg = t.craftedReadyToast(t.weapons[doneId].name);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'craft');
    soundEngine.playCraftComplete();
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  private updateAtmosphereAndForge(dt: number) {
    this.elapsed += dt;

    // Smooth double entrance door animation
    const targetDoor = this.state.shopOpen ? 1 : 0;
    if (Math.abs(this.doorOpenAmount - targetDoor) > 0.001) {
      const dir = targetDoor > this.doorOpenAmount ? 1 : -1;
      const nextDoor = this.doorOpenAmount + dir * 1.6 * dt;
      this.doorOpenAmount = dir > 0 ? Math.min(1, nextDoor) : Math.max(0, nextDoor);
      this.world.doorLeftPivot.rotation.y = this.doorOpenAmount * 1.42;
      this.world.doorRightPivot.rotation.y = -this.doorOpenAmount * 1.42;
    }

    const lightCfg = this.currentLightCfg;
    for (let i = 0; i < this.world.torchLights.length; i++) {
      this.world.torchLights[i].intensity = computeForgeFlickerIntensity(
        lightCfg.torchBaseIntensity,
        this.elapsed,
        1.1 + i * 2.1,
      );
      this.world.torchFlames[i].scale.y = 0.92 + Math.sin(this.elapsed * 11 + i) * 0.14;
    }
  }

  private updateCameraFraming(dt: number) {
    // FIXED ISOMETRIC FOLLOW CAMERA (locked zoom & rotation, clamped neatly inside active arena bounds)
    const inGrandMarket = this.isInGrandMarket();
    let clamped: { x: number; z: number };

    if (inGrandMarket && this.grandMarketCinematic.isActive()) {
      const gmWorld = ensureGrandMarketWorldState(this.tycoon);
      const localPlayer = {
        x: this.playerX - GRAND_MARKET_ORIGIN.x,
        z: this.playerZ - GRAND_MARKET_ORIGIN.z,
      };
      const stepRes = this.grandMarketCinematic.step(dt, localPlayer, gmWorld);
      clamped = {
        x: GRAND_MARKET_ORIGIN.x + stepRes.cameraTargetLocal.x,
        z: GRAND_MARKET_ORIGIN.z + stepRes.cameraTargetLocal.z,
      };
      if (stepRes.finishedNow) {
        this.grandMarketArena?.syncModularShops(gmWorld);
        saveGameState(this.state);
        this.emitHudSnapshot();
      }
    } else if (inGrandMarket) {
      clamped = {
        x: THREE.MathUtils.clamp(
          this.playerX,
          GRAND_MARKET_ORIGIN.x - 9.5,
          GRAND_MARKET_ORIGIN.x + 9.5,
        ),
        z: THREE.MathUtils.clamp(
          this.playerZ,
          GRAND_MARKET_ORIGIN.z - 8.0,
          GRAND_MARKET_ORIGIN.z + 8.5,
        ),
      };
    } else if (!inGrandMarket && this.royalPortalTransition.isActive()) {
      clamped = {
        x: GRAND_MARKET_GATE_POS.x,
        z: GRAND_MARKET_GATE_POS.z + 0.65,
      };
    } else {
      clamped = clampCameraTargetToShopBounds(this.playerX, this.playerZ, {
        hall2Open: Boolean(this.tycoon?.builtPads.hall_2_expansion),
        armyDriveThruOpen: Boolean(this.tycoon?.builtPads.army_drive_thru),
      });
    }

    const followRate =
      (inGrandMarket && this.grandMarketCinematic.isActive()) ||
      (!inGrandMarket && this.royalPortalTransition.isActive())
        ? 11
        : SHOP_LAYOUT.camera.followSmoothRate;
    const followAlpha = 1 - Math.exp(-followRate * dt);
    this.controls.target.x = THREE.MathUtils.lerp(this.controls.target.x, clamped.x, followAlpha);
    this.controls.target.y = THREE.MathUtils.lerp(this.controls.target.y, PLAYER_EYE_Y, followAlpha);
    this.controls.target.z = THREE.MathUtils.lerp(this.controls.target.z, clamped.z, followAlpha);
    this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);
    this.camera.lookAt(this.controls.target);

    // Keep directional sun shadow frustum tracking active wing, Royal Portal Plaza, or Grand Market arena
    const basePos = this.currentLightCfg.key.position;
    const defaultTargetX = WORKSHOP_SHADOW_FRUSTUM.target[0];
    const desiredShadowX = inGrandMarket
      ? this.controls.target.x
      : Math.max(-9.0, Math.min(22.5, this.controls.target.x));
    this.keyLight.target.position.x = THREE.MathUtils.lerp(
      this.keyLight.target.position.x,
      desiredShadowX,
      followAlpha,
    );
    this.keyLight.position.x = basePos[0] + (this.keyLight.target.position.x - defaultTargetX);

    if (this.camera.zoom !== 1.0) {
      this.camera.zoom = 1.0;
      this.camera.updateProjectionMatrix();
    }
    this.cameraResetting = false;
  }

  private emitHudSnapshot() {
    const maxPerWeapon = this.tycoon
      ? getRackCapacityForWeapon(this.tycoon, 'woodenSword')
      : getDisplaySlotsPerWeapon(this.state);
    const builtLines = getBuiltWeaponLines(this.tycoon);
    const totalStock =
      builtLines.length > 0
        ? builtLines.reduce((sum, w) => sum + (this.state.inventory[w] ?? 0), 0)
        : (this.state.inventory.woodenSword ?? 0);
    const maxTotalStock =
      builtLines.length > 0 && this.tycoon
        ? builtLines.reduce((sum, w) => sum + getRackCapacityForWeapon(this.tycoon, w), 0)
        : maxPerWeapon;
    const front1 = this.getFrontCheckoutCustomer(1);
    const front2 = this.getFrontCheckoutCustomer(2);
    const front =
      front2 && front2.agent.phase === 'paying'
        ? front2
        : front1 && front1.agent.phase === 'paying'
          ? front1
          : front1 ?? front2;
    const waitingQueueCount = this.customers.filter(
      (c) =>
        !c.agent.despawned &&
        (c.agent.phase === 'waiting_checkout' ||
          c.agent.phase === 'paying' ||
          c.agent.phase === 'waiting_golden_decision'),
    ).length;

    const checkoutProgress =
      front && front.agent.phase === 'paying'
        ? {
            active: true,
            progress: front.agent.phaseTimer,
            duration: front.agent.phaseDuration,
            byCashier: this.state.staff.cashier.hired,
            weaponId: front.agent.carryingWeapon,
          }
        : {
            active: false,
            progress: 0,
            duration: getEffectiveCheckoutDuration(this.state, this.state.staff.cashier.hired),
            byCashier: this.state.staff.cashier.hired,
            weaponId: front?.agent.carryingWeapon ?? null,
          };

    const totalSalaryPerCycle = getTotalSalaryPerCycle(this.state);
    const smith0 = this.state.blacksmiths[0];
    const factoriesMap = this.tycoon ? ensureTycoonFactoriesMap(this.tycoon) : null;
    const totalReadyCount = factoriesMap
      ? TYCOON_WEAPON_ORDER.reduce(
          (sum, w) => sum + (factoriesMap[w].built ? factoriesMap[w].readyCount : 0),
          0,
        )
      : 0;

    this.callbacks.onHudUpdate({
      shopTier: this.state.shopTier,
      shopLevel: getShopLevel(this.state),
      shopOpen: this.state.shopOpen,
      doorOpenAmount: Number(this.doorOpenAmount.toFixed(2)),
      tier2Eligibility: getTier2UpgradeEligibility(this.state),
      tier3Eligibility: getTier3UpgradeEligibility(this.state),
      gold: this.state.gold,
      totalRevenue: this.state.totalRevenue,
      totalProfit: this.state.totalProfit,
      totalCraftSpent: this.state.totalCraftSpent,
      totalSalariesPaid: this.state.totalSalariesPaid,
      customersServed: this.state.customersServed,
      weaponsSoldCount: this.state.weaponsSoldCount,
      customersLeftWithoutBuying: this.state.customersLeftWithoutBuying ?? 0,
      regularSalesRevenue: this.state.regularSalesRevenue ?? 0,
      goldenSalesRevenue: this.state.goldenSalesRevenue ?? 0,
      soldByWeapon: { ...(this.state.soldByWeapon ?? createZeroWeaponMap(0)) },
      topSellingWeapon: getTopSellingWeapon(this.state),
      inventory: { ...this.state.inventory },
      readyBuffer: { ...this.state.readyBuffer },
      orderReadyBuffer: this.state.orderReadyBuffer.map((e) => ({ ...e })),
      productLevels: { ...this.state.productLevels },
      totalReadyCount,
      playerCarrying: this.playerCarrying,
      playerCarryingOrderId: this.playerCarryingOrderId,
      playerCarryStack: [...this.playerCarryStack],
      playerCarryCapacity: getPlayerCarryCapacity(this.tycoon?.playerCarryLevel ?? 1),
      tycoon: this.tycoon
        ? {
            ...this.tycoon,
            builtPads: { ...this.tycoon.builtPads },
            factory: { ...this.tycoon.factory },
            factories: factoriesMap
              ? ({
                  woodenSword: { ...factoriesMap.woodenSword },
                  ironSword: { ...factoriesMap.ironSword },
                  knightShield: { ...factoriesMap.knightShield },
                  battleAxe: { ...factoriesMap.battleAxe },
                  royalBow: { ...factoriesMap.royalBow },
                  arcaneStaff: { ...factoriesMap.arcaneStaff },
                })
              : undefined,
            employees: {
              1: { ...this.tycoon.employees[1] },
              2: { ...this.tycoon.employees[2] },
              3: { ...this.tycoon.employees[3] },
              4: { ...this.tycoon.employees[4] },
              5: { ...this.tycoon.employees[5] },
              6: { ...this.tycoon.employees[6] },
              7: { ...this.tycoon.employees[7] },
              8: { ...this.tycoon.employees[8] },
            },
            armyDriveThru: {
              ...ensureArmyDriveThruState(this.tycoon),
              supplyStock: [...ensureArmyDriveThruState(this.tycoon).supplyStock],
              carts: ensureArmyDriveThruState(this.tycoon).carts.map((c) => ({ ...c })),
            },
            extraShelves: {
              hall1: {
                level: ensureExtraDisplayShelvesState(this.tycoon).hall1.level,
                stock: [...ensureExtraDisplayShelvesState(this.tycoon).hall1.stock],
              },
              hall2: {
                level: ensureExtraDisplayShelvesState(this.tycoon).hall2.level,
                stock: [...ensureExtraDisplayShelvesState(this.tycoon).hall2.stock],
              },
            },
            xpGrantedFlags: { ...this.tycoon.xpGrantedFlags },
            rackLevels: { ...ensureTycoonRackLevelsMap(this.tycoon) },
            sandboxBoostBackup: this.tycoon.sandboxBoostBackup
              ? { ...this.tycoon.sandboxBoostBackup }
              : undefined,
            stage2PlayerPos: this.tycoon.stage2PlayerPos
              ? { ...this.tycoon.stage2PlayerPos }
              : undefined,
            grandMarket: cloneGrandMarketWorldState(ensureGrandMarketWorldState(this.tycoon)),
          }
        : undefined,
      maxPerWeapon,
      totalStock,
      maxTotalStock,
      upgrades: { ...this.state.upgrades },
      registerLevel: this.state.registerLevel,
      officeUnlocked: this.state.officeUnlocked,
      staff: {
        cashier: { ...this.state.staff.cashier },
        producer: { ...this.state.staff.producer },
        stocker: { ...this.state.staff.stocker },
      },
      blacksmiths: [
        { ...this.state.blacksmiths[0], craftQueue: [...this.state.blacksmiths[0].craftQueue], craftQueueOrderIds: [...(this.state.blacksmiths[0].craftQueueOrderIds ?? [])], activeCraft: this.state.blacksmiths[0].activeCraft ? { ...this.state.blacksmiths[0].activeCraft } : null },
        { ...this.state.blacksmiths[1], craftQueue: [...this.state.blacksmiths[1].craftQueue], craftQueueOrderIds: [...(this.state.blacksmiths[1].craftQueueOrderIds ?? [])], activeCraft: this.state.blacksmiths[1].activeCraft ? { ...this.state.blacksmiths[1].activeCraft } : null },
        { ...this.state.blacksmiths[2], craftQueue: [...this.state.blacksmiths[2].craftQueue], craftQueueOrderIds: [...(this.state.blacksmiths[2].craftQueueOrderIds ?? [])], activeCraft: this.state.blacksmiths[2].activeCraft ? { ...this.state.blacksmiths[2].activeCraft } : null },
      ],
      totalSalaryPerCycle,
      salaryCycleProgress:
        totalSalaryPerCycle > 0 ? Math.min(1, this.salaryTimer / SALARY_CYCLE_SECONDS) : 0,
      activeCraft: smith0.activeCraft ? { ...smith0.activeCraft } : null,
      craftQueue: [...smith0.craftQueue],
      activeCustomerCount: this.customers.length,
      waitingQueueCount,
      checkoutProgress,
      nearbyZone: this.nearbyZone ? { ...this.nearbyZone } : null,
      lastEventText: this.lastEventText,
      grandMarketCinematicActive: this.grandMarketCinematic.isActive(),
      activeOrders: this.state.activeOrders.map((o) => ({
        ...o,
        items: o.items.map((it) => ({ ...it })),
      })),
      boardOrders: this.state.boardOrders.map((o) => ({
        ...o,
        items: o.items.map((it) => ({ ...it })),
      })),
      goldenOffer: this.getActiveGoldenOffer(),
      incomingSpecialOffer: this.incomingSpecialOffer
        ? {
            ...this.incomingSpecialOffer,
            items: this.incomingSpecialOffer.items.map((it) => ({ ...it })),
          }
        : null,
    });
  }

  private tick = () => {
    if (this.disposed) return;

    const nowMs = performance.now();
    if (!this.isSoftwareGl) {
      this.framePacer.recordRafSample(nowMs);
      if (!this.framePacer.shouldRender(nowMs)) {
        this.scheduleNextFrame();
        return;
      }
    }

    const rawDt = Math.max(0.001, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;
    const totalDt = Math.min(rawDt, 2.0);

    const fxDt = Math.min(totalDt, 0.08);
    this.updateAtmosphereAndForge(Math.min(totalDt, 0.05));
    this.updateParticles(fxDt);
    this.factoryVfx.update(fxDt);
    this.tycoonRigs.unifiedCounters[1].tickSlotAnimations(fxDt);
    this.tycoonRigs.unifiedCounters[2].tickSlotAnimations(fxDt);
    const inStage1ForPortal = !this.isInGrandMarket();
    const portalProx = inStage1ForPortal
      ? computeRoyalPortalProximity(this.playerX, this.playerZ).proximity01
      : 0;
    const portalSnap = this.royalPortalTransition.isActive()
      ? this.royalPortalTransition.step(fxDt)
      : this.royalPortalTransition.getSnapshot();
    this.emitPortalTransitionVisual(portalSnap);
    this.grandMarketGate?.update(fxDt, this.elapsed, portalProx, portalSnap.surgeBoost01);

    if (
      inStage1ForPortal &&
      this.tycoon.world1Stage1Completed &&
      (portalProx > 0.32 || portalSnap.active)
    ) {
      this.portalParticleCooldown -= fxDt;
      if (this.portalParticleCooldown <= 0) {
        this.portalParticleCooldown = portalSnap.active ? 0.09 : 0.22;
        const count = portalSnap.active ? 7 : 3;
        this.emitParticles(this.playerX, 1.15, this.playerZ, count, true);
        if (portalSnap.active) {
          this.emitParticles(
            ROYAL_PORTAL_ACTIVATION_CENTER.x,
            2.4,
            ROYAL_PORTAL_ACTIVATION_CENTER.z,
            6,
            true,
          );
        }
      }
    }
    if (this.isInGrandMarket()) {
      this.grandMarketArena?.update(fxDt, this.elapsed);
    }

    if (this.screenState === 'playing') {
      let remaining = totalDt;
      while (remaining > 0.0001) {
        const step = Math.min(remaining, 0.05);
        remaining -= step;

        this.updatePlayer(step);
        this.updateTycoonFactory(step);
        this.updateCustomers(step);
        this.updateStaff(step);
        if (this.tycoon.world1Stage1Completed && this.tycoon.grandMarket) {
          tickGrandMarketShops(this.tycoon.grandMarket, step);
        }
      }

      this.hudSyncAccumulator += totalDt;
      if (this.hudSyncAccumulator >= 0.1) {
        this.hudSyncAccumulator = 0;
        this.tycoon.lastActiveTimestampMs = Date.now();
        this.checkStage1CompletionAndSyncGate(true);
        this.refreshNearbyZone();
        this.emitHudSnapshot();
      }
    }

    tickWorld1AnimatedProps(totalDt, this.elapsed);

    this.updateCameraFraming(totalDt);
    this.renderActiveView(Math.min(totalDt, 0.05));
    this.scheduleNextFrame();
  };

  private renderActiveView(dt: number) {
    if (this.worldMapActive && this.worldMapStage) {
      const width = Math.max(this.container.clientWidth, 320);
      const height = Math.max(this.container.clientHeight, 240);

      this.worldMapStage.update(dt, width, height);

      // Isolate World Map 2.5D diorama lighting & sky from main shop world (single WebGL context)
      this.savedShopBackground = this.scene.background;
      this.savedShopFog = this.scene.fog;
      const prevHemi = this.hemiLight.visible;
      const prevKey = this.keyLight.visible;
      const prevFill = this.fillLight.visible;
      const prevRim = this.rimLight.visible;

      this.scene.background = this.worldMapStage.background;
      this.scene.fog = null;
      this.hemiLight.visible = false;
      this.keyLight.visible = false;
      this.fillLight.visible = false;
      this.rimLight.visible = false;

      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.setClearColor(this.worldMapStage.background, 1);
      this.renderer.render(this.scene, this.worldMapStage.camera);

      this.scene.background = this.savedShopBackground;
      this.scene.fog = this.savedShopFog;
      this.hemiLight.visible = prevHemi;
      this.keyLight.visible = prevKey;
      this.fillLight.visible = prevFill;
      this.rimLight.visible = prevRim;
      return;
    }

    if (this.hrRoomActive && this.hrStage) {
      const width = Math.max(this.container.clientWidth, 320);
      const height = Math.max(this.container.clientHeight, 240);
      const vpY = Math.floor(height * 0.6);
      const vpH = Math.max(120, height - vpY);

      this.hrStage.update(dt, width, vpH);

      // Temporarily isolate HR Stage lighting & backdrop from the main shop world (single WebGL context)
      this.savedShopBackground = this.scene.background;
      this.savedShopFog = this.scene.fog;
      const prevHemi = this.hemiLight.visible;
      const prevKey = this.keyLight.visible;
      const prevFill = this.fillLight.visible;
      const prevRim = this.rimLight.visible;

      this.scene.background = this.hrStageBackground;
      this.scene.fog = null;
      this.hemiLight.visible = false;
      this.keyLight.visible = false;
      this.fillLight.visible = false;
      this.rimLight.visible = false;

      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.setClearColor(this.hrStageBackground, 1);
      this.renderer.clear();

      this.renderer.setScissorTest(true);
      this.renderer.setViewport(0, vpY, width, vpH);
      this.renderer.setScissor(0, vpY, width, vpH);
      this.renderer.render(this.scene, this.hrStage.camera);

      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);

      this.scene.background = this.savedShopBackground;
      this.scene.fog = this.savedShopFog;
      this.hemiLight.visible = prevHemi;
      this.keyLight.visible = prevKey;
      this.fillLight.visible = prevFill;
      this.rimLight.visible = prevRim;
      return;
    }

    this.renderer.render(this.scene, this.camera);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const intervalMs = this.framePacer.getSoftwareIntervalMs(this.screenState === 'playing');
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, intervalMs);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, intervalMs);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    delete (window as unknown as { __armoryDebug?: unknown }).__armoryDebug;
    delete (window as unknown as { __armoryDebugSpawnGolden?: unknown }).__armoryDebugSpawnGolden;
    delete (window as unknown as { __armoryDebugSpawnSpecial?: unknown }).__armoryDebugSpawnSpecial;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearHeldInputs);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    for (const c of this.customers) {
      c.rig.badgeTexture.dispose();
    }
    disposeSharedWeaponCloudTextures();
    this.clearStaffGreetingBubbles();
    this.staffGreetingBubbleTex?.dispose();
    this.staffGreetingBubbleTex = null;
    this.factoryVfx?.dispose();
    this.hrStage?.dispose();
    this.grandMarketGate?.dispose();
    this.unloadGrandMarketArena();
    this.unloadWorldMapStage();
    this.controls.dispose();
    disposeShopTextures(this.textures);
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!mesh.userData?.sharedAssetTemplate) {
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        } else if (mesh.userData?.ownsClonedMaterial) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
