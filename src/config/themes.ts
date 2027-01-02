import { ThemeId, ThemePalette } from '../types';

export const THEMES: Record<ThemeId, ThemePalette> = {
  meadow: {
    id: 'meadow',
    name: 'Meadow',
    description: 'Classic fresh green',
    light: {
      levels: ['#eff2ef', '#9ce0b0', '#52c476', '#21914b', '#145a2f'],
      levelBorders: ['#dbe2db', '#80d198', '#3fb063', '#1a7a3e', '#0e4724'],
      accent: '#1f7a44',
      accentHover: '#166534',
      accentSoft: '#e7f6ec',
      accentText: '#166534',
      onAccent: '#ffffff',
      ring: '#166534',
    },
    dark: {
      levels: ['#1b221e', '#1f6e3f', '#2ea45c', '#4fd07c', '#82f0a6'],
      levelBorders: ['#2a362f', '#2a8750', '#41bd70', '#6ce094', '#a3f5be'],
      accent: '#39c06c',
      accentHover: '#52d181',
      accentSoft: 'rgba(57, 192, 108, 0.18)',
      accentText: '#82f0a6',
      onAccent: '#071d10',
      ring: '#82f0a6',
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
      levels: ['#eef2f5', '#a6d6f7', '#5caef0', '#1d76c4', '#0f4c81'],
      levelBorders: ['#d8e0e7', '#86c6f2', '#449be3', '#1863a6', '#0c3e6b'],
      accent: '#1d6fb3',
      accentHover: '#0f4c81',
      accentSoft: '#ebf4fc',
      accentText: '#0f4c81',
      onAccent: '#ffffff',
      ring: '#0f4c81',
    },
    dark: {
      levels: ['#192026', '#1e5885', '#2a85c7', '#4eb0f2', '#8cd4ff'],
      levelBorders: ['#28343e', '#2a70a6', '#409bdd', '#70c2f8', '#b0e2ff'],
      accent: '#3fa2e6',
      accentHover: '#5fb6f2',
      accentSoft: 'rgba(63, 162, 230, 0.18)',
      accentText: '#96d8ff',
      onAccent: '#071a29',
      ring: '#8cd4ff',
    },
  },
  amber: {
    id: 'amber',
    name: 'Honey',
    description: 'Warm sunlit amber',
    light: {
      levels: ['#f4f1ec', '#fbd282', '#f2aa2c', '#c96f08', '#8a3c0c'],
      levelBorders: ['#e3ddd2', '#f2be5c', '#db9518', '#b05f06', '#703009'],
      accent: '#b45a09',
      accentHover: '#92400e',
      accentSoft: '#fef6e6',
      accentText: '#92400e',
      onAccent: '#ffffff',
      ring: '#92400e',
    },
    dark: {
      levels: ['#231f19', '#8a5a14', '#c98216', '#efa935', '#ffd478'],
      levelBorders: ['#363026', '#aa721f', '#e09826', '#f7be59', '#ffe19e'],
      accent: '#eda132',
      accentHover: '#f5b451',
      accentSoft: 'rgba(237, 161, 50, 0.18)',
      accentText: '#ffd478',
      onAccent: '#221504',
      ring: '#ffd478',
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
