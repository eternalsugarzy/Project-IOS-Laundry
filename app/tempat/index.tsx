// app/tempat/index.tsx
import { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllPlaces, deletePlace, Place } from '../../db/places';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function TempatScreen() {
  const [places, setPlaces] = useState<Place[]>([]);

  const load = useCallback(() => setPlaces(getAllPlaces()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleDelete(place: Place) {
    Alert.alert('Hapus Tempat', `Hapus "${place.nama_tempat}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            const { deletedPhotoUri } = deletePlace(place.id);
            await deletePhoto(deletedPhotoUri);
            load();
          } catch (err) {
            Alert.alert('Tidak bisa hapus', (err as Error).message);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={places}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState icon="storefront-outline" title="Belum ada tempat laundry" />
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => router.push(`/tempat/${item.id}/riwayat`)}>
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_tempat}</Text>
              {item.alamat ? <Text style={styles.alamat}>{item.alamat}</Text> : null}
            </View>
            <TouchableOpacity onPress={() => router.push(`/tempat/${item.id}`)} style={styles.actionBtn}>
              <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.addButton} onPress={() => router.push('/tempat/new')}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Tempat</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  info: { flex: 1 },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  alamat: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  actionBtn: { paddingHorizontal: spacing.sm },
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
});
