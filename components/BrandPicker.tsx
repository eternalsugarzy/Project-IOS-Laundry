// components/BrandPicker.tsx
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
import { Brand, getAllBrands, createBrand } from '../db/brands';

export function BrandPicker({
  selectedBrand,
  onChange,
  onBrandCreated,
}: {
  selectedBrand: string | null;
  onChange: (brandName: string | null) => void;
  onBrandCreated?: (brand: Brand) => void;
}) {
  const { colors, isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const [brands, setBrands] = useState<Brand[]>(() => getAllBrands());
  const [search, setSearch] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');

  const refreshBrands = () => {
    setBrands(getAllBrands());
  };

  const openPicker = () => {
    refreshBrands();
    setSearch('');
    setIsAddingNew(false);
    setVisible(true);
  };

  const handleSaveNewBrand = () => {
    const nama = newBrandName.trim();
    if (!nama) return;
    try {
      const created = createBrand(nama);
      refreshBrands();
      if (onBrandCreated) onBrandCreated(created);
      onChange(created.nama_merk);
      setNewBrandName('');
      setIsAddingNew(false);
      setVisible(false);
    } catch (err) {
      Alert.alert('Gagal', (err as Error).message);
    }
  };

  const filteredBrands = brands.filter((b) =>
    b.nama_merk.toLowerCase().includes(search.toLowerCase().trim())
  );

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
        onPress={openPicker}
        activeOpacity={0.7}
      >
        <View style={styles.fieldLeft}>
          <Ionicons
            name="pricetag-outline"
            size={16}
            color={selectedBrand ? '#0284C7' : colors.subtext}
          />
          <Text
            style={[
              styles.value,
              { color: selectedBrand ? colors.text : colors.subtext },
              selectedBrand && { fontWeight: '600' },
            ]}
          >
            {selectedBrand || 'Pilih merk pakaian (Opsional)'}
          </Text>
        </View>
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
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  Pilih Merk Pakaian
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.subtext }]}>
                  Pilih dari master data atau tambah merk baru
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setVisible(false);
                  setIsAddingNew(false);
                }}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <Ionicons name="search-outline" size={16} color={colors.subtext} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Cari merk (e.g. Uniqlo, Zara, Nike)..."
                placeholderTextColor={colors.subtext}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={16} color={colors.subtext} />
                </TouchableOpacity>
              )}
            </View>

            {/* Option Tanpa Merk */}
            <TouchableOpacity
              style={[
                styles.row,
                { borderBottomColor: colors.border },
                selectedBrand === null && {
                  backgroundColor: isDark ? 'rgba(56, 189, 248, 0.1)' : '#F0F9FF',
                },
              ]}
              onPress={() => {
                onChange(null);
                setVisible(false);
              }}
            >
              <View style={styles.brandRowLeft}>
                <Ionicons name="remove-circle-outline" size={18} color={colors.subtext} />
                <Text style={[styles.rowText, { color: colors.subtext, fontStyle: 'italic' }]}>
                  Tanpa Merk / Polos
                </Text>
              </View>
              {selectedBrand === null && (
                <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
              )}
            </TouchableOpacity>

            <FlatList
              data={filteredBrands}
              keyExtractor={(b) => String(b.id)}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 240 }}
              renderItem={({ item }) => {
                const isSelected = selectedBrand === item.nama_merk;
                return (
                  <TouchableOpacity
                    style={[
                      styles.row,
                      { borderBottomColor: colors.border },
                      isSelected && {
                        backgroundColor: isDark ? 'rgba(56, 189, 248, 0.1)' : '#F0F9FF',
                      },
                    ]}
                    onPress={() => {
                      onChange(item.nama_merk);
                      setVisible(false);
                    }}
                  >
                    <View style={styles.brandRowLeft}>
                      <Ionicons name="pricetag" size={15} color="#0284C7" />
                      <Text style={[styles.rowText, { color: colors.text }]}>
                        {item.nama_merk}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />

            {/* Inline Add Brand Box */}
            {isAddingNew ? (
              <View style={[styles.inlineAddBox, { borderTopColor: colors.border }]}>
                <TextInput
                  style={[
                    styles.inlineInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Ketik nama merk baru..."
                  placeholderTextColor={colors.subtext}
                  value={newBrandName}
                  onChangeText={setNewBrandName}
                  autoFocus
                />
                <TouchableOpacity
                  style={[styles.inlineSaveBtn, { backgroundColor: colors.accent }]}
                  onPress={handleSaveNewBrand}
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
                style={[styles.addRow, { borderTopColor: colors.border }]}
                onPress={() => setIsAddingNew(true)}
              >
                <Ionicons name="add-circle" size={20} color={colors.accent} />
                <Text style={[styles.addText, { color: colors.accent }]}>
                  Tambah Merk Baru ke Master Data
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
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderWidth: 1,
  },
  fieldLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  value: { fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.55)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.md,
    maxHeight: '80%',
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    marginVertical: spacing.xs,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 1,
  },
  brandRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowText: { fontSize: 14, fontWeight: '500' },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xs,
    borderTopWidth: 1,
    marginTop: 4,
  },
  addText: { fontSize: 14, fontWeight: '700' },
  inlineAddBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    marginTop: 4,
  },
  inlineInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: 13,
  },
  inlineSaveBtn: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  inlineSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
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
