// app/(tabs)/_layout.tsx — v2.0: 5 slot navigasi bawah.
// Lemari | Pakaian | tombol + tengah | Master Data | Pengaturan.
// Tombol + terintegrasi di tab bar (tidak melayang), membuka menu tambah.
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Alert, ColorValue, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

function tabIcon(name: keyof typeof Ionicons.glyphMap, focusedName: keyof typeof Ionicons.glyphMap) {
  return ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons
      name={focused ? focusedName : name}
      size={23}
      color={typeof color === 'string' ? color : undefined}
    />
  );
}

export default function TabLayout() {
  const { colors } = useTheme();

  function addMenu() {
    Alert.alert('Tambah', 'Mau menambahkan apa?', [
      { text: 'Pakaian baru', onPress: () => router.push('/baju/new') },
      { text: 'Order laundry kiloan', onPress: () => router.push('/order/pilih-tempat') },
      { text: 'Batal', style: 'cancel' },
    ]);
  }

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 17 },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.subtext,
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
          height: Platform.OS === 'ios' ? 84 : 64,
          paddingBottom: Platform.OS === 'ios' ? 26 : 8,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Lemari',
          headerShown: false,
          tabBarIcon: tabIcon('archive-outline', 'archive'),
        }}
      />
      <Tabs.Screen
        name="kelola-pakaian"
        options={{
          title: 'Pakaian',
          headerShown: false,
          tabBarIcon: tabIcon('shirt-outline', 'shirt'),
        }}
      />
      <Tabs.Screen
        name="tambah"
        options={{
          title: 'Tambah',
          tabBarButton: () => (
            <Pressable
              onPress={addMenu}
              accessibilityLabel="Tambah"
              accessibilityRole="button"
              style={({ pressed }) => [styles.addSlot, { opacity: pressed ? 0.8 : 1 }]}
            >
              <View
                style={[
                  styles.addCircle,
                  { backgroundColor: colors.accent, borderColor: colors.tabBarBackground },
                ]}
              >
                <Ionicons name="add" size={27} color={colors.onAccent} />
              </View>
              <Text style={[styles.addLabel, { color: colors.subtext }]} numberOfLines={1}>
                Tambah
              </Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="master-data"
        options={{
          title: 'Master Data',
          headerShown: false,
          tabBarIcon: tabIcon('layers-outline', 'layers'),
        }}
      />
      <Tabs.Screen
        name="pengaturan"
        options={{
          title: 'Pengaturan',
          tabBarIcon: tabIcon('settings-outline', 'settings'),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  addCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    marginTop: -16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  addLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 1,
  },
});
