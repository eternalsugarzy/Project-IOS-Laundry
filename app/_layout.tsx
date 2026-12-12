import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDatabase } from '../db/schema';
import { requestNotificationPermission } from '../lib/notifications';
import { repairPhotoPaths } from '../lib/photos';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { colors } from '../constants/theme';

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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initDatabase();
    Promise.allSettled([requestNotificationPermission(), repairPhotoPaths()]).finally(() =>
      setReady(true)
    );
  }, []);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppNavigation />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
