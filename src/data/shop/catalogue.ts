import items from './items.json';
import options from './options.json';

export type LearningProfile = { profession: string; subcategory: string };
export type ShopTrack = 'salon' | 'confectionery';
export type ShopItem = typeof items[number];
export const shopItems = items;
export const shopTypes = options.map(option => ({
  'Confectionery Items': 'Confectionery shop',
  'Salon and Beauty parlour': 'Salon and beauty parlour',
  'Genral Store': 'General store',
  'Constrution material': 'Construction material',
}[option] ?? option));
shopTypes.splice(shopTypes.indexOf('Salon and beauty parlour'), 1, 'Salon', 'Beauty parlour', 'Salon and beauty parlour');
shopTypes.push('Other shop');

export function getShopTrack(profile?: LearningProfile): ShopTrack | undefined {
  if (profile?.profession !== 'Shopkeeper') return;
  if (['Salon', 'Beauty parlour', 'Salon and beauty parlour'].includes(profile.subcategory)) return 'salon';
  if (profile.subcategory === 'Confectionery shop') return 'confectionery';
}

export const shopBins = [
  { id: 'wet-bin', label: 'Wet waste', color: '#318b42', symbol: 'W', detail: 'Biodegradable items' },
  { id: 'dry-bin', label: 'Dry waste', color: '#2479c9', symbol: 'D', detail: 'Dry items & packaging' },
  { id: 'sanitary-bin', label: 'Sanitary waste', color: '#414751', symbol: 'S', detail: 'Separate hygiene waste' },
  { id: 'hazardous-bin', label: 'Special-care waste', color: '#d64a43', symbol: '!', detail: 'Safe, separate collection' },
  { id: 'ewaste-bin', label: 'E-waste collection', color: '#bb7022', symbol: 'E', detail: 'Dedicated electronics collection' },
];

export function shopHandling(item: ShopItem): string {
  if (item.sourceBin.includes('sharps')) return 'Use a puncture-resistant sharps container. Never handle loose blades or needles; ask an adult for help.';
  if (item.sourceBin.includes('*')) return 'The sample sheet groups hair and nail clippings with wet waste. Keep them separate for recovery where available; local collection arrangements vary.';
  if (item.destinationId === 'ewaste-bin') return 'Keep this electrical item separate and hand it to an appropriate e-waste collector.';
  if (item.destinationId === 'hazardous-bin') return 'Keep this item separate for special collection. Ask an adult for help; do not pour chemical residue into a drain.';
  if (item.destinationId === 'sanitary-bin') return 'Wrap used hygiene waste safely and keep it in separate sanitary collection.';
  if (item.destinationId === 'dry-bin') return 'Keep this item dry and separate from food. Empty packaging must be free of hazardous chemical residue; dry does not always mean recyclable.';
  return 'Separate these biodegradable leftovers from wrappers and other packaging.';
}
