import {
  AccentFinishId,
  AchievementDef,
  ArmorSetId,
  CharacterSkinId,
  CoinDef,
  ColorFinishId,
  DailyRewardTier,
  EnergyEffectId,
  LevelDef,
  PlayerAppearance,
  PowerDef,
  PowerId,
  SaveData,
  ShopItem,
} from './types';

export const DEFAULT_APPEARANCE: PlayerAppearance = {
  skinId: 'vanguard',
  armorId: 'standard-mk1',
  effectId: 'cryo-cyan',
  primaryColorId: 'skin-default',
  accentColorId: 'effect-default',
};

export const DEFAULT_UNLOCKED_POWERS: PowerId[] = ['blast', 'dash'];

export const POWER_DEFS: Record<PowerId, PowerDef> = {
  blast: {
    id: 'blast',
    name: 'Gravity Blast',
    shortLabel: 'BLAST',
    keyHint: 'Q',
    description:
      'Unleash a graviton shockwave that repels projectiles back at bosses and deals 75 core damage.',
    cooldown: 6.0,
    duration: 0,
    accentHex: '#22d3ee',
    unlockCoins: 0,
    unlockMilestoneText: 'Unlocked at start',
  },
  dash: {
    id: 'dash',
    name: 'Gravity Dash',
    shortLabel: 'DASH',
    keyHint: 'SHIFT',
    description:
      'Propels your suit rapidly along the active plane with brief phase invulnerability.',
    cooldown: 3.5,
    duration: 0.24,
    accentHex: '#38bdf8',
    unlockCoins: 0,
    unlockMilestoneText: 'Unlocked at start',
  },
  shield: {
    id: 'shield',
    name: 'Gravity Shield',
    shortLabel: 'SHIELD',
    keyHint: 'E',
    description:
      'Projects a 4.5s orbital barrier that blocks hazard impacts, boss beams, and forced gravity disruptions.',
    cooldown: 11.0,
    duration: 4.5,
    accentHex: '#10b981',
    unlockCoins: 150,
    unlockMilestoneText: 'Clear Sector 02, defeat a Boss, or unlock in Shop',
  },
  freeze: {
    id: 'freeze',
    name: 'Time Freeze',
    shortLabel: 'FREEZE',
    keyHint: 'F',
    description:
      'Halts moving hazards, mines, boss movement, and enemy projectiles for 4.0s while you move freely.',
    cooldown: 13.0,
    duration: 4.0,
    accentHex: '#a78bfa',
    unlockCoins: 250,
    unlockMilestoneText: 'Clear Sector 04, defeat a Boss, or unlock in Shop',
  },
};

export const POWER_ORDER: PowerId[] = ['blast', 'shield', 'freeze', 'dash'];

export const DEFAULT_OWNED_ITEM_IDS: string[] = [
  'skin-vanguard',
  'armor-standard-mk1',
  'effect-cryo-cyan',
  'color-skin-default',
  'color-arctic-white',
  'accent-effect-default',
  'accent-cyan-surge',
  'power-blast',
  'power-dash',
];

export const SHOP_ITEMS: ShopItem[] = [
  // 6 Original Character Skins
  {
    id: 'skin-vanguard',
    category: 'skins',
    name: 'Aegis Vanguard',
    description: 'Standard orbital ceramic frame with sapphire visor and cyan core.',
    priceCoins: 0,
    swatchHex: '#eaf1fa',
    secondaryHex: '#22d3ee',
    tier: 'Standard',
    skinId: 'vanguard',
  },
  {
    id: 'skin-spectre',
    category: 'skins',
    name: 'Void Spectre',
    description: 'Stealth obsidian chassis with twin angular recon fins and violet optics.',
    priceCoins: 350,
    swatchHex: '#1e1b4b',
    secondaryHex: '#a78bfa',
    tier: 'Rare',
    skinId: 'spectre',
  },
  {
    id: 'skin-solaris',
    category: 'skins',
    name: 'Solaris Prime',
    description: 'Commander gold-alloy plating with solar visor and crown crest.',
    priceCoins: 600,
    swatchHex: '#f59e0b',
    secondaryHex: '#fef3c7',
    tier: 'Rare',
    skinId: 'solaris',
  },
  {
    id: 'skin-crimson-valkyrie',
    category: 'skins',
    name: 'Crimson Valkyrie',
    description: 'Anodized interceptor armor with swept thruster shrouds and ruby optics.',
    priceCoins: 900,
    swatchHex: '#be123c',
    secondaryHex: '#fda4af',
    tier: 'Epic',
    skinId: 'crimson-valkyrie',
  },
  {
    id: 'skin-emerald-warden',
    category: 'skins',
    name: 'Verdant Warden',
    description: 'Bio-reactor titanium rig with dual dorsal stabilizers and jade visor.',
    priceCoins: 1250,
    swatchHex: '#065f46',
    secondaryHex: '#34d399',
    tier: 'Epic',
    skinId: 'emerald-warden',
  },
  {
    id: 'skin-nova-archon',
    category: 'skins',
    name: 'Nova Archon',
    description: 'Apex iridescent obsidian suit with halo crown and prismatic reactor.',
    priceCoins: 1800,
    swatchHex: '#0f172a',
    secondaryHex: '#38bdf8',
    tier: 'Apex',
    skinId: 'nova-archon',
  },

  // 4 Armor Sets
  {
    id: 'armor-standard-mk1',
    category: 'armor',
    name: 'MK-I Orbital Frame',
    description: 'Balanced zero-G explorer pauldrons and dual thruster pack.',
    priceCoins: 0,
    swatchHex: '#64748b',
    secondaryHex: '#cbd5e1',
    tier: 'Standard',
    armorId: 'standard-mk1',
  },
  {
    id: 'armor-titan-heavy',
    category: 'armor',
    name: 'Titan Bastion Plate',
    description: 'Reinforced angular shoulder guards, heavy chest shield, and knee plates.',
    priceCoins: 400,
    swatchHex: '#475569',
    secondaryHex: '#38bdf8',
    tier: 'Rare',
    armorId: 'titan-heavy',
  },
  {
    id: 'armor-aero-wing',
    category: 'armor',
    name: 'Aero-Vector Rig',
    description: 'Swept dorsal stabilizer wings and streamlined high-velocity gauntlets.',
    priceCoins: 700,
    swatchHex: '#334155',
    secondaryHex: '#22d3ee',
    tier: 'Epic',
    armorId: 'aero-wing',
  },
  {
    id: 'armor-chrono-sentinel',
    category: 'armor',
    name: 'Chrono Sentinel Halo',
    description: 'Floating dorsal gyro-ring array with flared emitter pauldrons.',
    priceCoins: 1100,
    swatchHex: '#1e293b',
    secondaryHex: '#fbbf24',
    tier: 'Apex',
    armorId: 'chrono-sentinel',
  },

  // 5 Glowing Energy Effects
  {
    id: 'effect-cryo-cyan',
    category: 'effects',
    name: 'Cryo-Cyan Flux',
    description: 'Pure cyan reactor core, gyro ring, and directional gravity streamlines.',
    priceCoins: 0,
    swatchHex: '#22d3ee',
    secondaryHex: '#38bdf8',
    tier: 'Standard',
    effectId: 'cryo-cyan',
  },
  {
    id: 'effect-hyper-violet',
    category: 'effects',
    name: 'Hyper-Violet Surge',
    description: 'High-voltage ultraviolet reactor pulse and plasma shockwave aura.',
    priceCoins: 300,
    swatchHex: '#a78bfa',
    secondaryHex: '#7c3aed',
    tier: 'Rare',
    effectId: 'hyper-violet',
  },
  {
    id: 'effect-solar-flare',
    category: 'effects',
    name: 'Solar Flare Core',
    description: 'Molten gold-amber thruster plumes and radiant gravity rings.',
    priceCoins: 550,
    swatchHex: '#fbbf24',
    secondaryHex: '#f59e0b',
    tier: 'Rare',
    effectId: 'solar-flare',
  },
  {
    id: 'effect-emerald-pulse',
    category: 'effects',
    name: 'Emerald Ion Pulse',
    description: 'Supercharged jade ion field across boots, wrists, and chest core.',
    priceCoins: 850,
    swatchHex: '#34d399',
    secondaryHex: '#10b981',
    tier: 'Epic',
    effectId: 'emerald-pulse',
  },
  {
    id: 'effect-supernova-rose',
    category: 'effects',
    name: 'Supernova Crimson',
    description: 'Apex crimson-rose energy signature with intense plasma flare.',
    priceCoins: 1200,
    swatchHex: '#fb7185',
    secondaryHex: '#e11d48',
    tier: 'Apex',
    effectId: 'supernova-rose',
  },

  // Character Primary & Accent Color Customizations
  {
    id: 'color-skin-default',
    category: 'colors',
    name: 'Skin Native Finish',
    description: 'Uses the selected character skin’s signature armor plating finish.',
    priceCoins: 0,
    swatchHex: '#94a3b8',
    tier: 'Standard',
    primaryColorId: 'skin-default',
  },
  {
    id: 'color-arctic-white',
    category: 'colors',
    name: 'Arctic Ceramic',
    description: 'Glossy orbital white ceramic armor plates.',
    priceCoins: 0,
    swatchHex: '#f1f5f9',
    tier: 'Standard',
    primaryColorId: 'arctic-white',
  },
  {
    id: 'color-obsidian-carbon',
    category: 'colors',
    name: 'Obsidian Stealth',
    description: 'Deep matte carbon-slate armor coating.',
    priceCoins: 180,
    swatchHex: '#18181b',
    tier: 'Rare',
    primaryColorId: 'obsidian-carbon',
  },
  {
    id: 'color-cobalt-alloy',
    category: 'colors',
    name: 'Cobalt Alloy',
    description: 'Metallic deep-space cobalt armor finish.',
    priceCoins: 220,
    swatchHex: '#1d4ed8',
    tier: 'Rare',
    primaryColorId: 'cobalt-alloy',
  },
  {
    id: 'color-molten-gold',
    category: 'colors',
    name: 'Aurum Gold',
    description: 'Mirror-burnished royal gold ceramic plating.',
    priceCoins: 340,
    swatchHex: '#eab308',
    tier: 'Epic',
    primaryColorId: 'molten-gold',
  },
  {
    id: 'color-crimson-anodized',
    category: 'colors',
    name: 'Anodized Crimson',
    description: 'High-contrast crimson-red metallic armor plates.',
    priceCoins: 280,
    swatchHex: '#dc2626',
    tier: 'Rare',
    primaryColorId: 'crimson-anodized',
  },
  {
    id: 'color-cyber-teal',
    category: 'colors',
    name: 'Cyber Teal',
    description: 'Orbital cyan-teal tactical composite finish.',
    priceCoins: 260,
    swatchHex: '#0d9488',
    tier: 'Rare',
    primaryColorId: 'cyber-teal',
  },
  {
    id: 'accent-effect-default',
    category: 'colors',
    name: 'Effect Native Trim',
    description: 'Matches visor and chassis trim to the equipped energy effect.',
    priceCoins: 0,
    swatchHex: '#64748b',
    tier: 'Standard',
    accentColorId: 'effect-default',
  },
  {
    id: 'accent-cyan-surge',
    category: 'colors',
    name: 'Ice Cyan Trim',
    description: 'Electric cyan visor sheen and titanium trim.',
    priceCoins: 0,
    swatchHex: '#22d3ee',
    tier: 'Standard',
    accentColorId: 'cyan-surge',
  },
  {
    id: 'accent-amber-flare',
    category: 'colors',
    name: 'Solar Amber Trim',
    description: 'Warm amber-gold visor and metal accents.',
    priceCoins: 160,
    swatchHex: '#f59e0b',
    tier: 'Rare',
    accentColorId: 'amber-flare',
  },
  {
    id: 'accent-violet-plasma',
    category: 'colors',
    name: 'Plasma Violet Trim',
    description: 'Ultraviolet visor glow and dark metallic accents.',
    priceCoins: 190,
    swatchHex: '#a78bfa',
    tier: 'Rare',
    accentColorId: 'violet-plasma',
  },
  {
    id: 'accent-emerald-ion',
    category: 'colors',
    name: 'Emerald Ion Trim',
    description: 'Jade-green visor glow and tactical gunmetal trim.',
    priceCoins: 210,
    swatchHex: '#10b981',
    tier: 'Rare',
    accentColorId: 'emerald-ion',
  },
  {
    id: 'accent-crimson-nova',
    category: 'colors',
    name: 'Crimson Nova Trim',
    description: 'Ruby visor tint with anodized crimson accents.',
    priceCoins: 240,
    swatchHex: '#f43f5e',
    tier: 'Epic',
    accentColorId: 'crimson-nova',
  },

  // Unlockable Special Gravity Powers
  {
    id: 'power-blast',
    category: 'powers',
    name: 'Gravity Blast',
    description: 'Emit a 360° graviton shockwave that deflects enemy orbs and damages bosses.',
    priceCoins: 0,
    swatchHex: '#22d3ee',
    secondaryHex: '#0284c7',
    tier: 'Standard',
    powerId: 'blast',
  },
  {
    id: 'power-dash',
    category: 'powers',
    name: 'Gravity Dash',
    description: 'High-velocity directional thruster burst with brief invulnerability frames.',
    priceCoins: 0,
    swatchHex: '#38bdf8',
    secondaryHex: '#818cf8',
    tier: 'Standard',
    powerId: 'dash',
  },
  {
    id: 'power-shield',
    category: 'powers',
    name: 'Gravity Shield',
    description: 'Deploy a 4.5s orbital dome absorbing damage & blocking boss gravity flips (also unlocks at Sector 02).',
    priceCoins: 150,
    swatchHex: '#10b981',
    secondaryHex: '#34d399',
    tier: 'Rare',
    powerId: 'shield',
  },
  {
    id: 'power-freeze',
    category: 'powers',
    name: 'Time Freeze',
    description: 'Temporarily freeze all hazards, lasers, and boss attacks for 4.0s (also unlocks at Sector 04).',
    priceCoins: 250,
    swatchHex: '#a78bfa',
    secondaryHex: '#6366f1',
    tier: 'Epic',
    powerId: 'freeze',
  },
];

export const DAILY_REWARD_TIERS: DailyRewardTier[] = [
  { day: 1, title: 'Supply Drop I', coins: 100, crystals: 2 },
  { day: 2, title: 'Supply Drop II', coins: 150, crystals: 3 },
  { day: 3, title: 'Orbital Cache', coins: 225, crystals: 4 },
  { day: 4, title: 'Flux Capacitor', coins: 320, crystals: 6 },
  { day: 5, title: 'Reactor Reserve', coins: 450, crystals: 8 },
  { day: 6, title: 'Vanguard Vault', coins: 600, crystals: 10 },
  { day: 7, title: 'Apex Mega Vault', coins: 1000, crystals: 20, isMilestone: true },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-first-clear',
    title: 'First Level Completed',
    description: 'Complete Sector 01 to calibrate your orbital suit.',
    icon: 'trophy',
    rewardCoins: 120,
    rewardCrystals: 2,
    metric: 'sectorsCompleted',
    target: 1,
  },
  {
    id: 'ach-collect-100-coins',
    title: 'Collect 100 Coins',
    description: 'Earn 100 cumulative Gold Coins across sectors and rewards.',
    icon: 'coins',
    rewardCoins: 150,
    rewardCrystals: 3,
    metric: 'coinsEarned',
    target: 100,
  },
  {
    id: 'ach-pathfinder',
    title: 'Complete 5 Levels',
    description: 'Complete 5 distinct sectors across the campaign.',
    icon: 'layers',
    rewardCoins: 250,
    rewardCrystals: 5,
    metric: 'sectorsCompleted',
    target: 5,
  },
  {
    id: 'ach-first-boss',
    title: 'Defeat First Boss',
    description: 'Vanquish your first orbital guardian in a Boss Arena.',
    icon: 'skull',
    rewardCoins: 300,
    rewardCrystals: 6,
    metric: 'bossesDefeated',
    target: 1,
  },
  {
    id: 'ach-all-gravity',
    title: 'Master All Gravity Directions',
    description: 'Shift into all 4 gravity directions (Down, Up, Left, Right) in combat or sectors.',
    icon: 'compass',
    rewardCoins: 180,
    rewardCrystals: 4,
    metric: 'gravityDirsMastered',
    target: 4,
  },
  {
    id: 'ach-apex-slayer',
    title: 'Apex Boss Slayer',
    description: 'Defeat all 3 futuristic Bosses in the Boss Arenas.',
    icon: 'skull',
    rewardCoins: 600,
    rewardCrystals: 12,
    metric: 'bossesDefeated',
    target: 3,
  },
  {
    id: 'ach-mastery',
    title: 'Sector Mastery',
    description: 'Complete 10 distinct sectors with full gravity control.',
    icon: 'trophy',
    rewardCoins: 500,
    rewardCrystals: 10,
    metric: 'sectorsCompleted',
    target: 10,
  },
  {
    id: 'ach-crystal-resonator',
    title: 'Crystal Resonator',
    description: 'Harvest 20 Energy Crystals across sectors.',
    icon: 'gem',
    rewardCoins: 200,
    rewardCrystals: 5,
    metric: 'crystalsCollected',
    target: 20,
  },
  {
    id: 'ach-zero-impact',
    title: 'Zero-Impact Pilot',
    description: 'Clear 3 sectors without losing a single shield.',
    icon: 'shield',
    rewardCoins: 300,
    rewardCrystals: 6,
    metric: 'zeroDeathClears',
    target: 3,
  },
  {
    id: 'ach-star-collector',
    title: 'Star Collector',
    description: 'Earn 24 total campaign stars across sectors.',
    icon: 'star',
    rewardCoins: 400,
    rewardCrystals: 8,
    metric: 'totalStars',
    target: 24,
  },
  {
    id: 'ach-armory-outfitter',
    title: 'Armory Outfitter',
    description: 'Unlock 3 custom gear items in the Hangar Shop.',
    icon: 'bag',
    rewardCoins: 200,
    rewardCrystals: 4,
    metric: 'shopItemsOwned',
    target: 3,
  },
  {
    id: 'ach-horizon-runner',
    title: 'Horizon Vanguard',
    description: 'Complete 25 distinct sectors across the campaign.',
    icon: 'compass',
    rewardCoins: 750,
    rewardCrystals: 15,
    metric: 'sectorsCompleted',
    target: 25,
  },
  {
    id: 'ach-crystal-harvester',
    title: 'Quantum Harvester',
    description: 'Harvest 100 Energy Crystals across sectors.',
    icon: 'gem',
    rewardCoins: 600,
    rewardCrystals: 12,
    metric: 'crystalsCollected',
    target: 100,
  },
  {
    id: 'ach-star-sovereign',
    title: 'Star Sovereign',
    description: 'Earn 100 total campaign stars across sectors.',
    icon: 'star',
    rewardCoins: 1000,
    rewardCrystals: 20,
    metric: 'totalStars',
    target: 100,
  },
  {
    id: 'ach-beyond-gravity',
    title: 'Beyond Gravity Master',
    description: 'Complete all 50 campaign sectors including Omega Apex.',
    icon: 'trophy',
    rewardCoins: 2000,
    rewardCrystals: 40,
    metric: 'sectorsCompleted',
    target: 50,
  },
];

export interface ResolvedAppearanceSpec {
  skinId: CharacterSkinId;
  armorId: ArmorSetId;
  effectId: EnergyEffectId;
  armorHex: number;
  armorMetalness: number;
  armorRoughness: number;
  titaniumHex: number;
  undersuitHex: number;
  visorHex: number;
  visorEmissiveHex: number;
  energyHex: number;
  energyEmissiveHex: number;
  energyIntensity: number;
}

const SKIN_PRESETS: Record<
  CharacterSkinId,
  {
    armorHex: number;
    armorMetalness: number;
    armorRoughness: number;
    titaniumHex: number;
    undersuitHex: number;
    visorHex: number;
    visorEmissiveHex: number;
  }
> = {
  vanguard: {
    armorHex: 0xeaf1fa,
    armorMetalness: 0.38,
    armorRoughness: 0.26,
    titaniumHex: 0x64748b,
    undersuitHex: 0x111827,
    visorHex: 0x051428,
    visorEmissiveHex: 0x0369a1,
  },
  spectre: {
    armorHex: 0x1e1b4b,
    armorMetalness: 0.58,
    armorRoughness: 0.24,
    titaniumHex: 0x312e81,
    undersuitHex: 0x09090b,
    visorHex: 0x1e0b36,
    visorEmissiveHex: 0x7c3aed,
  },
  solaris: {
    armorHex: 0xf59e0b,
    armorMetalness: 0.78,
    armorRoughness: 0.18,
    titaniumHex: 0xe2e8f0,
    undersuitHex: 0x1c1917,
    visorHex: 0x261404,
    visorEmissiveHex: 0xd97706,
  },
  'crimson-valkyrie': {
    armorHex: 0xbe123c,
    armorMetalness: 0.68,
    armorRoughness: 0.22,
    titaniumHex: 0x334155,
    undersuitHex: 0x0f172a,
    visorHex: 0x2a0612,
    visorEmissiveHex: 0xe11d48,
  },
  'emerald-warden': {
    armorHex: 0x047857,
    armorMetalness: 0.62,
    armorRoughness: 0.24,
    titaniumHex: 0x475569,
    undersuitHex: 0x091214,
    visorHex: 0x042419,
    visorEmissiveHex: 0x10b981,
  },
  'nova-archon': {
    armorHex: 0x111827,
    armorMetalness: 0.88,
    armorRoughness: 0.14,
    titaniumHex: 0xd97706,
    undersuitHex: 0x030712,
    visorHex: 0x082f49,
    visorEmissiveHex: 0x38bdf8,
  },
};

const EFFECT_PRESETS: Record<
  EnergyEffectId,
  { energyHex: number; energyEmissiveHex: number; intensity: number }
> = {
  'cryo-cyan': { energyHex: 0x60a5fa, energyEmissiveHex: 0x0ea5e9, intensity: 2.6 },
  'hyper-violet': { energyHex: 0xc4b5fd, energyEmissiveHex: 0x8b5cf6, intensity: 2.85 },
  'solar-flare': { energyHex: 0xfde68a, energyEmissiveHex: 0xf59e0b, intensity: 2.8 },
  'emerald-pulse': { energyHex: 0x6ee7b7, energyEmissiveHex: 0x10b981, intensity: 2.75 },
  'supernova-rose': { energyHex: 0xfda4af, energyEmissiveHex: 0xf43f5e, intensity: 2.95 },
};

const PRIMARY_COLOR_HEX: Partial<Record<ColorFinishId, number>> = {
  'arctic-white': 0xf1f5f9,
  'obsidian-carbon': 0x18181b,
  'cobalt-alloy': 0x1d4ed8,
  'molten-gold': 0xeab308,
  'crimson-anodized': 0xdc2626,
  'cyber-teal': 0x0d9488,
};

const ACCENT_COLOR_HEX: Partial<Record<AccentFinishId, number>> = {
  'cyan-surge': 0x22d3ee,
  'amber-flare': 0xf59e0b,
  'violet-plasma': 0xa78bfa,
  'emerald-ion': 0x10b981,
  'crimson-nova': 0xf43f5e,
};

export function resolveAppearanceSpec(
  appearance: PlayerAppearance = DEFAULT_APPEARANCE,
): ResolvedAppearanceSpec {
  const skin = SKIN_PRESETS[appearance.skinId] ?? SKIN_PRESETS.vanguard;
  const eff = EFFECT_PRESETS[appearance.effectId] ?? EFFECT_PRESETS['cryo-cyan'];
  const overridePrimary = PRIMARY_COLOR_HEX[appearance.primaryColorId];
  const overrideAccent = ACCENT_COLOR_HEX[appearance.accentColorId];

  return {
    skinId: appearance.skinId,
    armorId: appearance.armorId,
    effectId: appearance.effectId,
    armorHex: overridePrimary ?? skin.armorHex,
    armorMetalness: skin.armorMetalness,
    armorRoughness: skin.armorRoughness,
    titaniumHex: skin.titaniumHex,
    undersuitHex: skin.undersuitHex,
    visorHex: skin.visorHex,
    visorEmissiveHex: overrideAccent ?? skin.visorEmissiveHex,
    energyHex: overrideAccent ?? eff.energyHex,
    energyEmissiveHex: overrideAccent ?? eff.energyEmissiveHex,
    energyIntensity: eff.intensity,
  };
}

/**
 * Generates deterministic, reachable 3D Gold Coins for any level that doesn't define custom coins.
 * Places coins neatly along safe platforms while avoiding hazards and overlapping crystals.
 */
export function getLevelCoins(level: LevelDef): CoinDef[] {
  if (level.coins && level.coins.length > 0) {
    return level.coins;
  }

  const coins: CoinDef[] = [];
  const candidates = level.platforms.filter(
    (p) =>
      p.kind === 'floor' ||
      p.kind === 'ceiling' ||
      p.kind === 'floating' ||
      p.kind === 'moving' ||
      p.kind === 'wall',
  );

  const tryPlace = (cx: number, cy: number, cz: number) => {
    if (coins.length >= 7) return;
    if (
      cx < level.bounds.minX + 1.2 ||
      cx > level.bounds.maxX - 1.2 ||
      cy < level.bounds.minY + 1.2 ||
      cy > level.bounds.maxY - 1.2
    ) {
      return;
    }

    const nearSpawn =
      Math.hypot(cx - level.spawnPos.x, cy - level.spawnPos.y) < 2.1;
    const nearPortal =
      Math.hypot(cx - level.portalPos.x, cy - level.portalPos.y) < 2.3;
    if (nearSpawn || nearPortal) return;

    const nearCrystal = level.crystals.some(
      (c) => Math.hypot(cx - c.pos.x, cy - c.pos.y) < 1.55,
    );
    if (nearCrystal) return;

    const nearHazard = level.hazards.some((h) => {
      const hx = h.size.x * 0.5 + 1.15;
      const hy = h.size.y * 0.5 + 1.15;
      return Math.abs(cx - h.pos.x) < hx && Math.abs(cy - h.pos.y) < hy;
    });
    if (nearHazard) return;

    const tooClose = coins.some(
      (existing) => Math.hypot(cx - existing.pos.x, cy - existing.pos.y) < 2.5,
    );
    if (tooClose) return;

    coins.push({
      id: `${level.id}-coin-${coins.length + 1}`,
      pos: { x: Number(cx.toFixed(2)), y: Number(cy.toFixed(2)), z: cz },
      value: 15,
    });
  };

  const placeAlongPlatform = (p: (typeof candidates)[number], fine: boolean) => {
    const cz = p.pos.z;
    if (p.kind === 'wall') {
      const dir = p.pos.x < 0 ? 1 : -1;
      const cx = p.pos.x + dir * (p.size.x * 0.5 + 1.15);
      const yOffsets = fine
        ? [-0.4, -0.26, -0.13, 0.13, 0.26, 0.4].map((f) => p.size.y * f)
        : p.size.y >= 11
          ? [0, -p.size.y * 0.22, p.size.y * 0.22, -p.size.y * 0.38, p.size.y * 0.38]
          : p.size.y >= 7
            ? [0, -p.size.y * 0.28, p.size.y * 0.28]
            : p.size.y >= 4
              ? [-p.size.y * 0.22, p.size.y * 0.22]
              : [0];
      for (const dy of yOffsets) {
        tryPlace(cx, p.pos.y + dy, cz);
      }
      return;
    }

    const cy =
      p.kind === 'ceiling'
        ? p.pos.y - p.size.y * 0.5 - 1.15
        : p.pos.y + p.size.y * 0.5 + 1.15;

    const xOffsets =
      p.kind === 'moving'
        ? [0]
        : fine && p.size.x >= 5
          ? [-0.42, -0.3, -0.15, 0.15, 0.3, 0.42].map((f) => p.size.x * f)
          : p.size.x >= 12
            ? [0, -p.size.x * 0.18, p.size.x * 0.18, -p.size.x * 0.36, p.size.x * 0.36]
            : p.size.x >= 6.5
              ? [0, -p.size.x * 0.28, p.size.x * 0.28]
              : p.size.x >= 4
                ? [-p.size.x * 0.22, p.size.x * 0.22]
                : [0];

    for (const dx of xOffsets) {
      tryPlace(p.pos.x + dx, cy, cz);
    }
  };

  for (const p of candidates) {
    if (coins.length >= 7) break;
    placeAlongPlatform(p, false);
  }

  if (coins.length < 4) {
    for (const p of candidates) {
      if (coins.length >= 5) break;
      placeAlongPlatform(p, true);
    }
  }

  return coins;
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimDailyToday(save: SaveData, todayKey = getTodayDateKey()): boolean {
  return save.dailyRewards.lastClaimDate !== todayKey;
}

export function getActiveDailyDay(save: SaveData): number {
  const day = save.dailyRewards.currentDay;
  if (day < 1 || day > 7) return 1;
  return day;
}

export function claimDailyReward(
  save: SaveData,
  todayKey = getTodayDateKey(),
): { updated: SaveData; claimed: DailyRewardTier } | null {
  if (!canClaimDailyToday(save, todayKey)) {
    return null;
  }

  const day = getActiveDailyDay(save);
  if (save.dailyRewards.claimedDaysInCycle.includes(day)) {
    return null;
  }

  const tier = DAILY_REWARD_TIERS[day - 1] ?? DAILY_REWARD_TIERS[0];
  const nextClaimed = [...save.dailyRewards.claimedDaysInCycle, day];
  const cycleComplete = day >= 7 || nextClaimed.length >= 7;

  const updated: SaveData = {
    ...save,
    coins: save.coins + tier.coins,
    crystals: save.crystals + tier.crystals,
    stats: {
      ...save.stats,
      totalCoinsEarned: save.stats.totalCoinsEarned + tier.coins,
    },
    dailyRewards: {
      currentDay: cycleComplete ? 1 : day + 1,
      lastClaimDate: todayKey,
      claimedDaysInCycle: cycleComplete ? [] : nextClaimed,
      totalClaims: save.dailyRewards.totalClaims + 1,
    },
  };

  return { updated, claimed: tier };
}

export function isItemOwned(save: SaveData, itemId: string): boolean {
  if (save.ownedItemIds.includes(itemId)) return true;
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (item?.powerId && save.unlockedPowers.includes(item.powerId)) {
    return true;
  }
  return false;
}

export function isItemEquipped(save: SaveData, item: ShopItem): boolean {
  if (item.skinId) return save.equipped.skinId === item.skinId;
  if (item.armorId) return save.equipped.armorId === item.armorId;
  if (item.effectId) return save.equipped.effectId === item.effectId;
  if (item.primaryColorId) return save.equipped.primaryColorId === item.primaryColorId;
  if (item.accentColorId) return save.equipped.accentColorId === item.accentColorId;
  if (item.powerId) return save.unlockedPowers.includes(item.powerId);
  return false;
}

export function equipShopItem(save: SaveData, item: ShopItem): SaveData {
  if (!isItemOwned(save, item.id)) return save;
  const nextEquipped: PlayerAppearance = { ...save.equipped };
  if (item.skinId) nextEquipped.skinId = item.skinId;
  if (item.armorId) nextEquipped.armorId = item.armorId;
  if (item.effectId) nextEquipped.effectId = item.effectId;
  if (item.primaryColorId) nextEquipped.primaryColorId = item.primaryColorId;
  if (item.accentColorId) nextEquipped.accentColorId = item.accentColorId;

  return {
    ...save,
    equipped: nextEquipped,
  };
}

export function purchaseShopItem(
  save: SaveData,
  item: ShopItem,
): { ok: true; updated: SaveData } | { ok: false; reason: string } {
  if (isItemOwned(save, item.id)) {
    return { ok: false, reason: 'Already owned' };
  }
  const crystalCost = item.priceCrystals ?? 0;
  if (save.coins < item.priceCoins) {
    return { ok: false, reason: 'Not enough coins' };
  }
  if (save.crystals < crystalCost) {
    return { ok: false, reason: 'Not enough energy crystals' };
  }

  const nextUnlockedPowers =
    item.powerId && !save.unlockedPowers.includes(item.powerId)
      ? [...save.unlockedPowers, item.powerId]
      : save.unlockedPowers;

  const withItem: SaveData = {
    ...save,
    coins: save.coins - item.priceCoins,
    crystals: save.crystals - crystalCost,
    ownedItemIds: [...save.ownedItemIds, item.id],
    unlockedPowers: nextUnlockedPowers,
  };

  return { ok: true, updated: equipShopItem(withItem, item) };
}

export function reconcileUnlockedPowers(save: SaveData): {
  unlockedPowers: PowerId[];
  ownedItemIds: string[];
  newlyUnlocked: PowerId[];
} {
  const next = new Set<PowerId>([...DEFAULT_UNLOCKED_POWERS, ...save.unlockedPowers]);
  const owned = new Set<string>(save.ownedItemIds);

  const completedSectors = Object.values(save.levelStats).filter((s) => s.completed).length;
  const anyBoss = save.defeatedBossIds.length > 0;

  if (
    save.levelStats['sector-02']?.completed ||
    completedSectors >= 2 ||
    anyBoss ||
    owned.has('power-shield')
  ) {
    next.add('shield');
    owned.add('power-shield');
  }
  if (
    save.levelStats['sector-04']?.completed ||
    completedSectors >= 4 ||
    anyBoss ||
    owned.has('power-freeze')
  ) {
    next.add('freeze');
    owned.add('power-freeze');
  }

  const unlockedArr = Array.from(next);
  const newlyUnlocked = unlockedArr.filter((p) => !save.unlockedPowers.includes(p));

  return {
    unlockedPowers: unlockedArr,
    ownedItemIds: Array.from(owned),
    newlyUnlocked,
  };
}

export function getAchievementProgress(ach: AchievementDef, save: SaveData): number {
  switch (ach.metric) {
    case 'sectorsCompleted':
      return Object.values(save.levelStats).filter((s) => s.completed).length;
    case 'coinsEarned':
      return Math.max(save.stats.totalCoinsEarned, save.stats.totalCoinsCollected * 15);
    case 'coinsCollected':
      return save.stats.totalCoinsCollected;
    case 'crystalsCollected':
      return save.stats.totalCrystalsCollected;
    case 'bossesDefeated':
      return save.defeatedBossIds.length;
    case 'gravityDirsMastered':
      return save.stats.usedGravityDirs.length;
    case 'totalStars':
      return Object.values(save.levelStats).reduce((acc, s) => acc + (s.stars ?? 0), 0);
    case 'zeroDeathClears':
      return save.stats.zeroDeathClears;
    case 'gravityShifts':
      return save.stats.totalGravityShifts;
    case 'shopItemsOwned':
      return Math.max(
        0,
        save.ownedItemIds.filter((id) => !DEFAULT_OWNED_ITEM_IDS.includes(id)).length,
      );
    case 'dailyClaims':
      return save.dailyRewards.totalClaims;
    default:
      return 0;
  }
}

export function isAchievementUnlocked(ach: AchievementDef, save: SaveData): boolean {
  return getAchievementProgress(ach, save) >= ach.target;
}

export function isAchievementClaimed(achId: string, save: SaveData): boolean {
  return save.claimedAchievements.includes(achId);
}

export function getClaimableAchievementsCount(save: SaveData): number {
  return ACHIEVEMENTS.filter(
    (a) => isAchievementUnlocked(a, save) && !isAchievementClaimed(a.id, save),
  ).length;
}

export function claimAchievementReward(
  save: SaveData,
  achId: string,
): { updated: SaveData; achievement: AchievementDef } | null {
  const ach = ACHIEVEMENTS.find((a) => a.id === achId);
  if (!ach) return null;
  if (isAchievementClaimed(achId, save)) return null;
  if (!isAchievementUnlocked(ach, save)) return null;

  const updated: SaveData = {
    ...save,
    coins: save.coins + ach.rewardCoins,
    crystals: save.crystals + ach.rewardCrystals,
    stats: {
      ...save.stats,
      totalCoinsEarned: save.stats.totalCoinsEarned + ach.rewardCoins,
    },
    claimedAchievements: [...save.claimedAchievements, achId],
  };
  return { updated, achievement: ach };
}
