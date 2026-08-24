// components/CategoryPicker.tsx
import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  Alert,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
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
  const { colors, isDark } = useTheme();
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
      <TouchableOpacity
        style={[
          styles.field,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
        onPress={() => setVisible(true)}
      >
        <Text style={[styles.value, { color: selected ? colors.text : colors.subtext }]}>
          {selected ? selected.nama_kategori : 'Pilih kategori'}
        </Text>
        <Ionicons name="chevron-down-outline" size={18} color={colors.subtext} />
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        presentationStyle="overFullScreen"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Pilih Kategori Baju</Text>
              <TouchableOpacity
                onPress={() => {
                  setVisible(false);
                  setIsAddingNew(false);
                }}
              >
                <Ionicons name="close" size={22} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={categories}
              keyExtractor={(c) => String(c.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.row, { borderBottomColor: colors.border }]}
                  onPress={() => {
                    onChange(item.id);
                    setVisible(false);
                  }}
                >
                  <Text style={[styles.rowText, { color: colors.text }]}>
                    {item.nama_kategori}
                  </Text>
                  {item.id === selectedId && (
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                  )}
                </TouchableOpacity>
              )}
            />

            {isAddingNew ? (
              <View style={styles.inlineAddBox}>
                <TextInput
                  style={[
                    styles.inlineInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Nama kategori baru..."
                  placeholderTextColor={colors.subtext}
                  value={newCatName}
                  onChangeText={setNewCatName}
                  autoFocus
                />
                <TouchableOpacity
                  style={[styles.inlineSaveBtn, { backgroundColor: colors.accent }]}
                  onPress={handleSaveNewCategory}
                >
                  <Text style={styles.inlineSaveText}>Simpan</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.inlineCancelBtn}
                  onPress={() => setIsAddingNew(false)}
                >
                  <Text style={[styles.inlineCancelText, { color: colors.subtext }]}>Batal</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addRow}
                onPress={() => setIsAddingNew(true)}
              >
                <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
                <Text style={[styles.addText, { color: colors.accent }]}>
                  Tambah kategori baru
                </Text>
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
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
  },
  value: { fontSize: 15, fontWeight: '500' },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.md,
    maxHeight: '75%',
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  rowText: { fontSize: 15, fontWeight: '500' },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  addText: { fontSize: 14, fontWeight: '600' },
  inlineAddBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  inlineInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: 14,
  },
  inlineSaveBtn: {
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
    fontSize: 13,
  },
});
