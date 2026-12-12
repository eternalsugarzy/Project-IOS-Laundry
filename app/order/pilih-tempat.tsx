// app/order/pilih-tempat.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { getAllPlaces, searchPlaces, createPlace, Place } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';
import { EmptyState } from '../../components/EmptyState';

export default function PilihTempatScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [search, setSearch] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const loadPlaces = useCallback(() => {
    setPlaces(search.trim() ? searchPlaces(search.trim()) : getAllPlaces());
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      loadPlaces();
    }, [loadPlaces])
  );

  function handleSearch(text: string) {
    setSearch(text);
    setPlaces(text.trim() ? searchPlaces(text.trim()) : getAllPlaces());
  }

  function selectPlace(place: Place) {
    router.push(`/order/new?placeId=${place.id}`);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.instructionBox}>
        <Text style={[styles.instructionTitle, { color: colors.text }]}>
          Pilih Lokasi Laundry
        </Text>
        <Text style={[styles.instructionSub, { color: colors.subtext }]}>
          Pilih tempat laundry yang akan mengerjakan order ini
        </Text>
      </View>

      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Cari tempat laundry..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={handleSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={18} color={colors.subtext} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={places}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="storefront-outline"
            title="Tempat tidak ditemukan"
            subtitle="Tambahkan tempat laundry baru untuk melanjutkan."
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.row,
              {
                backgroundColor: colors.card,
                borderColor: item.is_favorite
                  ? isDark
                    ? '#854D0E'
                    : '#FDE68A'
                  : colors.border,
              },
              item.is_favorite
                ? { backgroundColor: isDark ? 'rgba(234, 179, 8, 0.08)' : '#FEFCE8' }
                : null,
            ]}
            onPress={() => selectPlace(item)}
            activeOpacity={0.7}
          >
            <View style={[styles.placeIcon, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="storefront-outline" size={20} color={colors.accent} />
            </View>
            <View style={styles.placeInfo}>
              <View style={styles.placeTitleRow}>
                <Text style={[styles.nama, { color: colors.text }]}>{item.nama_tempat}</Text>
                {item.is_favorite ? <Ionicons name="star" size={14} color="#EAB308" /> : null}
              </View>
              {item.alamat ? (
                <Text style={[styles.alamat, { color: colors.subtext }]} numberOfLines={1}>
                  {item.alamat}
                </Text>
              ) : (
                <Text style={[styles.alamat, { color: colors.subtext, fontStyle: 'italic' }]}>
                  Alamat belum diatur
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={[
          styles.addButton,
          {
            backgroundColor: colors.accent,
            shadowColor: colors.accent,
          },
        ]}
        onPress={() => setShowAdd(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Tempat Baru</Text>
      </TouchableOpacity>

      {/* Consistent Modal Tambah Tempat dengan PageSheet & Safe Insets */}
      <Modal
        visible={showAdd}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAdd(false)}
      >
        <View
          style={[
            styles.modalSafeContainer,
            {
              backgroundColor: colors.background,
              paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
              paddingBottom: safeBottomPadding,
            },
          ]}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: colors.card,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Tempat Laundry Baru</Text>
              <Text style={[styles.modalSubtitle, { color: colors.subtext }]}>
                Daftarkan dan langsung pilih untuk order ini
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAdd(false)}
              style={[styles.modalCloseBtn, { backgroundColor: colors.background }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
          <PlaceForm
            submitLabel="Simpan & Lanjutkan"
            onSubmit={(input) => {
              const created = createPlace(input);
              setShowAdd(false);
              router.push(`/order/new?placeId=${created.id}`);
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.md,
  },
  instructionBox: {
    marginBottom: spacing.xs,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  instructionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
  list: { gap: spacing.sm, paddingBottom: 90 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  placeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeInfo: {
    flex: 1,
  },
  placeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nama: { fontSize: 15, fontWeight: '700' },
  alamat: { fontSize: 12, marginTop: 2 },
  addButton: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingVertical: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  modalSafeContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalSubtitle: { fontSize: 12, marginTop: 2 },
  modalCloseBtn: {
    padding: 6,
    borderRadius: radius.sm,
  },
});
