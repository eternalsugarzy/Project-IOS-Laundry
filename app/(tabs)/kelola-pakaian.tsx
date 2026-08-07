import { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllWardrobe, deleteWardrobeItem, WardrobeItem } from '../../db/wardrobe';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function KelolaPakaianScreen() {
  const [items, setItems] = useState<WardrobeItem[]>([]);

  const load = useCallback(() => setItems(getAllWardrobe()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleDelete(item: WardrobeItem) {
    Alert.alert('Hapus Baju', `Hapus "${item.nama_baju}" dari katalog?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { deletedPhotoUri } = deleteWardrobeItem(item.id);
          await deletePhoto(deletedPhotoUri);
          load();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState icon="shirt-outline" title="Katalog baju kosong" subtitle="Tambah baju pertamamu." />
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => router.push(`/baju/${item.id}`)}>
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={20} color={colors.subtext} />
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_baju}</Text>
              <Text style={styles.kategori}>{item.nama_kategori}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.addButton} onPress={() => router.push('/baju/new')}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Baju</Text>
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
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 48, height: 48, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  info: { flex: 1 },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  kategori: { fontSize: 12, color: colors.subtext },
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
