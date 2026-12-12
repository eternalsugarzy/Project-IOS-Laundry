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
  // v1.8: putih bersih + tinta hitam + satu aksen biru sabun. Editorial, tegas.
  background: '#FFFFFF',
  card: '#FFFFFF',
  text: '#0A0A0B',
  subtext: '#71717A',
  border: '#E4E4E7',
  accent: '#1D4ED8',
  accentLight: '#E8EEFC',
  accentDark: '#1E40AF',
  danger: '#DC2626',
  dangerLight: '#FEECEC',
  success: '#15803D',
  successLight: '#E7F4EA',
  warning: '#B45309',
  warningLight: '#FBF0DC',
  glassBackground: 'rgba(255, 255, 255, 0.88)',
  glassBorder: 'rgba(10, 10, 11, 0.06)',
  tabBarBackground: '#FFFFFF',
  surfaceMuted: '#F4F4F5',
  onAccent: '#FFFFFF',
  isDark: false,
};

export const darkColors: ThemeColors = {
  // v1.8 dark: hitam pekat, aksen biru dinaikkan terangnya.
  background: '#09090B',
  card: '#17171A',
  text: '#FAFAFA',
  subtext: '#A1A1AA',
  border: '#26262B',
  accent: '#60A5FA',
  accentLight: 'rgba(96, 165, 250, 0.16)',
  accentDark: '#3B82F6',
  danger: '#F87171',
  dangerLight: 'rgba(248, 113, 113, 0.16)',
  success: '#6FCF97',
  successLight: 'rgba(111, 207, 151, 0.16)',
  warning: '#E5B567',
  warningLight: 'rgba(229, 181, 103, 0.16)',
  glassBackground: 'rgba(9, 9, 11, 0.88)',
  glassBorder: 'rgba(250, 250, 250, 0.08)',
  tabBarBackground: '#09090B',
  surfaceMuted: '#1F1F23',
  onAccent: '#0A1633',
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
