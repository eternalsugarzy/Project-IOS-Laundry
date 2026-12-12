import { useCallback, useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDatabase } from '../db/schema';
import { requestNotificationPermission } from '../lib/notifications';
import { repairPhotoPaths } from '../lib/photos';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { LoadingScreen } from '../components/LoadingScreen';

function AppNavigation() {
  const { colors: currentColors, isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: currentColors.background },
          headerShadowVisible: false,
          headerTintColor: currentColors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: currentColors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="changelog" options={{ title: 'Changelog' }} />
        <Stack.Screen name="baju/new" options={{ title: 'Pakaian Baru' }} />
        <Stack.Screen name="baju/[id]" options={{ title: 'Detail Pakaian' }} />
        <Stack.Screen name="baju-hilang" options={{ title: 'Baju Hilang' }} />
        <Stack.Screen name="kategori/index" options={{ title: 'Kategori' }} />
        <Stack.Screen name="tempat/index" options={{ title: 'Tempat Laundry' }} />
        <Stack.Screen name="tempat/new" options={{ title: 'Tempat Baru' }} />
        <Stack.Screen name="tempat/[id]" options={{ title: 'Detail Tempat' }} />
        <Stack.Screen name="order/new" options={{ title: 'Order Baru' }} />
        <Stack.Screen name="order/history" options={{ title: 'Histori Order' }} />
        <Stack.Screen name="order/pilih-tempat" options={{ title: 'Pilih Tempat' }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Detail Order' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  // Database diinisialisasi sinkron sebelum render pertama agar ThemeProvider
  // membaca tema tersimpan dengan benar dan loading screen langsung memakai
  // tema pengguna (initDatabase idempoten: migrasi hanya jalan bila perlu).
  useState(() => {
    initDatabase();
    return true;
  });
  const [ready, setReady] = useState(false);
  const [splashGone, setSplashGone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Loading screen tampil minimum 2 detik, dan tetap menunggu izin
    // notifikasi + perbaikan path foto selesai — mana yang lebih lama.
    const minDisplay = new Promise((resolve) => setTimeout(resolve, 2000));
    Promise.allSettled([
      requestNotificationPermission(),
      repairPhotoPaths(),
      minDisplay,
    ]).finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFadeDone = useCallback(() => setSplashGone(true), []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        {ready && <AppNavigation />}
        {!splashGone && <LoadingScreen fading={ready} onFadeDone={handleFadeDone} />}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
