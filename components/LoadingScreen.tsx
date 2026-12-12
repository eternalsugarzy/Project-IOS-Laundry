// components/LoadingScreen.tsx — layar pembuka in-app (v2.1.0).
// Pola mengikuti SUFIKER (logo tengah, nama besar, footer copyright),
// identitas visual Laundry Tracker v2: tile teal + ikon kaos, tanpa gradasi/glow.
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../context/ThemeContext';

export function LoadingScreen({
  fading,
  onFadeDone,
}: {
  /** true saat aplikasi siap: layar memudar keluar, lalu onFadeDone dipanggil. */
  fading: boolean;
  onFadeDone: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const fadeIn = useRef(new Animated.Value(0)).current;
  const fadeOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(fadeIn, {
      toValue: 1,
      duration: 700,
      useNativeDriver: true,
    }).start();
  }, [fadeIn]);

  useEffect(() => {
    if (!fading) return;
    Animated.timing(fadeOut, {
      toValue: 0,
      duration: 350,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onFadeDone();
    });
  }, [fading, fadeOut, onFadeDone]);

  return (
    <Animated.View
      pointerEvents={fading ? 'none' : 'auto'}
      style={[
        styles.overlay,
        { backgroundColor: colors.background, opacity: fadeOut },
      ]}
    >
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeIn,
            paddingTop: insets.top,
            paddingBottom: insets.bottom + 18,
          },
        ]}
      >
        <View style={styles.center}>
          {/* Logo: tile teal rounded-square + ikon kaos + gelembung sabun kecil */}
          <View style={[styles.logoTile, { backgroundColor: colors.accent }]}>
            <Ionicons name="shirt" size={56} color={colors.onAccent} />
            <View
              style={[
                styles.bubbleLarge,
                { borderColor: colors.accent, backgroundColor: colors.background },
              ]}
            />
            <View
              style={[
                styles.bubbleSmall,
                { borderColor: colors.accent, backgroundColor: colors.background },
              ]}
            />
          </View>

          <Text style={[styles.appName, { color: colors.text }]}>Laundry Tracker</Text>
          <Text style={[styles.byline, { color: colors.accent }]}>by Eternal Sugarz</Text>
          <Text style={[styles.tagline, { color: colors.subtext }]}>
            Lemari rapi, siklus cuci terpantau.
          </Text>

          <ActivityIndicator
            color={colors.accent}
            size="small"
            style={styles.spinner}
            accessibilityLabel="Memuat aplikasi"
          />
        </View>

        <View style={styles.footer}>
          <Text style={[styles.copyright, { color: colors.subtext }]}>
            © 2026 Laundry Tracker
          </Text>
          <Text style={[styles.creator, { color: colors.text }]}>
            Created by Irwan Firmanto AKA eternalsugarzy
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    elevation: 10,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTile: {
    width: 104,
    height: 104,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleLarge: {
    position: 'absolute',
    top: -9,
    right: -9,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
  },
  bubbleSmall: {
    position: 'absolute',
    top: 14,
    right: -16,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  appName: {
    marginTop: 26,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  byline: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  tagline: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  spinner: {
    marginTop: 30,
  },
  footer: {
    alignItems: 'center',
    gap: 4,
  },
  copyright: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  creator: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
