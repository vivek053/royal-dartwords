import React, { useState } from 'react';
import { X, ShoppingBag, Coins, Gem, Check, Sparkles } from 'lucide-react';
import { AVATAR_ITEMS, BANNER_ITEMS, type ShopItem } from '../data/shop';

interface ShopModalProps {
  open: boolean;
  onClose: () => void;
  coins: number;
  gems: number;
  ownedAvatars: string[];
  ownedBanners: string[];
  equippedAvatar: string;
  equippedBanner: string;
  onBuyAndEquip: (item: ShopItem) => void;
  onEquip: (item: ShopItem) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  open,
  onClose,
  coins,
  gems,
  ownedAvatars,
  ownedBanners,
  equippedAvatar,
  equippedBanner,
  onBuyAndEquip,
  onEquip,
}) => {
  const [tab, setTab] = useState<'avatar' | 'banner'>('avatar');

  if (!open) return null;

  const items = tab === 'avatar' ? AVATAR_ITEMS : BANNER_ITEMS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="royal-card w-full max-w-2xl rounded-3xl p-6 relative animate-slide-up border border-amber-400/35 max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pr-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="font-royal text-lg font-bold text-gold-gradient">Royal Treasury Shop</h2>
              <p className="text-xs text-slate-400">
                Win matches to earn Coins &amp; Gems, then customize your profile!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs font-mono-num font-bold text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {coins}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono-num font-bold text-cyan-300">
              <Gem className="w-3.5 h-3.5 text-cyan-400" />
              {gems}
            </span>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950/80 border border-slate-800 mb-4">
          <button
            onClick={() => setTab('avatar')}
            className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              tab === 'avatar'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Royal Avatars
          </button>
          <button
            onClick={() => setTab('banner')}
            className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              tab === 'banner'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Name Banners
          </button>
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {items.map((item) => {
            const owned =
              item.type === 'avatar'
                ? ownedAvatars.includes(item.id)
                : ownedBanners.includes(item.id);
            const equipped =
              item.type === 'avatar'
                ? equippedAvatar === item.id
                : equippedBanner === item.id;
            const canAfford =
              item.currency === 'coins' ? coins >= item.price : gems >= item.price;

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                  equipped
                    ? 'bg-amber-500/10 border-amber-400/70'
                    : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  {item.type === 'avatar' ? (
                    <div className="w-12 h-12 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0">
                      {item.preview}
                    </div>
                  ) : (
                    <div
                      className={`w-16 h-12 rounded-xl border shrink-0 flex items-center justify-center text-[10px] font-royal text-amber-100 ${item.preview}`}
                    >
                      Banner
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-100">{item.name}</div>
                    <p className="text-[11px] text-slate-400 leading-snug">{item.description}</p>
                  </div>
                </div>

                {equipped ? (
                  <button
                    disabled
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 py-2 text-xs font-bold text-emerald-300"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Equipped
                  </button>
                ) : owned ? (
                  <button
                    onClick={() => onEquip(item)}
                    className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/40 py-2 text-xs font-bold text-amber-200 transition-all cursor-pointer"
                  >
                    Equip
                  </button>
                ) : (
                  <button
                    disabled={!canAfford}
                    onClick={() => onBuyAndEquip(item)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-2 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-35 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Buy · {item.price} {item.currency === 'coins' ? 'Coins' : 'Gems'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
