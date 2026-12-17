import type { ImageSourcePropType } from 'react-native';

export type DemoLayoutId = 'strip' | 'polaroid' | 'duo' | 'grid';
export type DemoFrameTheme = 'linen' | 'sage' | 'rose' | 'blue';
export type DemoFrameId =
  | 'classic'
  | 'strip-garden'
  | 'garden'
  | 'polaroid-rose'
  | 'duo'
  | 'duo-sage'
  | 'botanical'
  | 'grid-blue';

export type DemoLayout = {
  id: DemoLayoutId;
  name: string;
  detail: string;
  photoCount: number;
  defaultFrameId: DemoFrameId;
};

export type DemoTemplate = {
  id: DemoFrameId;
  name: string;
  detail: string;
  layout: DemoLayoutId;
  photoCount: number;
  theme: DemoFrameTheme;
};

export const DEMO_LAYOUTS: DemoLayout[] = [
  { id: 'strip', name: 'Three-photo strip', detail: '3 photos · classic vertical strip', photoCount: 3, defaultFrameId: 'classic' },
  { id: 'polaroid', name: 'Single keepsake', detail: '1 photo · 4 × 6 print', photoCount: 1, defaultFrameId: 'garden' },
  { id: 'duo', name: 'Two-photo postcard', detail: '2 photos · side-by-side', photoCount: 2, defaultFrameId: 'duo' },
  { id: 'grid', name: 'Four-photo grid', detail: '4 photos · 2 × 2 arrangement', photoCount: 4, defaultFrameId: 'botanical' },
];

export const DEMO_TEMPLATES: DemoTemplate[] = [
  { id: 'classic', name: 'Warm Linen', detail: 'Soft cream frame', layout: 'strip', photoCount: 3, theme: 'linen' },
  { id: 'strip-garden', name: 'Garden Sage', detail: 'Calm botanical green', layout: 'strip', photoCount: 3, theme: 'sage' },
  { id: 'garden', name: 'Garden Polaroid', detail: 'Soft botanical green', layout: 'polaroid', photoCount: 1, theme: 'sage' },
  { id: 'polaroid-rose', name: 'Rose Keepsake', detail: 'Warm blush frame', layout: 'polaroid', photoCount: 1, theme: 'rose' },
  { id: 'duo', name: 'Duo Postcard', detail: 'Soft cream frame', layout: 'duo', photoCount: 2, theme: 'linen' },
  { id: 'duo-sage', name: 'Garden Postcard', detail: 'Calm botanical green', layout: 'duo', photoCount: 2, theme: 'sage' },
  { id: 'botanical', name: 'Botanical Quartet', detail: 'Calm botanical green', layout: 'grid', photoCount: 4, theme: 'sage' },
  { id: 'grid-blue', name: 'Blue Gallery', detail: 'Cool blue frame', layout: 'grid', photoCount: 4, theme: 'blue' },
];

const FRAME_THEMES: Record<DemoFrameTheme, { surface: string; border: string; slot: string; caption: string }> = {
  linen: { surface: '#FFFEFC', border: '#E1DED5', slot: '#F3F0E8', caption: '#665640' },
  sage: { surface: '#F3F5ED', border: '#CAD2BE', slot: '#E6EBDD', caption: '#586548' },
  rose: { surface: '#FBF3F1', border: '#E7D2CE', slot: '#F2E3E0', caption: '#885E5C' },
  blue: { surface: '#F1F5F8', border: '#CBD8E1', slot: '#E1EAF0', caption: '#536978' },
};

export function getDemoFrameTheme(theme: DemoFrameTheme) {
  return FRAME_THEMES[theme];
}

export function getDemoLayout(layoutId: DemoLayoutId) {
  return DEMO_LAYOUTS.find((layout) => layout.id === layoutId) ?? DEMO_LAYOUTS[0];
}

export function getDemoTemplate(templateId: DemoTemplate['id']) {
  return DEMO_TEMPLATES.find((template) => template.id === templateId) ?? DEMO_TEMPLATES[0];
}

export function getDefaultFrame(layoutId: DemoLayoutId) {
  return getDemoTemplate(getDemoLayout(layoutId).defaultFrameId);
}

export function getDemoFramesForLayout(layoutId: DemoLayoutId) {
  const layout = getDemoLayout(layoutId);
  return DEMO_TEMPLATES.filter((template) => template.layout === layoutId && template.photoCount === layout.photoCount);
}

export const DEMO_PHOTOS: ImageSourcePropType[] = [
  require('../../assets/images/demo/couple-1.png'),
  require('../../assets/images/demo/couple-2.png'),
  require('../../assets/images/demo/couple-3.png'),
  require('../../assets/images/demo/couple-hero.png'),
];

export const DEMO_HERO_PHOTO = require('../../assets/images/demo/couple-hero.png');
