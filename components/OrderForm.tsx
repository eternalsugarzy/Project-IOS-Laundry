// components/OrderForm.tsx
import { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Platform,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { promptAndPickPhoto, deletePhoto } from '../lib/photos';
import { getAllWardrobe, WardrobeItem, createWardrobeItem } from '../db/wardrobe';
import { getAllCategories, Category } from '../db/categories';
import { WardrobeForm } from './WardrobeForm';
import { EmptyState } from './EmptyState';

export interface OrderFormValues {
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  harga_total: number;
  catatan: string | null;
  foto_struk_uri: string | null;
  selected_wardrobe_ids?: number[];
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDateDisplay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function OrderForm({
  initial,
  onSubmit,
  submitLabel,
  placeName,
  onChangePlace,
  showWardrobePicker = false,
}: {
  initial?: OrderFormValues;
  onSubmit: (values: OrderFormValues) => void;
  submitLabel: string;
  placeName?: string;
  onChangePlace?: () => void;
  showWardrobePicker?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [mulai, setMulai] = useState(initial ? fromISO(initial.tanggal_mulai) : new Date());
  const [selesai, setSelesai] = useState<Date | null>(
    initial?.tanggal_selesai ? fromISO(initial.tanggal_selesai) : null
  );
  const [showMulaiPicker, setShowMulaiPicker] = useState(false);
  const [showSelesaiPicker, setShowSelesaiPicker] = useState(false);
  const [harga, setHarga] = useState(initial ? String(initial.harga_total || '') : '');
  const [catatan, setCatatan] = useState(initial?.catatan ?? '');
  const [strukUri, setStrukUri] = useState<string | null>(initial?.foto_struk_uri ?? null);

  // State untuk pemilihan baju saat pembuatan order baru
  const [wardrobeList, setWardrobeList] = useState<WardrobeItem[]>(() => getAllWardrobe());
  const [selectedWardrobeIds, setSelectedWardrobeIds] = useState<number[]>(
    initial?.selected_wardrobe_ids ?? []
  );
  const [wardrobeModalVisible, setWardrobeModalVisible] = useState(false);
  const [wardrobeSearch, setWardrobeSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | null>(null);
  const [categories] = useState<Category[]>(() => getAllCategories());
  const [showAddNewBajuModal, setShowAddNewBajuModal] = useState(false);

  const refreshWardrobe = useCallback(() => {
    setWardrobeList(getAllWardrobe());
  }, []);

  async function handlePickStruk() {
    const uri = await promptAndPickPhoto();
    if (uri) {
      setStrukUri(uri);
    }
  }

  function handleRemoveStruk() {
    Alert.alert('Hapus Foto Struk', 'Hapus foto struk dari order ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          if (strukUri && strukUri !== initial?.foto_struk_uri) {
            await deletePhoto(strukUri);
          }
          setStrukUri(null);
        },
      },
    ]);
  }

  function toggleWardrobeSelect(id: number) {
    setSelectedWardrobeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleSubmit() {
    const numPrice = Number(harga.replace(/[^0-9]/g, '')) || 0;

    onSubmit({
      tanggal_mulai: toISO(mulai),
      tanggal_selesai: selesai ? toISO(selesai) : null,
      harga_total: numPrice,
      catatan: catatan.trim() || null,
      foto_struk_uri: strukUri,
      selected_wardrobe_ids: selectedWardrobeIds,
    });
  }

  const selectedClothes = wardrobeList.filter((w) => selectedWardrobeIds.includes(w.id));

  const filteredWardrobeForModal = wardrobeList.filter((w) => {
    const matchCat = selectedCategoryFilter === null || w.category_id === selectedCategoryFilter;
    const matchSearch =
      !wardrobeSearch.trim() ||
      w.nama_baju.toLowerCase().includes(wardrobeSearch.toLowerCase()) ||
      w.nama_kategori.toLowerCase().includes(wardrobeSearch.toLowerCase()) ||
      (w.merk && w.merk.toLowerCase().includes(wardrobeSearch.toLowerCase()));
    return matchCat && matchSearch;
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Banner Tempat Laundry */}
      {placeName && (
        <View style={styles.placeCard}>
          <View style={styles.placeIconBadge}>
            <Ionicons name="storefront" size={22} color={colors.accent} />
          </View>
          <View style={styles.placeInfo}>
            <Text style={styles.placeLabel}>Tempat Laundry</Text>
            <Text style={styles.placeName}>{placeName}</Text>
          </View>
          {onChangePlace && (
            <TouchableOpacity style={styles.changePlaceBtn} onPress={onChangePlace}>
              <Text style={styles.changePlaceText}>Ganti</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Bagian Pemilihan Baju (Saat Membuat Order Baru) */}
      {showWardrobePicker && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleWithBadge}>
              <Ionicons name="shirt-outline" size={18} color={colors.accent} />
              <Text style={styles.sectionTitle}>Pakaian Dicuci</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{selectedWardrobeIds.length} dipilih</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.pickClothesBtn}
              onPress={() => setWardrobeModalVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle" size={16} color={colors.accent} />
              <Text style={styles.pickClothesText}>Pilih Baju</Text>
            </TouchableOpacity>
          </View>

          {selectedClothes.length > 0 ? (
            <View style={styles.selectedClothesList}>
              {selectedClothes.map((item) => (
                <View key={item.id} style={styles.selectedClothRow}>
                  {item.foto_uri ? (
                    <Image source={{ uri: item.foto_uri }} style={styles.clothThumb} />
                  ) : (
                    <View style={[styles.clothThumb, styles.clothThumbEmpty]}>
                      <Ionicons name="shirt-outline" size={16} color={colors.subtext} />
                    </View>
                  )}
                  <View style={styles.clothInfo}>
                    <Text style={styles.clothName}>{item.nama_baju}</Text>
                    <View style={styles.clothTagsRow}>
                      <View style={styles.tagKategori}>
                        <Text style={styles.tagKategoriText}>{item.nama_kategori}</Text>
                      </View>
                      {item.merk ? (
                        <View style={styles.tagMerk}>
                          <Text style={styles.tagMerkText}>{item.merk}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => toggleWardrobeSelect(item.id)}
                    style={styles.removeClothBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={20} color={colors.subtext} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <TouchableOpacity
              style={styles.emptyClothesBox}
              onPress={() => setWardrobeModalVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.emptyIconCircle}>
                <Ionicons name="shirt-outline" size={22} color={colors.accent} />
              </View>
              <Text style={styles.emptyClothesText}>Belum ada baju yang dipilih</Text>
              <Text style={styles.emptyClothesSub}>Ketuk di sini untuk memilih dari lemari Anda</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Tanggal Mulai & Estimasi Selesai */}
      <View style={styles.sectionCard}>
        <Text style={styles.cardHeaderTitle}>WAKTU & ESTIMASI</Text>

        <View style={styles.dateRow}>
          {/* Tanggal Mulai */}
          <View style={styles.dateCol}>
            <Text style={styles.fieldLabel}>Tanggal Mulai</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowMulaiPicker(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="calendar" size={18} color={colors.accent} />
              <Text style={styles.dateValueText}>{formatDateDisplay(toISO(mulai))}</Text>
            </TouchableOpacity>
          </View>

          {/* Tanggal Selesai */}
          <View style={styles.dateCol}>
            <Text style={styles.fieldLabel}>Estimasi Selesai</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowSelesaiPicker(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="time" size={18} color="#0284C7" />
              <Text style={[styles.dateValueText, !selesai && { color: colors.subtext }]}>
                {selesai ? formatDateDisplay(toISO(selesai)) : 'Pilih tanggal'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {selesai && (
          <TouchableOpacity style={styles.clearSelesaiBtn} onPress={() => setSelesai(null)}>
            <Ionicons name="close-circle" size={14} color={colors.danger} />
            <Text style={styles.clearSelesaiText}>Hapus estimasi selesai</Text>
          </TouchableOpacity>
        )}

        {/* Modal Picker Tanggal Mulai */}
        {showMulaiPicker && (
          <Modal transparent animationType="fade" visible={showMulaiPicker}>
            <View style={styles.datePickerOverlay}>
              <View style={styles.datePickerModalCard}>
                <View style={styles.datePickerHeader}>
                  <Text style={styles.datePickerTitle}>Pilih Tanggal Mulai</Text>
                  <TouchableOpacity onPress={() => setShowMulaiPicker(false)}>
                    <Text style={styles.datePickerDoneText}>Selesai</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={mulai}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  themeVariant="light"
                  textColor="#1A1A1A"
                  accentColor={colors.accent}
                  onChange={(_, date) => {
                    if (Platform.OS !== 'ios') setShowMulaiPicker(false);
                    if (date) setMulai(date);
                  }}
                />
              </View>
            </View>
          </Modal>
        )}

        {/* Modal Picker Tanggal Selesai */}
        {showSelesaiPicker && (
          <Modal transparent animationType="fade" visible={showSelesaiPicker}>
            <View style={styles.datePickerOverlay}>
              <View style={styles.datePickerModalCard}>
                <View style={styles.datePickerHeader}>
                  <Text style={styles.datePickerTitle}>Pilih Estimasi Selesai</Text>
                  <TouchableOpacity onPress={() => setShowSelesaiPicker(false)}>
                    <Text style={styles.datePickerDoneText}>Selesai</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={selesai ?? new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  themeVariant="light"
                  textColor="#1A1A1A"
                  accentColor={colors.accent}
                  onChange={(_, date) => {
                    if (Platform.OS !== 'ios') setShowSelesaiPicker(false);
                    if (date) setSelesai(date);
                  }}
                />
              </View>
            </View>
          </Modal>
        )}
      </View>

      {/* Rincian Biaya & Catatan */}
      <View style={styles.sectionCard}>
        <Text style={styles.cardHeaderTitle}>BIAYA & CATATAN</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.fieldLabel}>Total Harga (Rp)</Text>
          <View style={styles.priceInputWrapper}>
            <Text style={styles.currencyPrefix}>Rp</Text>
            <TextInput
              style={styles.priceInput}
              value={harga}
              onChangeText={setHarga}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.subtext}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.fieldLabel}>Catatan Tambahan (Opsional)</Text>
          <TextInput
            style={[styles.inputField, styles.multilineInput]}
            value={catatan}
            onChangeText={setCatatan}
            placeholder="Contoh: Baju putih dipisah, jangan disetrika kancingnya"
            placeholderTextColor={colors.subtext}
            multiline
            numberOfLines={3}
          />
        </View>
      </View>

      {/* Foto Struk Laundry */}
      <View style={styles.sectionCard}>
        <Text style={styles.cardHeaderTitle}>FOTO STRUK / NOTA (OPSIONAL)</Text>

        {strukUri ? (
          <View style={styles.strukPreviewBox}>
            <Image source={{ uri: strukUri }} style={styles.strukImage} />
            <View style={styles.strukActions}>
              <TouchableOpacity style={styles.strukActionBtn} onPress={handlePickStruk}>
                <Ionicons name="camera" size={16} color={colors.accent} />
                <Text style={styles.strukActionText}>Ganti Foto</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.strukActionBtn, { borderColor: '#FCA5A5' }]}
                onPress={handleRemoveStruk}
              >
                <Ionicons name="trash" size={16} color={colors.danger} />
                <Text style={[styles.strukActionText, { color: colors.danger }]}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.strukPlaceholder} onPress={handlePickStruk}>
            <View style={styles.strukIconCircle}>
              <Ionicons name="receipt-outline" size={24} color={colors.accent} />
            </View>
            <Text style={styles.strukTitle}>Foto Struk / Nota Laundry</Text>
            <Text style={styles.strukSubtitle}>Simpan bukti nota dan nomor cucian Anda</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Submit Button */}
      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.8}>
        <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
        <Text style={styles.submitBtnText}>{submitLabel}</Text>
      </TouchableOpacity>

      {/* Modal Multi-Select Baju dengan Safe Area Fix Permanen */}
      <Modal
        visible={wardrobeModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setWardrobeModalVisible(false)}
      >
        <View
          style={[
            styles.modalSafeContainer,
            {
              paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
              paddingBottom: safeBottomPadding,
            },
          ]}
        >
          {/* Header Modal */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalHeaderTitle}>Pilih Baju untuk Order</Text>
              <Text style={styles.modalHeaderSubtitle}>
                {selectedWardrobeIds.length} pakaian telah dipilih
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setWardrobeModalVisible(false)}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.modalSearchBox}>
            <Ionicons name="search-outline" size={18} color={colors.subtext} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Cari nama pakaian atau merk..."
              placeholderTextColor={colors.subtext}
              value={wardrobeSearch}
              onChangeText={setWardrobeSearch}
            />
            {wardrobeSearch.length > 0 && (
              <TouchableOpacity onPress={() => setWardrobeSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.subtext} />
              </TouchableOpacity>
            )}
          </View>

          {/* Category Filter Chips */}
          <View style={{ maxHeight: 44, marginVertical: 4 }}>
            <FlatList
              horizontal
              data={[{ id: 0, nama_kategori: 'Semua' } as Category, ...categories]}
              keyExtractor={(c) => String(c.id)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.modalChipsRow}
              renderItem={({ item }) => {
                const isAll = item.id === 0;
                const isSelected = isAll
                  ? selectedCategoryFilter === null
                  : selectedCategoryFilter === item.id;
                return (
                  <TouchableOpacity
                    onPress={() => setSelectedCategoryFilter(isAll ? null : item.id)}
                    style={[styles.modalChip, isSelected && styles.modalChipActive]}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.modalChipText, isSelected && styles.modalChipTextActive]}>
                      {item.nama_kategori}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>

          {/* Clothes List */}
          <FlatList
            data={filteredWardrobeForModal}
            keyExtractor={(w) => String(w.id)}
            contentContainerStyle={styles.modalWardrobeList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="shirt-outline"
                title="Baju tidak ditemukan"
                subtitle="Tambah pakaian baru ke lemari untuk dipilih."
              />
            }
            renderItem={({ item }) => {
              const isChecked = selectedWardrobeIds.includes(item.id);
              return (
                <TouchableOpacity
                  style={[styles.modalItemCard, isChecked && styles.modalItemCardChecked]}
                  onPress={() => toggleWardrobeSelect(item.id)}
                  activeOpacity={0.7}
                >
                  {item.foto_uri ? (
                    <Image source={{ uri: item.foto_uri }} style={styles.modalItemThumb} />
                  ) : (
                    <View style={[styles.modalItemThumb, styles.clothThumbEmpty]}>
                      <Ionicons name="shirt-outline" size={22} color={colors.subtext} />
                    </View>
                  )}
                  <View style={styles.modalItemInfo}>
                    <Text style={styles.modalItemName} numberOfLines={1}>
                      {item.nama_baju}
                    </Text>
                    <View style={styles.modalItemTagsRow}>
                      <View style={styles.tagKategori}>
                        <Text style={styles.tagKategoriText}>{item.nama_kategori}</Text>
                      </View>
                      {item.merk ? (
                        <View style={styles.tagMerk}>
                          <Ionicons name="pricetag" size={10} color="#0284C7" />
                          <Text style={styles.tagMerkText}>{item.merk}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <Ionicons
                    name={isChecked ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={isChecked ? colors.accent : colors.subtext}
                  />
                </TouchableOpacity>
              );
            }}
          />

          {/* Modal Footer Actions */}
          <View style={[styles.modalFooter, { paddingBottom: safeBottomPadding }]}>
            <TouchableOpacity
              style={styles.modalAddNewBtn}
              onPress={() => setShowAddNewBajuModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle" size={18} color={colors.accent} />
              <Text style={styles.modalAddNewText}>Tambah Baju Baru</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalDoneBtn}
              onPress={() => setWardrobeModalVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalDoneText}>Selesai ({selectedWardrobeIds.length})</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sub-modal untuk Tambah Baju Baru dari Dalam Picker */}
        <Modal
          visible={showAddNewBajuModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowAddNewBajuModal(false)}
        >
          <View
            style={[
              styles.modalSafeContainer,
              {
                paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
                paddingBottom: safeBottomPadding,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalHeaderTitle}>Tambah Baju ke Lemari</Text>
                <Text style={styles.modalHeaderSubtitle}>
                  Baju baru akan otomatis dipilih untuk order ini
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowAddNewBajuModal(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <WardrobeForm
              submitLabel="Simpan & Pilih"
              onSubmit={(input) => {
                const created = createWardrobeItem(input);
                refreshWardrobe();
                setSelectedWardrobeIds((prev) => [...prev, created.id]);
                setShowAddNewBajuModal(false);
              }}
            />
          </View>
        </Modal>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  placeIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  placeInfo: {
    flex: 1,
  },
  placeLabel: {
    fontSize: 11,
    color: colors.subtext,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  placeName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  changePlaceBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  changePlaceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.subtext,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  countBadge: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  countBadgeText: {
    fontSize: 11,
    color: colors.accent,
    fontWeight: '600',
  },
  pickClothesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: '#E6F4FE',
  },
  pickClothesText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  selectedClothesList: {
    gap: 6,
    marginTop: 4,
  },
  selectedClothRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 8,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clothThumb: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: '#E5E7EB',
  },
  clothThumbEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  clothInfo: {
    flex: 1,
    gap: 2,
  },
  clothName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  clothTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tagKategori: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  tagKategoriText: {
    fontSize: 10,
    color: colors.accent,
    fontWeight: '600',
  },
  tagMerk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  tagMerkText: {
    fontSize: 10,
    color: '#0284C7',
    fontWeight: '600',
  },
  removeClothBtn: {
    padding: 4,
  },
  emptyClothesBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: radius.sm,
    gap: 4,
    backgroundColor: colors.background,
  },
  emptyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyClothesText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  emptyClothesSub: {
    fontSize: 11,
    color: colors.subtext,
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dateCol: {
    flex: 1,
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateValueText: {
    fontSize: 13,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  clearSelesaiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  clearSelesaiText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '500',
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  datePickerModalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.sm,
  },
  datePickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  datePickerDoneText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.accent,
  },
  inputGroup: {
    gap: 4,
  },
  priceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  currencyPrefix: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.subtext,
    marginRight: 6,
  },
  priceInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  inputField: {
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  strukPreviewBox: {
    gap: spacing.xs,
  },
  strukImage: {
    width: '100%',
    height: 180,
    borderRadius: radius.sm,
    backgroundColor: '#F3F4F6',
  },
  strukActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  strukActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  strukActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
  },
  strukPlaceholder: {
    height: 120,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  strukIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  strukTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  strukSubtitle: {
    fontSize: 11,
    color: colors.subtext,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 15,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  modalSafeContainer: {
    flex: 1,
    backgroundColor: colors.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  modalHeaderSubtitle: {
    fontSize: 12,
    color: colors.subtext,
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalSearchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  modalChipsRow: {
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  modalChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  modalChipText: {
    fontSize: 12,
    color: colors.subtext,
    fontWeight: '500',
  },
  modalChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalWardrobeList: {
    padding: spacing.md,
    gap: spacing.sm,
    paddingBottom: 100,
  },
  modalItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalItemCardChecked: {
    borderColor: colors.accent,
    backgroundColor: '#F0FDF4',
  },
  modalItemThumb: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: '#F3F4F6',
  },
  modalItemInfo: {
    flex: 1,
    gap: 2,
  },
  modalItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  modalItemTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  modalFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalAddNewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: '#E6F4FE',
  },
  modalAddNewText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
  },
  modalDoneBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  modalDoneText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
