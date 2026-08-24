import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, TextInput, Alert, StyleSheet } from 'react-native';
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
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const selected = categories.find((c) => c.id === selectedId);

  function handleSaveNewCategory() {
    const nama = newCatName.trim();
    if (!nama) return;
    try {
      const created = createCategory(nama);
      onCategoryCreated(created);
      onChange(created.id);
      setNewCatName('');
      setIsAddingNew(false);
      setVisible(false);
    } catch (err) {
      Alert.alert('Gagal', (err as Error).message);
    }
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
            <View style={styles.header}>
              <Text style={styles.sheetTitle}>Pilih Kategori Baju</Text>
              <TouchableOpacity onPress={() => { setVisible(false); setIsAddingNew(false); }}>
                <Ionicons name="close" size={22} color={colors.subtext} />
              </TouchableOpacity>
            </View>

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
                  {item.id === selectedId && <Ionicons name="checkmark-circle" size={20} color={colors.accent} />}
                </TouchableOpacity>
              )}
            />

            {isAddingNew ? (
              <View style={styles.inlineAddBox}>
                <TextInput
                  style={styles.inlineInput}
                  placeholder="Nama kategori baru..."
                  placeholderTextColor={colors.subtext}
                  value={newCatName}
                  onChangeText={setNewCatName}
                  autoFocus
                />
                <TouchableOpacity style={styles.inlineSaveBtn} onPress={handleSaveNewCategory}>
                  <Text style={styles.inlineSaveText}>Simpan</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.inlineCancelBtn} onPress={() => setIsAddingNew(false)}>
                  <Text style={styles.inlineCancelText}>Batal</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.addRow} onPress={() => setIsAddingNew(true)}>
                <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
                <Text style={styles.addText}>Tambah kategori baru</Text>
              </TouchableOpacity>
            )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowText: { fontSize: 16, color: colors.text },
  addRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.xs },
  addText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  inlineAddBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  inlineInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
  inlineSaveBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  inlineSaveText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  inlineCancelBtn: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 8,
  },
  inlineCancelText: {
    color: colors.subtext,
    fontSize: 13,
  },
});
