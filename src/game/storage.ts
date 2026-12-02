import { DEFAULT_APPEARANCE, DEFAULT_OWNED_ITEM_IDS, DEFAULT_UNLOCKED_POWERS, reconcileUnlockedPowers } from './economy';
import { LEVELS } from './levels';
import { BossStat, GameSettings, GravityDir, LevelStat, PowerId, SaveData } from './types';

const STORAGE_KEY = 'gravity_master_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  sfxVolume: 0.85,
  musicVolume: 0.45,
  graphicsQuality: 'high',
  cameraMode: 'world',
  touchControls: 'auto',
  joystickSensitivity: 1.0,
  autoFullscreen: true,
  preferLandscape: true,
};

export const DEFAULT_SAVE: SaveData = {
  coins: 120,
  crystals: 2,
  highestUnlocked: 1,
  levelStats: {},
  bossStats: {},
  defeatedBossIds: [],
  unlockedPowers: [...DEFAULT_UNLOCKED_POWERS],
  settings: { ...DEFAULT_SETTINGS },
  ownedItemIds: [...DEFAULT_OWNED_ITEM_IDS],
  equipped: { ...DEFAULT_APPEARANCE },
  dailyRewards: {
    currentDay: 1,
    lastClaimDate: null,
    claimedDaysInCycle: [],
    totalClaims: 0,
  },
  claimedAchievements: [],
  claimedClearBonuses: [],
  claimedStarRewards: {},
  claimedCoinIds: [],
  claimedCrystalIds: [],
  stats: {
    totalCoinsCollected: 0,
    totalCoinsEarned: 120,
    totalCrystalsCollected: 0,
    totalGravityShifts: 0,
    zeroDeathClears: 0,
    usedGravityDirs: [],
  },
};

function clamp01(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function uniqueStringArray(val: unknown, defaults: string[] = []): string[] {
  const arr = Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string') : [];
  return Array.from(new Set([...defaults, ...arr]));
}

export function computeHighestUnlocked(
  levelStats: Record<string, LevelStat>,
  storedHighest?: number,
): number {
  let highest =
    typeof storedHighest === 'number' && storedHighest >= 1 ? Math.floor(storedHighest) : 1;
  for (let i = 0; i < LEVELS.length; i++) {
    const lvl = LEVELS[i];
    if (levelStats[lvl.id]?.completed) {
      highest = Math.max(highest, Math.min(LEVELS.length, lvl.number + 1));
    }
  }
  return Math.min(LEVELS.length, Math.max(1, highest));
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const levelStats = parsed.levelStats ?? {};
    const bossStats: Record<string, BossStat> =
      parsed.bossStats && typeof parsed.bossStats === 'object' ? parsed.bossStats : {};
    const defeatedBossIds = uniqueStringArray(parsed.defeatedBossIds);
    for (const [bId, st] of Object.entries(bossStats)) {
      if (st?.defeated && !defeatedBossIds.includes(bId)) {
        defeatedBossIds.push(bId);
      }
    }

    const mergedSettings: GameSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      sfxVolume: clamp01(parsed.settings?.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      musicVolume: clamp01(parsed.settings?.musicVolume, DEFAULT_SETTINGS.musicVolume),
    };

    const ownedItemIds = uniqueStringArray(parsed.ownedItemIds, DEFAULT_OWNED_ITEM_IDS);
    const equipped = {
      ...DEFAULT_APPEARANCE,
      ...(parsed.equipped ?? {}),
    };

    const VALID_POWERS: PowerId[] = ['blast', 'shield', 'freeze', 'dash'];
    const rawPowers = Array.isArray(parsed.unlockedPowers)
      ? parsed.unlockedPowers.filter((p): p is PowerId => VALID_POWERS.includes(p as PowerId))
      : [];
    const unlockedPowers = Array.from(new Set<PowerId>([...DEFAULT_UNLOCKED_POWERS, ...rawPowers]));

    const dailyRaw = parsed.dailyRewards;
    const dailyRewards = {
      currentDay:
        typeof dailyRaw?.currentDay === 'number' &&
        dailyRaw.currentDay >= 1 &&
        dailyRaw.currentDay <= 7
          ? Math.floor(dailyRaw.currentDay)
          : 1,
      lastClaimDate: typeof dailyRaw?.lastClaimDate === 'string' ? dailyRaw.lastClaimDate : null,
      claimedDaysInCycle: Array.isArray(dailyRaw?.claimedDaysInCycle)
        ? dailyRaw.claimedDaysInCycle.filter((d): d is number => typeof d === 'number')
        : [],
      totalClaims: typeof dailyRaw?.totalClaims === 'number' ? Math.max(0, dailyRaw.totalClaims) : 0,
    };

    const VALID_DIRS: GravityDir[] = ['down', 'up', 'left', 'right'];
    const statsRaw = parsed.stats;
    const loadedCoins =
      typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : DEFAULT_SAVE.coins;
    const totalCoinsCollected =
      typeof statsRaw?.totalCoinsCollected === 'number' ? Math.max(0, statsRaw.totalCoinsCollected) : 0;
    const totalCoinsEarned =
      typeof statsRaw?.totalCoinsEarned === 'number'
        ? Math.max(loadedCoins, statsRaw.totalCoinsEarned)
        : Math.max(loadedCoins, totalCoinsCollected * 15);
    const usedGravityDirs = Array.isArray(statsRaw?.usedGravityDirs)
      ? Array.from(
          new Set(
            statsRaw.usedGravityDirs.filter((d): d is GravityDir => VALID_DIRS.includes(d as GravityDir)),
          ),
        )
      : [];

    const stats = {
      totalCoinsCollected,
      totalCoinsEarned,
      totalCrystalsCollected:
        typeof statsRaw?.totalCrystalsCollected === 'number'
          ? Math.max(0, statsRaw.totalCrystalsCollected)
          : 0,
      totalGravityShifts:
        typeof statsRaw?.totalGravityShifts === 'number' ? Math.max(0, statsRaw.totalGravityShifts) : 0,
      zeroDeathClears:
        typeof statsRaw?.zeroDeathClears === 'number' ? Math.max(0, statsRaw.zeroDeathClears) : 0,
      usedGravityDirs,
    };

    const hydrated: SaveData = {
      coins: loadedCoins,
      crystals:
        typeof parsed.crystals === 'number' && parsed.crystals >= 0
          ? Math.floor(parsed.crystals)
          : DEFAULT_SAVE.crystals,
      highestUnlocked: computeHighestUnlocked(levelStats, parsed.highestUnlocked),
      levelStats,
      bossStats,
      defeatedBossIds,
      unlockedPowers,
      settings: mergedSettings,
      ownedItemIds,
      equipped,
      dailyRewards,
      claimedAchievements: uniqueStringArray(parsed.claimedAchievements),
      claimedClearBonuses: uniqueStringArray(parsed.claimedClearBonuses),
      claimedStarRewards:
        parsed.claimedStarRewards && typeof parsed.claimedStarRewards === 'object'
          ? parsed.claimedStarRewards
          : {},
      claimedCoinIds: uniqueStringArray(parsed.claimedCoinIds),
      claimedCrystalIds: uniqueStringArray(parsed.claimedCrystalIds),
      stats,
    };

    const reconciled = reconcileUnlockedPowers(hydrated);
    hydrated.unlockedPowers = reconciled.unlockedPowers;
    hydrated.ownedItemIds = reconciled.ownedItemIds;

    return hydrated;
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLevelStat(save: SaveData, levelId: string): LevelStat {
  return (
    save.levelStats[levelId] ?? {
      completed: false,
      bestScore: 0,
      bestCrystals: 0,
      bestTime: 0,
      stars: 0,
    }
  );
}

export function isLevelUnlocked(save: SaveData, levelNumber: number): boolean {
  if (levelNumber <= 1) return true;
  if (levelNumber <= save.highestUnlocked) return true;
  const prev = LEVELS.find((l) => l.number === levelNumber - 1);
  return prev ? Boolean(save.levelStats[prev.id]?.completed) : false;
}

export function getTotalStars(save: SaveData): number {
  let stars = 0;
  for (const lvl of LEVELS) {
    stars += save.levelStats[lvl.id]?.stars ?? 0;
  }
  return stars;
}

export function getCompletedCount(save: SaveData): number {
  let count = 0;
  for (const lvl of LEVELS) {
    if (save.levelStats[lvl.id]?.completed) count++;
  }
  return count;
}
