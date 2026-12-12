// context/ThemeContext.tsx
import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { getSetting, setSetting } from '../db/settings';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  accent: string;
  accentLight: string;
  accentDark: string;
  danger: string;
  dangerLight: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  glassBackground: string;
  glassBorder: string;
  tabBarBackground: string;
  surfaceMuted: string;
  onAccent: string;
  isDark: boolean;
}

export const lightColors: ThemeColors = {
  // v2.0 terang: latar hangat kehijauan muda, kartu putih, tinta hijau gelap, aksen teal dalam.
  background: '#F4F6F0',
  card: '#FFFFFF',
  text: '#14231E',
  subtext: '#54655B',
  border: '#DCE3D8',
  accent: '#0F766E',
  accentLight: '#D9EDE8',
  accentDark: '#115E59',
  danger: '#DC2626',
  dangerLight: '#FEECEC',
  success: '#15803D',
  successLight: '#E7F4EA',
  warning: '#B45309',
  warningLight: '#FBF0DC',
  glassBackground: 'rgba(244, 246, 240, 0.88)',
  glassBorder: 'rgba(20, 35, 30, 0.07)',
  tabBarBackground: '#FBFCF8',
  surfaceMuted: '#E8EEE3',
  onAccent: '#FFFFFF',
  isDark: false,
};

export const darkColors: ThemeColors = {
  // v2.0 gelap: hijau-hitam pekat, aksen teal terang dengan onAccent gelap kontras.
  background: '#0B120E',
  card: '#16211B',
  text: '#EFF6F1',
  subtext: '#A7B8AD',
  border: '#26362D',
  accent: '#2DD4BF',
  accentLight: 'rgba(45, 212, 191, 0.16)',
  accentDark: '#14B8A6',
  danger: '#F87171',
  dangerLight: 'rgba(248, 113, 113, 0.16)',
  success: '#6FCF97',
  successLight: 'rgba(111, 207, 151, 0.16)',
  warning: '#E5B567',
  warningLight: 'rgba(229, 181, 103, 0.16)',
  glassBackground: 'rgba(11, 18, 14, 0.88)',
  glassBorder: 'rgba(239, 246, 241, 0.08)',
  tabBarBackground: '#0E1712',
  surfaceMuted: '#1C2A22',
  onAccent: '#04211D',
  isDark: true,
};

interface ThemeContextValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  colors: ThemeColors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeMode: 'system',
  setThemeMode: () => {},
  colors: lightColors,
  isDark: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    try {
      const saved = getSetting('theme_mode') as ThemeMode | null;
      if (saved && (saved === 'system' || saved === 'light' || saved === 'dark')) {
        setThemeModeState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  function setThemeMode(mode: ThemeMode) {
    setThemeModeState(mode);
    try {
      setSetting('theme_mode', mode);
    } catch {
      // ignore
    }
  }

  const isDark = useMemo(() => {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    return systemScheme === 'dark';
  }, [themeMode, systemScheme]);

  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  return (
    <ThemeContext.Provider value={{ themeMode, setThemeMode, colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
