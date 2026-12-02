import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Coins,
  Gem,
  Palette,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  isItemEquipped,
  isItemOwned,
  SHOP_ITEMS,
} from '../game/economy';
import {
  PlayerAppearance,
  SaveData,
  ShopCategory,
  ShopItem,
} from '../game/types';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface ShopModalProps {
  saveData: SaveData;
  initialCategory?: ShopCategory;
  onPurchase: (item: ShopItem) => { ok: boolean; reason?: string };
  onEquip: (item: ShopItem) => void;
  onClose: () => void;
}

const CATEGORY_TABS: {
  id: ShopCategory;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'skins', label: 'Skins', Icon: User },
  { id: 'armor', label: 'Armor Sets', Icon: Shield },
  { id: 'effects', label: 'Energy FX', Icon: Sparkles },
  { id: 'colors', label: 'Colors', Icon: Palette },
  { id: 'powers', label: 'Powers', Icon: Zap },
];

export const ShopModal: React.FC<ShopModalProps> = ({
  saveData,
  initialCategory = 'skins',
  onPurchase,
  onEquip,
  onClose,
}) => {
  const [category, setCategory] = useState<ShopCategory>(initialCategory);
  const [previewOverride, setPreviewOverride] = useState<Partial<PlayerAppearance>>({});
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);

  const previewAppearance: PlayerAppearance = useMemo(
    () => ({
      ...saveData.equipped,
      ...previewOverride,
    }),
    [saveData.equipped, previewOverride],
  );

  const hasPreviewChanges = Object.keys(previewOverride).length > 0;

  const items = useMemo(
    () => SHOP_ITEMS.filter((it) => it.category === category),
    [category],
  );

  const equippedSkin = SHOP_ITEMS.find((i) => i.skinId === previewAppearance.skinId);
  const equippedArmor = SHOP_ITEMS.find((i) => i.armorId === previewAppearance.armorId);
  const equippedEffect = SHOP_ITEMS.find((i) => i.effectId === previewAppearance.effectId);

  const applyToPreview = (item: ShopItem) => {
    const patch: Partial<PlayerAppearance> = {};
    if (item.skinId) patch.skinId = item.skinId;
    if (item.armorId) patch.armorId = item.armorId;
    if (item.effectId) patch.effectId = item.effectId;
    if (item.primaryColorId) patch.primaryColorId = item.primaryColorId;
    if (item.accentColorId) patch.accentColorId = item.accentColorId;
    setPreviewOverride((prev) => ({ ...prev, ...patch }));
  };

  const handleAction = (item: ShopItem) => {
    const owned = isItemOwned(saveData, item.id);
    if (owned) {
      if (item.powerId) {
        setFeedback({ text: `${item.name} is unlocked and ready in combat`, tone: 'ok' });
        return;
      }
      onEquip(item);
      applyToPreview(item);
      setPreviewOverride({});
      setFeedback({ text: `Equipped ${item.name}`, tone: 'ok' });
      return;
    }

    const res = onPurchase(item);
    if (res.ok) {
      if (!item.powerId) {
        setPreviewOverride({});
      }
      setFeedback({
        text: item.powerId
          ? `Unlocked ${item.name} — ready in HUD`
          : `Unlocked & equipped ${item.name}`,
        tone: 'ok',
      });
    } else {
      if (!item.powerId) {
        applyToPreview(item);
      }
      setFeedback({
        text: res.reason ?? 'Insufficient coins — earn more in sectors or daily rewards.',
        tone: 'warn',
      });
    }
  };

  const isPreviewed = (item: ShopItem): boolean => {
    if (item.skinId) return previewAppearance.skinId === item.skinId;
    if (item.armorId) return previewAppearance.armorId === item.armorId;
    if (item.effectId) return previewAppearance.effectId === item.effectId;
    if (item.primaryColorId) return previewAppearance.primaryColorId === item.primaryColorId;
    if (item.accentColorId) return previewAppearance.accentColorId === item.accentColorId;
    return false;
  };

  return (
    <div className="fixed inset-0 z-50 safe-area-screen flex items-center justify-center bg-[#04070e]/92">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="@container relative w-full max-w-5xl h-[94%] max-h-[680px] flex flex-col bg-[#081020] border border-cyan-500/40 rounded-2xl p-3.5 @sm:p-5 shadow-[0_0_55px_rgba(6,182,212,0.2)] overflow-hidden"
      >
        {/* Header */}
        <div className="relative z-20 flex items-center justify-between gap-2 @sm:gap-3 pb-3 border-b border-cyan-500/20 shrink-0">
          <div className="flex items-center gap-2 @sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Back from shop"
              className="flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg bg-[#0d1930] border border-slate-700 text-slate-200 hover:border-cyan-400 hover:text-white active:scale-95 text-xs font-display font-semibold cursor-pointer shrink-0 touch-manipulation"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK</span>
            </button>
            <ShoppingBag className="w-5 h-5 text-cyan-400 shrink-0 hidden @sm:block" />
            <h2 className="font-display font-bold text-base @sm:text-xl text-slate-100 tracking-wide truncate">
              HANGAR SHOP
            </h2>
          </div>

          <div className="flex items-center gap-2 @sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 bg-[#0c172c] border border-amber-500/35 rounded-lg px-2.5 py-1.5">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-mono-num text-xs @sm:text-sm font-bold text-amber-300">
                {saveData.coins.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-[#0c172c] border border-sky-500/35 rounded-lg px-2.5 py-1.5">
              <Gem className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="font-mono-num text-xs @sm:text-sm font-bold text-sky-200">
                {saveData.crystals.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close hangar shop"
              className="relative z-20 flex items-center justify-center w-10 h-10 @sm:w-11 @sm:h-11 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer shrink-0 touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Landscape Split: 3D Character Preview + Shop Catalog */}
        <div className="flex-1 min-h-0 flex flex-col @[520px]:grid @[520px]:grid-cols-[200px_1fr] @md:grid-cols-[260px_1fr] @lg:grid-cols-[300px_1fr] @[520px]:grid-rows-[minmax(0,1fr)] gap-2.5 @sm:gap-4 mt-2.5 @sm:mt-3 overflow-hidden">
          {/* Left: Live 3D Suit Preview */}
          <div className="flex flex-col justify-between bg-[#060d1b] border border-slate-800 rounded-xl p-2 @sm:p-3 h-[140px] shrink-0 @[520px]:h-full @[520px]:min-h-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="text-xs font-display font-semibold text-cyan-300 tracking-wide">
                SUIT PREVIEW
              </div>
              {hasPreviewChanges && (
                <button
                  type="button"
                  onClick={() => setPreviewOverride({})}
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="relative flex-1 min-h-0 my-1 rounded-lg overflow-hidden bg-gradient-to-b from-[#0b1933]/60 to-[#060b16]">
              <CharacterPreviewCanvas appearance={previewAppearance} />
            </div>

            <div className="pt-2 border-t border-slate-800/80 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Skin</span>
                <span className="font-medium text-slate-100 truncate">
                  {equippedSkin?.name ?? 'Aegis Vanguard'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Armor</span>
                <span className="font-medium text-slate-200 truncate">
                  {equippedArmor?.name ?? 'MK-I Orbital Frame'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Energy</span>
                <span className="font-medium text-cyan-300 truncate">
                  {equippedEffect?.name ?? 'Cryo-Cyan Flux'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Tabs, Feedback & Item Grid */}
          <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 @sm:mb-3 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-[#0c172c] border border-slate-800 rounded-xl overflow-x-auto touch-pan-x max-w-full">
                {CATEGORY_TABS.map(({ id, label, Icon }) => {
                  const active = category === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(id)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-display font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] touch-manipulation ${
                        active
                          ? 'bg-cyan-500 text-slate-950 font-bold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <motion.div
                  key={feedback.text}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`text-xs font-medium ${
                    feedback.tone === 'ok' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {feedback.text}
                </motion.div>
              )}
            </div>

            <div data-shop-scroll="true" className="flex-1 min-h-0 scroll-area pr-1.5 pb-3">
              <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 gap-3 content-start">
              {items.map((item) => {
                const owned = isItemOwned(saveData, item.id);
                const equipped = isItemEquipped(saveData, item);
                const previewed = isPreviewed(item);
                const canAfford =
                  saveData.coins >= item.priceCoins &&
                  saveData.crystals >= (item.priceCrystals ?? 0);

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl p-3.5 border transition-colors ${
                      equipped
                        ? 'bg-[#0d1c36] border-cyan-400/75'
                        : previewed
                          ? 'bg-[#0c182d] border-sky-400/50'
                          : 'bg-[#0b1528] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg border border-white/20 shrink-0 shadow-inner"
                            style={{
                              background: item.secondaryHex
                                ? `linear-gradient(135deg, ${item.swatchHex} 0%, ${item.secondaryHex} 100%)`
                                : item.swatchHex,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-slate-100 truncate">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {item.tier} ·{' '}
                              {owned
                                ? item.powerId
                                  ? 'Unlocked'
                                  : equipped
                                    ? 'Equipped'
                                    : 'Owned'
                                : `${item.priceCoins.toLocaleString()} Coins`}
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed mt-2.5 line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-800/80">
                      {!item.powerId && (
                        <button
                          type="button"
                          onClick={() => applyToPreview(item)}
                          className={`px-2.5 min-h-[38px] rounded-lg border text-xs font-display font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
                            previewed
                              ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                              : 'bg-[#101e38] hover:bg-[#172b4f] border-slate-700 text-slate-200'
                          }`}
                        >
                          Preview
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => handleAction(item)}
                        className={`flex-1 flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg font-display font-bold text-xs transition-all active:scale-[0.97] whitespace-nowrap touch-manipulation ${
                          equipped
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default active:scale-100'
                            : owned
                              ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                              : canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 cursor-pointer'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{item.powerId ? 'UNLOCKED' : 'EQUIPPED'}</span>
                          </>
                        ) : owned ? (
                          <span>EQUIP</span>
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" />
                            <span>BUY · {item.priceCoins}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
