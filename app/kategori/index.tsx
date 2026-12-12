import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllCategories, createCategory, updateCategory, deleteCategory, Category } from '../../db/categories';
import { EmptyState } from '../../components/EmptyState';

export default function KategoriScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [inputName, setInputName] = useState('');

  const load = useCallback(() => setCategories(getAllCategories()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleOpenAdd() {
    setEditingCategory(null);
    setInputName('');
    setModalVisible(true);
  }

  function handleOpenEdit(category: Category) {
    setEditingCategory(category);
    setInputName(category.nama_kategori);
    setModalVisible(true);
  }

  function handleSave() {
    const nama = inputName.trim();
    if (!nama) {
      Alert.alert('Perhatian', 'Nama kategori tidak boleh kosong.');
      return;
    }

    try {
      if (editingCategory) {
        updateCategory(editingCategory.id, nama);
      } else {
        createCategory(nama);
      }
      setModalVisible(false);
      setInputName('');
      setEditingCategory(null);
      load();
    } catch (err) {
      Alert.alert('Gagal', (err as Error).message);
    }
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
        ListEmptyComponent={
          <EmptyState
            icon="pricetag-outline"
            title="Belum ada kategori"
            subtitle="Tambahkan kategori baju pertama Anda."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.iconBadge}>
              <Ionicons name="pricetag-outline" size={18} color={colors.accent} />
            </View>
            <Text style={styles.rowText}>{item.nama_kategori}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleOpenEdit(item)} style={styles.actionBtn}>
                <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
              </TouchableOpacity>
              {item.nama_kategori !== 'Lainnya' && (
                <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      />

      <TouchableOpacity style={styles.addButton} onPress={handleOpenAdd}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Kategori</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingCategory ? 'Ubah Nama Kategori' : 'Tambah Kategori Baru'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Contoh: Kaos, Celana, Jaket"
              placeholderTextColor={colors.subtext}
              value={inputName}
              onChangeText={setInputName}
              autoFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalBtnCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnSave}
                onPress={handleSave}
              >
                <Text style={styles.modalBtnSaveText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  list: { gap: spacing.sm, paddingBottom: 80 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  rowText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: { padding: 8 },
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
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  modalInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  modalBtnCancel: {
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  modalBtnCancelText: { fontSize: 14, fontWeight: '600', color: colors.subtext },
  modalBtnSave: {
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  modalBtnSaveText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
});
