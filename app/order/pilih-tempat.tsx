// app/order/pilih-tempat.tsx
import { useCallback, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllPlaces, searchPlaces, createPlace, Place } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';
import { EmptyState } from '../../components/EmptyState';

export default function PilihTempatScreen() {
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
    <View style={styles.container}>
      <View style={styles.instructionBox}>
        <Text style={styles.instructionTitle}>Pilih Lokasi Laundry</Text>
        <Text style={styles.instructionSub}>Pilih tempat laundry yang akan mengerjakan order ini</Text>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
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
        ListEmptyComponent={
          <EmptyState
            icon="storefront-outline"
            title="Tempat tidak ditemukan"
            subtitle="Tambahkan tempat laundry baru untuk melanjutkan."
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => selectPlace(item)} activeOpacity={0.7}>
            <View style={styles.placeIcon}>
              <Ionicons name="storefront-outline" size={20} color={colors.accent} />
            </View>
            <View style={styles.placeInfo}>
              <Text style={styles.nama}>{item.nama_tempat}</Text>
              {item.alamat ? (
                <Text style={styles.alamat} numberOfLines={1}>
                  {item.alamat}
                </Text>
              ) : (
                <Text style={[styles.alamat, { fontStyle: 'italic' }]}>Alamat belum diatur</Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.addButton} onPress={() => setShowAdd(true)} activeOpacity={0.8}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Tempat Baru</Text>
      </TouchableOpacity>

      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Tempat Laundry Baru</Text>
          <TouchableOpacity onPress={() => setShowAdd(false)}>
            <Ionicons name="close" size={24} color={colors.text} />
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
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  instructionBox: {
    marginBottom: spacing.xs,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  instructionSub: {
    fontSize: 12,
    color: colors.subtext,
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: colors.text, fontSize: 14 },
  list: { gap: spacing.sm, paddingBottom: 80 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  placeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeInfo: {
    flex: 1,
  },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  alamat: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  addButton: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 14,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
});
