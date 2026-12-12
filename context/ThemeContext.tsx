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
  // Kanvas kertas hangat ala Things 3: putih tenang, satu aksen, hairline tipis.
  background: '#FAFAF8',
  card: '#FFFFFF',
  text: '#1C1B1A',
  subtext: '#6E6C66',
  border: '#E9E6E0',
  accent: '#0E7490',
  accentLight: '#E6F2F5',
  accentDark: '#155E6B',
  danger: '#C2410C',
  dangerLight: '#FDEEE6',
  success: '#15803D',
  successLight: '#E7F4EA',
  warning: '#B45309',
  warningLight: '#FBF0DC',
  glassBackground: 'rgba(250, 250, 248, 0.86)',
  glassBorder: 'rgba(28, 27, 26, 0.06)',
  tabBarBackground: 'rgba(250, 250, 248, 0.92)',
  surfaceMuted: '#F1EFE9',
  onAccent: '#FFFFFF',
  isDark: false,
};

export const darkColors: ThemeColors = {
  // Dark mode dirancang: hitam hangat, bukan invert. Aksen sama, dinaikkan terangnya.
  background: '#121110',
  card: '#1C1B19',
  text: '#F2F0EB',
  subtext: '#A3A099',
  border: '#2B2925',
  accent: '#4FB3C4',
  accentLight: 'rgba(79, 179, 196, 0.16)',
  accentDark: '#2E8FA3',
  danger: '#F08A5D',
  dangerLight: 'rgba(240, 138, 93, 0.16)',
  success: '#6FCF97',
  successLight: 'rgba(111, 207, 151, 0.16)',
  warning: '#E5B567',
  warningLight: 'rgba(229, 181, 103, 0.16)',
  glassBackground: 'rgba(18, 17, 16, 0.86)',
  glassBorder: 'rgba(242, 240, 235, 0.08)',
  tabBarBackground: 'rgba(18, 17, 16, 0.92)',
  surfaceMuted: '#232120',
  onAccent: '#0B2429',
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
