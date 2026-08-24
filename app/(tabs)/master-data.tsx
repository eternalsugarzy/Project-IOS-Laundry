// app/(tabs)/master-data.tsx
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
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  Category,
} from '../../db/categories';
import {
  getAllPlaces,
  deletePlace,
  toggleFavoritePlace,
  createPlace,
  Place,
} from '../../db/places';
import { deletePhoto } from '../../lib/photos';
import { db } from '../../db/client';
import { PlaceForm } from '../../components/PlaceForm';
import { EmptyState } from '../../components/EmptyState';

type MasterTab = 'kategori' | 'lokasi';

export default function MasterDataScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [activeTab, setActiveTab] = useState<MasterTab>('kategori');

  // State Kategori
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<number, number>>({});
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [catEditing, setCatEditing] = useState<Category | null>(null);
  const [catInputName, setCatInputName] = useState('');

  // State Lokasi Laundry
  const [places, setPlaces] = useState<Place[]>([]);
  const [placeSearch, setPlaceSearch] = useState('');
  const [showAddPlaceModal, setShowAddPlaceModal] = useState(false);

  const loadData = useCallback(() => {
    const cats = getAllCategories();
    setCategories(cats);
    setPlaces(getAllPlaces());

    const counts: Record<number, number> = {};
    for (const c of cats) {
      const row = db.getFirstSync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM laundry_wardrobe WHERE category_id = ?',
        [c.id]
      );
      counts[c.id] = row?.cnt ?? 0;
    }
    setCategoryCounts(counts);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Handlers Kategori
  function openAddCategory() {
    setCatEditing(null);
    setCatInputName('');
    setCatModalVisible(true);
  }

  function openEditCategory(category: Category) {
    setCatEditing(category);
    setCatInputName(category.nama_kategori);
    setCatModalVisible(true);
  }

  function handleSaveCategory() {
    const trimmed = catInputName.trim();
    if (!trimmed) {
      Alert.alert('Perhatian', 'Nama kategori tidak boleh kosong.');
      return;
    }

    try {
      if (catEditing) {
        updateCategory(catEditing.id, trimmed);
      } else {
        createCategory(trimmed);
      }
      setCatModalVisible(false);
      setCatInputName('');
      setCatEditing(null);
      loadData();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }

  function handleDeleteCategory(category: Category) {
    Alert.alert('Hapus Kategori', `Yakin ingin menghapus kategori "${category.nama_kategori}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          try {
            deleteCategory(category.id);
            loadData();
          } catch (err) {
            Alert.alert('Gagal Menghapus', (err as Error).message);
          }
        },
      },
    ]);
  }

  // Handlers Lokasi Laundry
  function handleToggleFavorite(place: Place) {
    toggleFavoritePlace(place.id);
    loadData();
  }

  function handleDeletePlace(place: Place) {
    Alert.alert('Hapus Tempat Laundry', `Hapus "${place.nama_tempat}" dari daftar?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            const { deletedPhotoUri } = deletePlace(place.id);
            if (deletedPhotoUri) {
              await deletePhoto(deletedPhotoUri);
            }
            loadData();
          } catch (err) {
            Alert.alert('Gagal Menghapus', (err as Error).message);
          }
        },
      },
    ]);
  }

  const filteredPlaces = places.filter(
    (p) =>
      p.nama_tempat.toLowerCase().includes(placeSearch.toLowerCase()) ||
      (p.alamat && p.alamat.toLowerCase().includes(placeSearch.toLowerCase()))
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Segmented Control / Tab Switcher */}
      <View
        style={[
          styles.segmentContainer,
          {
            backgroundColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            activeTab === 'kategori' && {
              backgroundColor: colors.accent,
              shadowColor: colors.accent,
            },
          ]}
          onPress={() => setActiveTab('kategori')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="pricetags-outline"
            size={18}
            color={activeTab === 'kategori' ? '#FFFFFF' : colors.subtext}
          />
          <Text
            style={[
              styles.segmentText,
              {
                color: activeTab === 'kategori' ? '#FFFFFF' : colors.subtext,
                fontWeight: activeTab === 'kategori' ? '700' : '500',
              },
            ]}
          >
            Kategori ({categories.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            activeTab === 'lokasi' && {
              backgroundColor: colors.accent,
              shadowColor: colors.accent,
            },
          ]}
          onPress={() => setActiveTab('lokasi')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="storefront-outline"
            size={18}
            color={activeTab === 'lokasi' ? '#FFFFFF' : colors.subtext}
          />
          <Text
            style={[
              styles.segmentText,
              {
                color: activeTab === 'lokasi' ? '#FFFFFF' : colors.subtext,
                fontWeight: activeTab === 'lokasi' ? '700' : '500',
              },
            ]}
          >
            Tempat Laundry ({places.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Konten Tab 1: Kategori */}
      {activeTab === 'kategori' && (
        <View style={styles.tabContent}>
          <FlatList
            data={categories}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="pricetag-outline"
                title="Belum ada kategori"
                subtitle="Tambahkan kategori pakaian seperti Kaos, Kemeja, Celana, dll."
              />
            }
            renderItem={({ item }) => (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.categoryIconBadge, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="shirt-outline" size={20} color={colors.accent} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {item.nama_kategori}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: colors.subtext }]}>
                    {categoryCounts[item.id] ?? 0} pakaian terdaftar
                  </Text>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionIconButton}
                    onPress={() => openEditCategory(item)}
                  >
                    <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
                  </TouchableOpacity>
                  {item.nama_kategori !== 'Lainnya' && (
                    <TouchableOpacity
                      style={styles.actionIconButton}
                      onPress={() => handleDeleteCategory(item)}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          />

          <TouchableOpacity
            style={[
              styles.floatingAddButton,
              {
                backgroundColor: colors.accent,
                shadowColor: colors.accent,
              },
            ]}
            onPress={openAddCategory}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
            <Text style={styles.floatingAddText}>Tambah Kategori</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Konten Tab 2: Lokasi Laundry */}
      {activeTab === 'lokasi' && (
        <View style={styles.tabContent}>
          {places.length > 0 && (
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={colors.subtext} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Cari tempat laundry / alamat..."
                placeholderTextColor={colors.subtext}
                value={placeSearch}
                onChangeText={setPlaceSearch}
              />
              {placeSearch.length > 0 && (
                <TouchableOpacity onPress={() => setPlaceSearch('')}>
                  <Ionicons name="close-circle" size={18} color={colors.subtext} />
                </TouchableOpacity>
              )}
            </View>
          )}

          <FlatList
            data={filteredPlaces}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="storefront-outline"
                title="Belum ada tempat laundry"
                subtitle="Tambahkan lokasi laundry langganan Anda."
              />
            }
            renderItem={({ item }) => (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: item.is_favorite
                      ? isDark
                        ? '#854D0E'
                        : '#FDE68A'
                      : colors.border,
                  },
                  item.is_favorite
                    ? { backgroundColor: isDark ? 'rgba(234, 179, 8, 0.08)' : '#FEFCE8' }
                    : null,
                ]}
              >
                <View style={[styles.categoryIconBadge, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="business-outline" size={22} color={colors.accent} />
                </View>
                <View style={styles.cardInfo}>
                  <View style={styles.placeTitleRow}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      {item.nama_tempat}
                    </Text>
                    {item.is_favorite ? (
                      <Ionicons name="star" size={15} color="#EAB308" />
                    ) : null}
                  </View>

                  {/* Rating Stars Bar */}
                  <View style={styles.ratingStarsRow}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Ionicons
                        key={s}
                        name={s <= (item.rating || 5) ? 'star' : 'star-outline'}
                        size={12}
                        color={s <= (item.rating || 5) ? '#EAB308' : '#94A3B8'}
                      />
                    ))}
                    <Text style={[styles.ratingText, { color: colors.subtext }]}>
                      ({item.rating || 5}.0)
                    </Text>
                  </View>

                  {item.alamat ? (
                    <Text style={[styles.cardSubtitle, { color: colors.subtext }]} numberOfLines={1}>
                      {item.alamat}
                    </Text>
                  ) : (
                    <Text
                      style={[
                        styles.cardSubtitle,
                        { color: colors.subtext, fontStyle: 'italic' },
                      ]}
                    >
                      Alamat belum diatur
                    </Text>
                  )}

                  {(item.jam_buka || item.jam_tutup) && (
                    <View style={styles.timeBadge}>
                      <Ionicons name="time-outline" size={12} color={colors.subtext} />
                      <Text style={[styles.timeText, { color: colors.subtext }]}>
                        {item.jam_buka || '-'} - {item.jam_tutup || '-'}
                      </Text>
                    </View>
                  )}

                  {item.review ? (
                    <View
                      style={[
                        styles.reviewBadge,
                        { backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#E0F2FE' },
                      ]}
                    >
                      <Ionicons name="chatbox-ellipses-outline" size={11} color={colors.accent} />
                      <Text
                        style={[styles.reviewText, { color: colors.accent }]}
                        numberOfLines={1}
                      >
                        {item.review}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionIconButton}
                    onPress={() => handleToggleFavorite(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={item.is_favorite ? 'star' : 'star-outline'}
                      size={19}
                      color={item.is_favorite ? '#EAB308' : colors.subtext}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionIconButton}
                    onPress={() => handleDeletePlace(item)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />

          <TouchableOpacity
            style={[
              styles.floatingAddButton,
              {
                backgroundColor: colors.accent,
                shadowColor: colors.accent,
              },
            ]}
            onPress={() => setShowAddPlaceModal(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
            <Text style={styles.floatingAddText}>Tambah Tempat Laundry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Consistent Modal Tambah/Edit Kategori dengan PageSheet & Safe Insets */}
      <Modal
        visible={catModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCatModalVisible(false)}
      >
        <View
          style={[
            styles.modalSafeContainer,
            {
              backgroundColor: colors.card,
              paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
              paddingBottom: safeBottomPadding,
            },
          ]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[styles.modalHeaderTitle, { color: colors.text }]}>
                {catEditing ? 'Ubah Kategori' : 'Kategori Baju Baru'}
              </Text>
              <Text style={[styles.modalHeaderSubtitle, { color: colors.subtext }]}>
                {catEditing ? 'Perbarui nama kategori pakaian' : 'Kelompokkan jenis pakaian Anda'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setCatModalVisible(false)}
              style={[styles.modalCloseBtn, { backgroundColor: colors.background }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: spacing.md, gap: spacing.md }}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Nama Kategori</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Contoh: Kaos, Kemeja, Celana Jeans, Jaket"
              placeholderTextColor={colors.subtext}
              value={catInputName}
              onChangeText={setCatInputName}
              autoFocus
            />

            <TouchableOpacity
              style={[
                styles.modalSubmitBtn,
                {
                  backgroundColor: colors.accent,
                  shadowColor: colors.accent,
                },
              ]}
              onPress={handleSaveCategory}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.modalSubmitText}>Simpan Kategori</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Consistent Modal Tambah Tempat Laundry dengan PageSheet & Safe Insets */}
      <Modal
        visible={showAddPlaceModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddPlaceModal(false)}
      >
        <View
          style={[
            styles.modalSafeContainer,
            {
              backgroundColor: colors.background,
              paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
              paddingBottom: safeBottomPadding,
            },
          ]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <View>
              <Text style={[styles.modalHeaderTitle, { color: colors.text }]}>
                Tempat Laundry Baru
              </Text>
              <Text style={[styles.modalHeaderSubtitle, { color: colors.subtext }]}>
                Daftarkan tempat laundry langganan Anda
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAddPlaceModal(false)}
              style={[styles.modalCloseBtn, { backgroundColor: colors.background }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <PlaceForm
            submitLabel="Simpan Tempat Laundry"
            onSubmit={(input) => {
              createPlace(input);
              setShowAddPlaceModal(false);
              loadData();
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    padding: 4,
    borderRadius: radius.md,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    gap: 6,
    borderRadius: radius.sm,
  },
  segmentText: {
    fontSize: 13,
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  listContainer: {
    paddingBottom: 110,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  categoryIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  placeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  ratingStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginVertical: 1,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 3,
  },
  cardSubtitle: {
    fontSize: 12,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  timeText: {
    fontSize: 11,
  },
  reviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  reviewText: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 2,
    alignItems: 'center',
  },
  actionIconButton: {
    padding: 7,
    borderRadius: radius.sm,
  },
  floatingAddButton: {
    position: 'absolute',
    bottom: 95,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingVertical: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  floatingAddText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalSafeContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  modalHeaderSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: radius.sm,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.xs,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
