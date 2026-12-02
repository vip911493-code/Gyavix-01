export type GravityDir = 'down' | 'up' | 'left' | 'right';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'victory' | 'failed';

export type CameraMode = 'world' | 'roll';

export type TouchControlsMode = 'auto' | 'always' | 'off';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export type PlatformStyle = 'island' | 'bridge' | 'tower' | 'safe-pad' | 'puzzle-arch';

export type PlatformKind =
  | 'floor'
  | 'wall'
  | 'ceiling'
  | 'floating'
  | 'moving'
  | 'rotating'
  | 'timed'
  | 'vanish'
  | 'falling'
  | 'divider';

export interface PlatformDef {
  id: string;
  pos: Vec3Tuple;
  size: Vec3Tuple;
  kind: PlatformKind;
  style?: PlatformStyle;
  hasIslandBase?: boolean;
  accentColor?: number;
  moveAxis?: 'x' | 'y' | 'z';
  moveAmplitude?: number;
  moveSpeed?: number;
  movePhase?: number;
  rotSpeed?: number;
  rotPhase?: number;
  timedOnDuration?: number;
  timedOffDuration?: number;
  timedPhase?: number;
  vanishDelay?: number;
  respawnDelay?: number;
  invisible?: boolean;
}

export type HazardKind =
  | 'spikes'
  | 'laser'
  | 'crusher'
  | 'rotating-laser'
  | 'spinner'
  | 'electric-floor';

export interface HazardDef {
  id: string;
  kind: HazardKind;
  pos: Vec3Tuple;
  size: Vec3Tuple;
  normalDir?: GravityDir;
  moveAxis?: 'x' | 'y' | 'z';
  moveAmplitude?: number;
  moveSpeed?: number;
  movePhase?: number;
  rotSpeed?: number;
  rotPhase?: number;
  beamLength?: number;
  pulsePeriod?: number;
  pulseDuty?: number;
}

export interface CrystalDef {
  id: string;
  pos: Vec3Tuple;
  value?: number;
}

export interface CoinDef {
  id: string;
  pos: Vec3Tuple;
  value?: number;
}

export interface CheckpointDef {
  id: string;
  pos: Vec3Tuple;
  gravity: GravityDir;
}

export interface PuzzleSwitchDef {
  id: string;
  kind: 'pressure' | 'gravity';
  pos: Vec3Tuple;
  normalDir: GravityDir;
  requiredGravity?: GravityDir;
  latch?: boolean;
  accentColor?: number;
}

export interface LockedDoorDef {
  id: string;
  pos: Vec3Tuple;
  size: Vec3Tuple;
  requiredSwitchIds: string[];
  requiredCrystals?: number;
  accentColor?: number;
}

export interface TutorialCueDef {
  id: string;
  pos: Vec3Tuple;
  title: string;
  subtitle: string;
  arrowDir?: GravityDir;
  triggerRadius?: number;
}

export interface LevelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface LevelDef {
  id: string;
  number: number;
  name: string;
  subtitle: string;
  objective: string;
  isTutorial: boolean;
  difficulty: 'Training' | 'Standard' | 'Expert';
  parTime: number;
  spawnPos: Vec3Tuple;
  initialGravity: GravityDir;
  bounds: LevelBounds;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  crystals: CrystalDef[];
  coins?: CoinDef[];
  checkpoints: CheckpointDef[];
  switches?: PuzzleSwitchDef[];
  doors?: LockedDoorDef[];
  portalUnlockSwitches?: string[];
  portalRequiredCrystals?: number;
  cues: TutorialCueDef[];
  portalPos: Vec3Tuple;
  portalGravity?: GravityDir;
  portalUnlockOnBossDefeat?: boolean;
  atmosphere?: 'standard' | 'dark-dimension' | 'legendary';
  timeLimit?: number;
  boss?: BossDef;
}

export type BossId =
  | 'boss-valkyrie'
  | 'boss-hydra'
  | 'boss-singularity'
  | 'boss-omega-core'
  | 'boss-void-warden'
  | 'boss-aetherion';

export interface BossResonanceNodeDef {
  id: string;
  pos: Vec3Tuple;
  normalDir: GravityDir;
  damage: number;
}

export interface BossDef {
  id: BossId;
  number: number;
  name: string;
  title: string;
  description: string;
  difficulty: 'Guardian' | 'Overlord' | 'Apex';
  maxHp: number;
  accentHex: number;
  secondaryHex: number;
  rewardCoins: number;
  rewardCrystals: number;
  firstClearBonusCoins: number;
  unlockRequirementText: string;
  requiredSectorNumber?: number;
  requiredBossId?: BossId;
  homePos: Vec3Tuple;
  nodes: BossResonanceNodeDef[];
}

export type PowerId = 'blast' | 'shield' | 'freeze' | 'dash';

export interface PowerDef {
  id: PowerId;
  name: string;
  shortLabel: string;
  keyHint: string;
  description: string;
  cooldown: number;
  duration: number;
  accentHex: string;
  unlockCoins: number;
  unlockMilestoneText: string;
}

export interface PowerHudSlot {
  id: PowerId;
  unlocked: boolean;
  cooldownRemaining: number;
  cooldownTotal: number;
  activeRemaining: number;
  activeTotal: number;
}

export interface BossHudSnapshot {
  id: BossId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  introActive: boolean;
  introRemaining: number;
  warningLabel: string | null;
  defeated: boolean;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number;
  musicVolume: number;
  graphicsQuality: GraphicsQuality;
  cameraMode: CameraMode;
  touchControls: TouchControlsMode;
  joystickSensitivity: number;
  autoFullscreen: boolean;
  preferLandscape: boolean;
}

export interface LevelStat {
  completed: boolean;
  bestScore: number;
  bestCrystals: number;
  bestTime: number;
  stars: number;
}

export type CharacterSkinId =
  | 'vanguard'
  | 'spectre'
  | 'solaris'
  | 'crimson-valkyrie'
  | 'emerald-warden'
  | 'nova-archon';

export type ArmorSetId =
  | 'standard-mk1'
  | 'titan-heavy'
  | 'aero-wing'
  | 'chrono-sentinel';

export type EnergyEffectId =
  | 'cryo-cyan'
  | 'hyper-violet'
  | 'solar-flare'
  | 'emerald-pulse'
  | 'supernova-rose';

export type ColorFinishId =
  | 'skin-default'
  | 'arctic-white'
  | 'obsidian-carbon'
  | 'cobalt-alloy'
  | 'molten-gold'
  | 'crimson-anodized'
  | 'cyber-teal';

export type AccentFinishId =
  | 'effect-default'
  | 'cyan-surge'
  | 'amber-flare'
  | 'violet-plasma'
  | 'emerald-ion'
  | 'crimson-nova';

export interface PlayerAppearance {
  skinId: CharacterSkinId;
  armorId: ArmorSetId;
  effectId: EnergyEffectId;
  primaryColorId: ColorFinishId;
  accentColorId: AccentFinishId;
}

export type ShopCategory = 'skins' | 'armor' | 'effects' | 'colors' | 'powers';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  description: string;
  priceCoins: number;
  priceCrystals?: number;
  swatchHex: string;
  secondaryHex?: string;
  tier: 'Standard' | 'Rare' | 'Epic' | 'Apex';
  skinId?: CharacterSkinId;
  armorId?: ArmorSetId;
  effectId?: EnergyEffectId;
  primaryColorId?: ColorFinishId;
  accentColorId?: AccentFinishId;
  powerId?: PowerId;
}

export interface DailyRewardTier {
  day: number;
  title: string;
  coins: number;
  crystals: number;
  isMilestone?: boolean;
}

export interface DailyRewardState {
  currentDay: number;
  lastClaimDate: string | null;
  claimedDaysInCycle: number[];
  totalClaims: number;
}

export type AchievementIconId =
  | 'trophy'
  | 'coins'
  | 'layers'
  | 'skull'
  | 'compass'
  | 'gem'
  | 'shield'
  | 'star'
  | 'bag';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: AchievementIconId;
  rewardCoins: number;
  rewardCrystals: number;
  metric:
    | 'sectorsCompleted'
    | 'coinsEarned'
    | 'coinsCollected'
    | 'crystalsCollected'
    | 'bossesDefeated'
    | 'gravityDirsMastered'
    | 'totalStars'
    | 'zeroDeathClears'
    | 'gravityShifts'
    | 'shopItemsOwned'
    | 'dailyClaims';
  target: number;
}

export interface PlayerLifetimeStats {
  totalCoinsCollected: number;
  totalCoinsEarned: number;
  totalCrystalsCollected: number;
  totalGravityShifts: number;
  zeroDeathClears: number;
  usedGravityDirs: GravityDir[];
}

export interface BossStat {
  defeated: boolean;
  bestTime: number;
  bestScore: number;
  victories: number;
}

export interface SaveData {
  coins: number;
  crystals: number;
  highestUnlocked: number;
  levelStats: Record<string, LevelStat>;
  bossStats: Record<string, BossStat>;
  defeatedBossIds: string[];
  unlockedPowers: PowerId[];
  settings: GameSettings;
  ownedItemIds: string[];
  equipped: PlayerAppearance;
  dailyRewards: DailyRewardState;
  claimedAchievements: string[];
  claimedClearBonuses: string[];
  claimedStarRewards: Record<string, number>;
  claimedCoinIds: string[];
  claimedCrystalIds: string[];
  stats: PlayerLifetimeStats;
}

export interface HudSnapshot {
  levelId: string;
  levelNumber: number;
  levelName: string;
  objective: string;
  score: number;
  crystalsCollected: number;
  totalCrystals: number;
  coinsCollected: number;
  totalCoins: number;
  sessionCoinsEarned: number;
  gravity: GravityDir;
  elapsedTime: number;
  timeRemaining?: number | null;
  deaths: number;
  shields: number;
  maxShields: number;
  switchesActive: number;
  totalSwitches: number;
  portalLocked: boolean;
  portalStatusNote: string | null;
  activeCueTitle: string | null;
  activeCueSubtitle: string | null;
  boss: BossHudSnapshot | null;
  powers: PowerHudSlot[];
  shieldActive: boolean;
  timeFrozen: boolean;
}

export interface VictorySummary {
  levelId: string;
  levelNumber: number;
  levelName: string;
  isBoss?: boolean;
  isBossArena?: boolean;
  isMidMilestone?: boolean;
  isCampaignFinale?: boolean;
  bossId?: BossId;
  bossName?: string;
  crystalsCollected: number;
  totalCrystals: number;
  collectedCrystalIds: string[];
  coinsCollected: number;
  totalCoins: number;
  collectedCoinIds: string[];
  gravityShiftsUsed: number;
  usedGravityDirs: GravityDir[];
  elapsedTime: number;
  deaths: number;
  baseScore: number;
  crystalBonus: number;
  timeBonus: number;
  noDeathBonus: number;
  totalScore: number;
  coinsEarned: number;
  crystalsEarned: number;
  firstClearBonusCoins: number;
  collectibleCoinsEarned: number;
  completionCoinsEarned: number;
  duplicateRewardsPrevented: boolean;
  newlyUnlockedAchievements: number;
  newlyUnlockedPowers: PowerId[];
  stars: number;
  isNewBest: boolean;
}

export interface FailSummary {
  levelId: string;
  levelNumber: number;
  levelName: string;
  isBoss?: boolean;
  bossName?: string;
  bossHpRemainingPct?: number;
  crystalsCollected: number;
  totalCrystals: number;
  elapsedTime: number;
  score: number;
  reason: string;
}
