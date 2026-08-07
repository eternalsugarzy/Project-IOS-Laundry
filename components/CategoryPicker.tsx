import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { Category, createCategory } from '../db/categories';

export function CategoryPicker({
  categories,
  selectedId,
  onChange,
  onCategoryCreated,
}: {
  categories: Category[];
  selectedId: number | null;
  onChange: (id: number) => void;
  onCategoryCreated: (category: Category) => void;
}) {
  const [visible, setVisible] = useState(false);
  const selected = categories.find((c) => c.id === selectedId);

  function handleAddNew() {
    Alert.prompt('Kategori Baru', 'Nama kategori', (text) => {
      const nama = text?.trim();
      if (!nama) return;
      const created = createCategory(nama);
      onCategoryCreated(created);
      onChange(created.id);
      setVisible(false);
    });
  }

  return (
    <>
      <TouchableOpacity style={styles.field} onPress={() => setVisible(true)}>
        <Text style={selected ? styles.value : styles.placeholder}>
          {selected ? selected.nama_kategori : 'Pilih kategori'}
        </Text>
        <Ionicons name="chevron-down-outline" size={18} color={colors.subtext} />
      </TouchableOpacity>
      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <FlatList
              data={categories}
              keyExtractor={(c) => String(c.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.row}
                  onPress={() => {
                    onChange(item.id);
                    setVisible(false);
                  }}
                >
                  <Text style={styles.rowText}>{item.nama_kategori}</Text>
                  {item.id === selectedId && <Ionicons name="checkmark" size={18} color={colors.accent} />}
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.addRow} onPress={handleAddNew}>
              <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
              <Text style={styles.addText}>Tambah kategori baru</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeRow} onPress={() => setVisible(false)}>
              <Text style={styles.closeText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  value: { color: colors.text, fontSize: 16 },
  placeholder: { color: colors.subtext, fontSize: 16 },
  overlay: { flex: 1, backgroundColor: '#00000055', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.md,
    maxHeight: '70%',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  rowText: { fontSize: 16, color: colors.text },
  addRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.xs },
  addText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  closeRow: { alignItems: 'center', paddingTop: spacing.sm },
  closeText: { color: colors.subtext },
});
