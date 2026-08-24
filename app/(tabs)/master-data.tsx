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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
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
  Place,
} from '../../db/places';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

type MasterTab = 'kategori' | 'lokasi';

export default function MasterDataScreen() {
  const [activeTab, setActiveTab] = useState<MasterTab>('kategori');

  // State Kategori
  const [categories, setCategories] = useState<Category[]>([]);
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [catEditing, setCatEditing] = useState<Category | null>(null);
  const [catInputName, setCatInputName] = useState('');

  // State Lokasi Laundry
  const [places, setPlaces] = useState<Place[]>([]);
  const [placeSearch, setPlaceSearch] = useState('');

  const loadData = useCallback(() => {
    setCategories(getAllCategories());
    setPlaces(getAllPlaces());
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
    <View style={styles.container}>
      {/* Segmented Control / Tab Switcher */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'kategori' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('kategori')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="pricetags-outline"
            size={18}
            color={activeTab === 'kategori' ? '#FFFFFF' : colors.subtext}
          />
          <Text style={[styles.segmentText, activeTab === 'kategori' && styles.segmentTextActive]}>
            Kategori Baju ({categories.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'lokasi' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('lokasi')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="storefront-outline"
            size={18}
            color={activeTab === 'lokasi' ? '#FFFFFF' : colors.subtext}
          />
          <Text style={[styles.segmentText, activeTab === 'lokasi' && styles.segmentTextActive]}>
            Lokasi Laundry ({places.length})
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
              <View style={styles.card}>
                <View style={styles.categoryIconBadge}>
                  <Ionicons name="shirt-outline" size={20} color={colors.accent} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle}>{item.nama_kategori}</Text>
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

          <TouchableOpacity style={styles.floatingAddButton} onPress={openAddCategory}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
            <Text style={styles.floatingAddText}>Tambah Kategori</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Konten Tab 2: Lokasi Laundry */}
      {activeTab === 'lokasi' && (
        <View style={styles.tabContent}>
          {places.length > 0 && (
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.subtext} />
              <TextInput
                style={styles.searchInput}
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
              <TouchableOpacity
                style={[styles.card, item.is_favorite ? styles.favoriteCard : null]}
                activeOpacity={0.7}
                onPress={() => router.push(`/tempat/${item.id}`)}
              >
                <View style={[styles.categoryIconBadge, { backgroundColor: '#E0F2FE' }]}>
                  <Ionicons name="business-outline" size={22} color="#0284C7" />
                </View>
                <View style={styles.cardInfo}>
                  <View style={styles.placeTitleRow}>
                    <Text style={styles.cardTitle}>{item.nama_tempat}</Text>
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
                        color={s <= (item.rating || 5) ? '#EAB308' : '#D1D5DB'}
                      />
                    ))}
                    <Text style={styles.ratingText}>({item.rating || 5}.0)</Text>
                  </View>

                  {item.alamat ? (
                    <Text style={styles.cardSubtitle} numberOfLines={1}>
                      {item.alamat}
                    </Text>
                  ) : (
                    <Text style={[styles.cardSubtitle, { fontStyle: 'italic' }]}>
                      Alamat belum diatur
                    </Text>
                  )}

                  {(item.jam_buka || item.jam_tutup) && (
                    <View style={styles.timeBadge}>
                      <Ionicons name="time-outline" size={12} color={colors.subtext} />
                      <Text style={styles.timeText}>
                        {item.jam_buka || '-'} - {item.jam_tutup || '-'}
                      </Text>
                    </View>
                  )}

                  {item.review ? (
                    <View style={styles.reviewBadge}>
                      <Ionicons name="chatbox-ellipses-outline" size={11} color="#0284C7" />
                      <Text style={styles.reviewText} numberOfLines={1}>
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
                    onPress={() => router.push(`/tempat/${item.id}`)}
                  >
                    <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionIconButton}
                    onPress={() => handleDeletePlace(item)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            )}
          />

          <TouchableOpacity
            style={styles.floatingAddButton}
            onPress={() => router.push('/tempat/new')}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
            <Text style={styles.floatingAddText}>Tambah Tempat Laundry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal Input Kategori */}
      <Modal
        visible={catModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCatModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {catEditing ? 'Ubah Nama Kategori' : 'Tambah Kategori Baru'}
              </Text>
              <TouchableOpacity onPress={() => setCatModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.subtext} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Contoh: Kaos, Celana Jeans, Sprei"
              placeholderTextColor={colors.subtext}
              value={catInputName}
              onChangeText={setCatInputName}
              autoFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setCatModalVisible(false)}
              >
                <Text style={styles.modalBtnCancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalBtnSave}
                onPress={handleSaveCategory}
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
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
    paddingVertical: 8,
    gap: 6,
    borderRadius: radius.sm,
  },
  segmentBtnActive: {
    backgroundColor: colors.accent,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.subtext,
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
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
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  listContainer: {
    paddingBottom: 80,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  favoriteCard: {
    borderColor: '#FDE68A',
    backgroundColor: '#FEFCE8',
  },
  categoryIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E6F4FE',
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
    color: colors.text,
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
    color: colors.subtext,
    marginLeft: 3,
  },
  cardSubtitle: {
    fontSize: 12,
    color: colors.subtext,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  timeText: {
    fontSize: 11,
    color: colors.subtext,
  },
  reviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 3,
    alignSelf: 'flex-start',
  },
  reviewText: {
    fontSize: 10,
    color: '#0284C7',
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
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  floatingAddText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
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
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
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
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  modalBtnCancel: {
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  modalBtnCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.subtext,
  },
  modalBtnSave: {
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  modalBtnSaveText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
