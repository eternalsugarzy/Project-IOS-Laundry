// constants/theme.ts
// Sistem desain v2.0: latar kehijauan hangat, aksen teal, kartu radius besar, spasi 8pt.
// Referensi prinsip: Things 3 (whitespace + satu aksen), ClosetLog (foto baju fokus).
import { lightColors, darkColors } from '../context/ThemeContext';

export { lightColors, darkColors };
export { useTheme, ThemeProvider } from '../context/ThemeContext';

export const colors = {
  background: lightColors.background,
  card: lightColors.card,
  accent: lightColors.accent,
  text: lightColors.text,
  subtext: lightColors.subtext,
  border: lightColors.border,
  danger: lightColors.danger,
  statusDiproses: lightColors.warning,
  statusSiap: lightColors.accent,
  statusSelesai: lightColors.success,
  statusHilang: lightColors.danger,
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 6, md: 12, lg: 16, xl: 20 } as const;

// Hierarki tipografi: judul besar tenang, label kecil abu. Font sistem (SF Pro di iOS).
export const typography = {
  largeTitle: { fontSize: 34, fontWeight: '800' as const, letterSpacing: -0.8 },
  title: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
  headline: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  subhead: { fontSize: 14, fontWeight: '400' as const },
  caption: { fontSize: 12.5, fontWeight: '400' as const },
  sectionLabel: { fontSize: 12, fontWeight: '600' as const, letterSpacing: 0.8 },
};
