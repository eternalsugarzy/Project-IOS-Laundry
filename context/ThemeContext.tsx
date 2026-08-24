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
  isDark: boolean;
}

export const lightColors: ThemeColors = {
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  subtext: '#64748B',
  border: '#E2E8F0',
  accent: '#0284C7',
  accentLight: '#E0F2FE',
  accentDark: '#0369A1',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  glassBackground: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.6)',
  tabBarBackground: 'rgba(255, 255, 255, 0.85)',
  isDark: false,
};

export const darkColors: ThemeColors = {
  background: '#0F172A',
  card: '#1E293B',
  text: '#F8FAFC',
  subtext: '#94A3B8',
  border: '#334155',
  accent: '#38BDF8',
  accentLight: 'rgba(56, 189, 248, 0.18)',
  accentDark: '#0284C7',
  danger: '#F87171',
  dangerLight: 'rgba(248, 113, 113, 0.2)',
  success: '#4ADE80',
  successLight: 'rgba(74, 222, 128, 0.2)',
  warning: '#FBBF24',
  warningLight: 'rgba(251, 191, 36, 0.2)',
  glassBackground: 'rgba(30, 41, 59, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  tabBarBackground: 'rgba(15, 23, 42, 0.85)',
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
