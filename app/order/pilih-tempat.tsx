import { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllPlaces, searchPlaces, createPlace, Place } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';
import { EmptyState } from '../../components/EmptyState';

export default function PilihTempatScreen() {
  const [search, setSearch] = useState('');
  const [places, setPlaces] = useState<Place[]>(() => getAllPlaces());
  const [showAdd, setShowAdd] = useState(false);

  function handleSearch(text: string) {
    setSearch(text);
    setPlaces(text.trim() ? searchPlaces(text.trim()) : getAllPlaces());
  }

  function selectPlace(place: Place) {
    router.push(`/order/new?placeId=${place.id}`);
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari tempat laundry..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={handleSearch}
        />
      </View>

      <FlatList
        data={places}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="storefront-outline" title="Tempat tidak ditemukan" />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => selectPlace(item)}>
            <Text style={styles.nama}>{item.nama_tempat}</Text>
            {item.alamat ? <Text style={styles.alamat}>{item.alamat}</Text> : null}
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.addButton} onPress={() => setShowAdd(true)}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Tempat Baru</Text>
      </TouchableOpacity>

      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Tempat Baru</Text>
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm, color: colors.text },
  list: { gap: spacing.sm },
  row: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  alamat: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
});
