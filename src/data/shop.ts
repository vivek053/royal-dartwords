export interface ShopItem {
  id: string;
  type: 'avatar' | 'banner';
  name: string;
  preview: string; // emoji for avatar, CSS gradient classes for banner
  currency: 'coins' | 'gems';
  price: number;
  description: string;
}

export const AVATAR_ITEMS: ShopItem[] = [
  {
    id: 'crown',
    type: 'avatar',
    name: 'Royal Crown',
    preview: '👑',
    currency: 'coins',
    price: 0,
    description: 'Classic sovereign emblem',
  },
  {
    id: 'falcon',
    type: 'avatar',
    name: 'Golden Falcon',
    preview: '🦅',
    currency: 'coins',
    price: 100,
    description: 'Sharp-eyed precision hunter',
  },
  {
    id: 'dragon',
    type: 'avatar',
    name: 'Emerald Dragon',
    preview: '🐉',
    currency: 'coins',
    price: 250,
    description: 'Mythic guardian of the board',
  },
  {
    id: 'lion',
    type: 'avatar',
    name: 'Sovereign Lion',
    preview: '🦁',
    currency: 'gems',
    price: 15,
    description: 'Fearless arena champion',
  },
  {
    id: 'oracle',
    type: 'avatar',
    name: 'Mystic Oracle',
    preview: '🔮',
    currency: 'gems',
    price: 30,
    description: 'Sees every semantic thread',
  },
  {
    id: 'phoenix',
    type: 'avatar',
    name: 'Celestial Phoenix',
    preview: '🔥',
    currency: 'gems',
    price: 50,
    description: 'Rises straight to the Bullseye',
  },
];

export const BANNER_ITEMS: ShopItem[] = [
  {
    id: 'obsidian',
    type: 'banner',
    name: 'Obsidian Velvet',
    preview: 'bg-slate-900/90 border-slate-700/80',
    currency: 'coins',
    price: 0,
    description: 'Sleek midnight royal finish',
  },
  {
    id: 'gold',
    type: 'banner',
    name: 'Imperial Gold',
    preview: 'bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-amber-700/25 border-amber-400/60',
    currency: 'coins',
    price: 100,
    description: 'Gleaming gilded champion banner',
  },
  {
    id: 'emerald',
    type: 'banner',
    name: 'Emerald Dynasty',
    preview: 'bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-emerald-800/25 border-emerald-400/60',
    currency: 'coins',
    price: 200,
    description: 'Lush royal jade shimmer',
  },
  {
    id: 'crimson',
    type: 'banner',
    name: 'Crimson Monarch',
    preview: 'bg-gradient-to-r from-rose-600/30 via-red-500/20 to-amber-600/25 border-rose-400/60',
    currency: 'gems',
    price: 15,
    description: 'Bold velvet crimson aura',
  },
  {
    id: 'astral',
    type: 'banner',
    name: 'Sapphire Astral',
    preview: 'bg-gradient-to-r from-indigo-600/30 via-blue-500/25 to-cyan-500/20 border-sky-400/60',
    currency: 'gems',
    price: 35,
    description: 'Starlit royal cosmos gradient',
  },
  {
    id: 'aurora',
    type: 'banner',
    name: 'Diamond Aurora',
    preview: 'bg-gradient-to-r from-fuchsia-500/25 via-amber-400/20 to-emerald-400/25 border-amber-300/75',
    currency: 'gems',
    price: 55,
    description: 'Prismatic crown-jewel radiance',
  },
];

export function getAvatarEmoji(id?: string): string {
  return AVATAR_ITEMS.find((a) => a.id === id)?.preview || '👑';
}

export function getBannerClass(id?: string): string {
  return BANNER_ITEMS.find((b) => b.id === id)?.preview || BANNER_ITEMS[0].preview;
}
