// app/changelog.tsx — riwayat versi & isi update terakhir.
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, radius, typography } from '../constants/theme';
import { APP_VERSION_LABEL, CHANGELOG } from '../constants/changelog';

export default function ChangelogScreen() {
  const { colors } = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.kicker, { color: colors.accent }]}>LAUNDRY TRACKER</Text>
      <Text style={[styles.title, { color: colors.text }]}>Changelog</Text>
      <Text style={[typography.subhead, styles.subtitle, { color: colors.subtext }]}>
        Kamu memakai {APP_VERSION_LABEL}. Berikut riwayat update-nya, terbaru di atas.
      </Text>

      {CHANGELOG.map((entry, i) => (
        <View key={entry.version} style={styles.entry}>
          <View style={styles.entryHeader}>
            <View
              style={[
                styles.versionPill,
                { backgroundColor: i === 0 ? colors.accent : colors.surfaceMuted },
              ]}
            >
              <Text
                style={[
                  styles.versionPillText,
                  { color: i === 0 ? colors.onAccent : colors.subtext },
                ]}
              >
                {entry.version}
              </Text>
            </View>
            <Text style={[typography.caption, { color: colors.subtext }]}>{entry.date}</Text>
            {i === 0 && (
              <Text style={[styles.latest, { color: colors.accent }]}>TERBARU</Text>
            )}
          </View>
          <Text style={[typography.headline, styles.entryTitle, { color: colors.text }]}>
            {entry.title}
          </Text>
          {entry.changes.map((change) => (
            <View key={change} style={styles.changeRow}>
              <View style={[styles.dot, { backgroundColor: colors.accent }]} />
              <Text style={[typography.body, styles.changeText, { color: colors.text }]}>
                {change}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, paddingBottom: 64 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8, marginTop: 2 },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.xl },
  entry: { marginBottom: spacing.xl },
  entryHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  versionPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
  versionPillText: { fontSize: 13, fontWeight: '800' },
  latest: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  entryTitle: { marginTop: spacing.sm, marginBottom: spacing.sm },
  changeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: 6, paddingRight: spacing.md },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  changeText: { flex: 1, lineHeight: 22 },
});
