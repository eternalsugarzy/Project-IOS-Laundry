import { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllCategories, createCategory, updateCategory, deleteCategory, Category } from '../../db/categories';

export default function KategoriScreen() {
  const [categories, setCategories] = useState<Category[]>([]);

  const load = useCallback(() => setCategories(getAllCategories()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleAdd() {
    Alert.prompt('Kategori Baru', 'Nama kategori', (text) => {
      const nama = text?.trim();
      if (!nama) return;
      createCategory(nama);
      load();
    });
  }

  function handleEdit(category: Category) {
    Alert.prompt('Ubah Kategori', 'Nama kategori', (text) => {
      const nama = text?.trim();
      if (!nama) return;
      updateCategory(category.id, nama);
      load();
    }, 'plain-text', category.nama_kategori);
  }

  function handleDelete(category: Category) {
    Alert.alert('Hapus Kategori', `Hapus "${category.nama_kategori}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          try {
            deleteCategory(category.id);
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
        data={categories}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowText}>{item.nama_kategori}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleEdit(item)}>
                <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item)}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
      <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Kategori</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowText: { fontSize: 16, color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.md },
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
