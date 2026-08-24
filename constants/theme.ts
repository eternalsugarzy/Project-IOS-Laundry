// constants/theme.ts
import { lightColors, darkColors } from '../context/ThemeContext';

export { lightColors, darkColors };
export { useTheme, ThemeProvider } from '../context/ThemeContext';

export const colors = {
  background: '#F8FAFC',
  card: '#FFFFFF',
  accent: '#0284C7',
  text: '#0F172A',
  subtext: '#64748B',
  border: '#E2E8F0',
  danger: '#EF4444',
  statusDiproses: '#F59E0B',
  statusSiap: '#0284C7',
  statusSelesai: '#16A34A',
  statusHilang: '#EF4444',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24 } as const;
