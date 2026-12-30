import { ThemeId, ThemePalette } from '../types';

export const THEMES: Record<ThemeId, ThemePalette> = {
  meadow: {
    id: 'meadow',
    name: 'Meadow',
    description: 'Classic fresh green',
    light: {
      levels: ['#eff2ef', '#c6edd1', '#7ad496', '#2ea45c', '#166534'],
      levelBorders: ['#e2e7e2', '#b3e3c1', '#63c482', '#269150', '#12522a'],
      accent: '#1f7a44',
      accentHover: '#166534',
      accentSoft: '#e7f6ec',
      accentText: '#166534',
      onAccent: '#ffffff',
      ring: '#166534',
    },
    dark: {
      levels: ['#1b221e', '#133a24', '#1d623a', '#2ea45c', '#69db90'],
      levelBorders: ['#26302a', '#19492e', '#237545', '#38b568', '#83e5a4'],
      accent: '#34b364',
      accentHover: '#4bc679',
      accentSoft: 'rgba(52, 179, 100, 0.16)',
      accentText: '#7ee3a2',
      onAccent: '#091f12',
      ring: '#69db90',
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    description: 'Soft blossom rose',
    light: {
      levels: ['#f3eff1', '#fbd5e3', '#f49abb', '#df4f86', '#9d174d'],
      levelBorders: ['#e7e0e3', '#f5c0d4', '#e882a7', '#ca3e73', '#841240'],
      accent: '#c2346b',
      accentHover: '#9d174d',
      accentSoft: '#fdf0f5',
      accentText: '#9d174d',
      onAccent: '#ffffff',
      ring: '#9d174d',
    },
    dark: {
      levels: ['#231b1f', '#4a1c30', '#7c284c', '#d4487f', '#f796ba'],
      levelBorders: ['#30252a', '#5d223c', '#913059', '#e25e91', '#f9acc8'],
      accent: '#e0588d',
      accentHover: '#ec73a2',
      accentSoft: 'rgba(224, 88, 141, 0.16)',
      accentText: '#f9adc9',
      onAccent: '#250915',
      ring: '#f796ba',
    },
  },
  sky: {
    id: 'sky',
    name: 'Coastal',
    description: 'Calm ocean blue',
    light: {
      levels: ['#eef2f5', '#c8e4fb', '#7bc0f2', '#2684d1', '#0f4c81'],
      levelBorders: ['#dfe6ec', '#b2d7f5', '#62b0ea', '#1e71b8', '#0c3e6b'],
      accent: '#1d6fb3',
      accentHover: '#0f4c81',
      accentSoft: '#ebf4fc',
      accentText: '#0f4c81',
      onAccent: '#ffffff',
      ring: '#0f4c81',
    },
    dark: {
      levels: ['#192026', '#15344d', '#1c5985', '#2f92dc', '#7ec8ff'],
      levelBorders: ['#242e36', '#1a4261', '#236b9e', '#48a4e8', '#99d4ff'],
      accent: '#3b9be0',
      accentHover: '#58ade9',
      accentSoft: 'rgba(59, 155, 224, 0.16)',
      accentText: '#8cd0ff',
      onAccent: '#081b2a',
      ring: '#7ec8ff',
    },
  },
  amber: {
    id: 'amber',
    name: 'Honey',
    description: 'Warm sunlit amber',
    light: {
      levels: ['#f4f1ec', '#fde4b0', '#f7c159', '#d97b0b', '#92400e'],
      levelBorders: ['#e8e3da', '#f7d58e', '#eab03f', '#c26b07', '#7a340b'],
      accent: '#b45a09',
      accentHover: '#92400e',
      accentSoft: '#fef6e6',
      accentText: '#92400e',
      onAccent: '#ffffff',
      ring: '#92400e',
    },
    dark: {
      levels: ['#231f19', '#4a3210', '#7a4e13', '#db8a1d', '#f7c465'],
      levelBorders: ['#302b23', '#5c3e14', '#915d16', '#eb9c34', '#fad182'],
      accent: '#e59a2d',
      accentHover: '#efad4d',
      accentSoft: 'rgba(229, 154, 45, 0.16)',
      accentText: '#f8cd7b',
      onAccent: '#231604',
      ring: '#f7c465',
    },
  },
  lavender: {
    id: 'lavender',
    name: 'Wisteria',
    description: 'Gentle iris violet',
    light: {
      levels: ['#f1eff4', '#e0d6f8', '#b7a0ef', '#7652d4', '#4c1d95'],
      levelBorders: ['#e4e0ea', '#d1c3f2', '#a389e6', '#6541c2', '#3f177c'],
      accent: '#6340c0',
      accentHover: '#4c1d95',
      accentSoft: '#f2eefb',
      accentText: '#4c1d95',
      onAccent: '#ffffff',
      ring: '#4c1d95',
    },
    dark: {
      levels: ['#1f1c24', '#332255', '#54358f', '#8a66e0', '#c4b0ff'],
      levelBorders: ['#2b2733', '#422d6b', '#6541ab', '#9e7deb', '#d2c2ff'],
      accent: '#9070e3',
      accentHover: '#a68beb',
      accentSoft: 'rgba(144, 112, 227, 0.17)',
      accentText: '#cbbaff',
      onAccent: '#160a2f',
      ring: '#c4b0ff',
    },
  },
  slate: {
    id: 'slate',
    name: 'Graphite',
    description: 'Minimal ink mono',
    light: {
      levels: ['#eff1f2', '#d3d9de', '#99a4ae', '#525f6a', '#1e262c'],
      levelBorders: ['#e1e5e8', '#c2cad1', '#87929c', '#455059', '#141a1f'],
      accent: '#2c3740',
      accentHover: '#1e262c',
      accentSoft: '#eef0f2',
      accentText: '#1e262c',
      onAccent: '#ffffff',
      ring: '#1e262c',
    },
    dark: {
      levels: ['#1c2023', '#2e353b', '#4d5861', '#8c99a3', '#d8e0e6'],
      levelBorders: ['#272d31', '#3b444c', '#5e6b75', '#9faab3', '#e5ebf0'],
      accent: '#c7d1d9',
      accentHover: '#dde4ea',
      accentSoft: 'rgba(199, 209, 217, 0.14)',
      accentText: '#dde4ea',
      onAccent: '#11161a',
      ring: '#d8e0e6',
    },
  },
};

export const THEME_LIST: ThemePalette[] = [
  THEMES.meadow,
  THEMES.amber,
  THEMES.sky,
];

export const ALLOWED_THEME_IDS: ThemeId[] = ['meadow', 'amber', 'sky'];

export const DEFAULT_THEME_ID: ThemeId = 'meadow';

export function getThemeTokens(themeId: ThemeId, darkMode: boolean) {
  const palette = ALLOWED_THEME_IDS.includes(themeId)
    ? THEMES[themeId]
    : THEMES.meadow;
  return darkMode ? palette.dark : palette.light;
}
