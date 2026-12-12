// app/(tabs)/master-data.tsx — v2.0: tab terlihat di navigasi bawah.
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
  getAllBrands,
  createBrand,
  updateBrand,
  deleteBrand,
  getBrandUsageCount,
  Brand,
} from '../../db/brands';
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

type MasterTab = 'kategori' | 'merk' | 'lokasi';

export default function MasterDataScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [activeTab, setActiveTab] = useState<MasterTab>('kategori');

  // State Kategori
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<number, number>>({});
  const [catSearch, setCatSearch] = useState('');
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [catEditing, setCatEditing] = useState<Category | null>(null);
  const [catInputName, setCatInputName] = useState('');

  // State Merk
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandCounts, setBrandCounts] = useState<Record<string, number>>({});
  const [brandSearch, setBrandSearch] = useState('');
  const [brandModalVisible, setBrandModalVisible] = useState(false);
  const [brandEditing, setBrandEditing] = useState<Brand | null>(null);
  const [brandInputName, setBrandInputName] = useState('');

  // State Lokasi Laundry
  const [places, setPlaces] = useState<Place[]>([]);
  const [placeSearch, setPlaceSearch] = useState('');
  const [showAddPlaceModal, setShowAddPlaceModal] = useState(false);

  const loadData = useCallback(() => {
    // 1. Categories
    const cats = getAllCategories();
    setCategories(cats);
    const cCounts: Record<number, number> = {};
    for (const c of cats) {
      const row = db.getFirstSync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM laundry_wardrobe WHERE category_id = ?',
        [c.id]
      );
      cCounts[c.id] = row?.cnt ?? 0;
    }
    setCategoryCounts(cCounts);

    // 2. Brands
    const brs = getAllBrands();
    setBrands(brs);
    const bCounts: Record<string, number> = {};
    for (const b of brs) {
      bCounts[b.nama_merk] = getBrandUsageCount(b.nama_merk);
    }
    setBrandCounts(bCounts);

    // 3. Places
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

  // Handlers Merk
  function openAddBrand() {
    setBrandEditing(null);
    setBrandInputName('');
    setBrandModalVisible(true);
  }

  function openEditBrand(brand: Brand) {
    setBrandEditing(brand);
    setBrandInputName(brand.nama_merk);
    setBrandModalVisible(true);
  }

  function handleSaveBrand() {
    const trimmed = brandInputName.trim();
    if (!trimmed) {
      Alert.alert('Perhatian', 'Nama merk tidak boleh kosong.');
      return;
    }

    try {
      if (brandEditing) {
        updateBrand(brandEditing.id, trimmed);
      } else {
        createBrand(trimmed);
      }
      setBrandModalVisible(false);
      setBrandInputName('');
      setBrandEditing(null);
      loadData();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }

  function handleDeleteBrand(brand: Brand) {
    const count = brandCounts[brand.nama_merk] ?? 0;
    const warning =
      count > 0
        ? `Terdapat ${count} pakaian yang menggunakan merk "${brand.nama_merk}". Jika dihapus, label merk pada pakaian akan tetap tersimpan tetapi tidak muncul di master data.`
        : `Yakin ingin menghapus merk "${brand.nama_merk}"?`;

    Alert.alert('Hapus Merk', warning, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          try {
            deleteBrand(brand.id);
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

  // Filter Search
  const filteredCategories = categories.filter((c) =>
    c.nama_kategori.toLowerCase().includes(catSearch.toLowerCase().trim())
  );

  const filteredBrands = brands.filter((b) =>
    b.nama_merk.toLowerCase().includes(brandSearch.toLowerCase().trim())
  );

  const filteredPlaces = places.filter(
    (p) =>
      p.nama_tempat.toLowerCase().includes(placeSearch.toLowerCase().trim()) ||
      (p.alamat && p.alamat.toLowerCase().includes(placeSearch.toLowerCase().trim())) ||
      (p.review && p.review.toLowerCase().includes(placeSearch.toLowerCase().trim()))
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          Master Data
        </Text>
        <Text style={[styles.subtitle, { color: colors.subtext }]}>
          Kategori, merk, dan tempat laundry.
        </Text>
      </View>

      {/* Segmented pill: Kategori / Merk / Tempat */}
      <View
        style={[
          styles.segmentContainer,
          {
            backgroundColor: colors.surfaceMuted,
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
            name="shirt-outline"
            size={16}
            color={activeTab === 'kategori' ? colors.onAccent : colors.subtext}
          />
          <Text
            style={[
              styles.segmentText,
              {
                color: activeTab === 'kategori' ? colors.onAccent : colors.subtext,
                fontWeight: activeTab === 'kategori' ? '700' : '600',
              },
            ]}
          >
            Kategori ({categories.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            activeTab === 'merk' && {
              backgroundColor: colors.accent,
              shadowColor: colors.accent,
            },
          ]}
          onPress={() => setActiveTab('merk')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="pricetags-outline"
            size={16}
            color={activeTab === 'merk' ? colors.onAccent : colors.subtext}
          />
          <Text
            style={[
              styles.segmentText,
              {
                color: activeTab === 'merk' ? colors.onAccent : colors.subtext,
                fontWeight: activeTab === 'merk' ? '700' : '600',
              },
            ]}
          >
            Merk ({brands.length})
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
            size={16}
            color={activeTab === 'lokasi' ? colors.onAccent : colors.subtext}
          />
          <Text
            style={[
              styles.segmentText,
              {
                color: activeTab === 'lokasi' ? colors.onAccent : colors.subtext,
                fontWeight: activeTab === 'lokasi' ? '700' : '600',
              },
            ]}
          >
            Tempat ({places.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: KATEGORI */}
      {/* ========================================================================= */}
      {activeTab === 'kategori' && (
        <View style={styles.tabContent}>
          {/* Header Action Bar: Tambah Kategori (Di Atas, Rapi & Tidak Menutupi List) */}
          <View style={styles.topActionBar}>
            <TouchableOpacity
              style={[
                styles.topAddButton,
                { backgroundColor: colors.accent, shadowColor: colors.accent },
              ]}
              onPress={openAddCategory}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle" size={18} color={colors.onAccent} />
              <Text style={[styles.topAddButtonText, { color: colors.onAccent }]}>Tambah Kategori Baru</Text>
            </TouchableOpacity>
          </View>

          {/* Search Box Kategori */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.subtext} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Cari kategori pakaian..."
              placeholderTextColor={colors.subtext}
              value={catSearch}
              onChangeText={setCatSearch}
            />
            {catSearch.length > 0 && (
              <TouchableOpacity onPress={() => setCatSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.subtext} />
              </TouchableOpacity>
            )}
          </View>

          {/* Daftar Kategori */}
          <FlatList
            data={filteredCategories}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="shirt-outline"
                title="Kategori tidak ditemukan"
                subtitle="Tambahkan kategori pakaian baru untuk melengkapi koleksi."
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
                <View style={[styles.iconBadge, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="shirt-outline" size={20} color={colors.accent} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {item.nama_kategori}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: colors.subtext }]}>
                    {categoryCounts[item.id] ?? 0} pakaian menggunakan kategori ini
                  </Text>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => openEditCategory(item)}
                  >
                    <Ionicons name="pencil-outline" size={16} color={colors.text} />
                  </TouchableOpacity>
                  {item.nama_kategori !== 'Lainnya' && (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}
                      onPress={() => handleDeleteCategory(item)}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: MERK / BRAND (FITUR BARU MASTER DATA) */}
      {/* ========================================================================= */}
      {activeTab === 'merk' && (
        <View style={styles.tabContent}>
          {/* Header Action Bar: Tambah Merk */}
          <View style={styles.topActionBar}>
            <TouchableOpacity
              style={[
                styles.topAddButton,
                { backgroundColor: colors.accent, shadowColor: colors.accent },
              ]}
              onPress={openAddBrand}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle" size={18} color={colors.onAccent} />
              <Text style={[styles.topAddButtonText, { color: colors.onAccent }]}>Tambah Merk Baru</Text>
            </TouchableOpacity>
          </View>

          {/* Search Box Merk */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.subtext} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Cari merk pakaian (Uniqlo, Zara, Nike)..."
              placeholderTextColor={colors.subtext}
              value={brandSearch}
              onChangeText={setBrandSearch}
            />
            {brandSearch.length > 0 && (
              <TouchableOpacity onPress={() => setBrandSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.subtext} />
              </TouchableOpacity>
            )}
          </View>

          {/* Daftar Merk */}
          <FlatList
            data={filteredBrands}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="pricetags-outline"
                title="Merk tidak ditemukan"
                subtitle="Tambahkan merk pakaian baru untuk dipilih pada input baju."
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
                <View
                  style={[
                    styles.iconBadge,
                    { backgroundColor: colors.accentLight },
                  ]}
                >
                  <Ionicons name="pricetag" size={18} color={colors.accent} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {item.nama_merk}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: colors.subtext }]}>
                    {brandCounts[item.nama_merk] ?? 0} pakaian di lemari
                  </Text>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => openEditBrand(item)}
                  >
                    <Ionicons name="pencil-outline" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => handleDeleteBrand(item)}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: TEMPAT LAUNDRY */}
      {/* ========================================================================= */}
      {activeTab === 'lokasi' && (
        <View style={styles.tabContent}>
          {/* Header Action Bar: Tambah Tempat */}
          <View style={styles.topActionBar}>
            <TouchableOpacity
              style={[
                styles.topAddButton,
                { backgroundColor: colors.accent, shadowColor: colors.accent },
              ]}
              onPress={() => setShowAddPlaceModal(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle" size={18} color={colors.onAccent} />
              <Text style={[styles.topAddButtonText, { color: colors.onAccent }]}>Tambah Tempat Laundry</Text>
            </TouchableOpacity>
          </View>

          {/* Search Box Tempat */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.subtext} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Cari tempat, alamat, atau review..."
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

          {/* Daftar Tempat Laundry */}
          <FlatList
            data={filteredPlaces}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="storefront-outline"
                title="Tempat laundry tidak ditemukan"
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
                <View style={[styles.iconBadge, { backgroundColor: colors.accentLight }]}>
                  <Ionicons name="business-outline" size={20} color={colors.accent} />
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
                        color={s <= (item.rating || 5) ? '#EAB308' : colors.border}
                      />
                    ))}
                    <Text style={[styles.ratingText, { color: colors.subtext }]}>
                      ({item.rating || 5}.0)
                    </Text>
                  </View>

                  {item.alamat ? (
                    <Text
                      style={[styles.cardSubtitle, { color: colors.subtext }]}
                      numberOfLines={1}
                    >
                      {item.alamat}
                    </Text>
                  ) : null}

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
                        { backgroundColor: colors.accentLight },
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
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => handleToggleFavorite(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={item.is_favorite ? 'star' : 'star-outline'}
                      size={17}
                      color={item.is_favorite ? '#EAB308' : colors.subtext}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => handleDeletePlace(item)}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: TAMBAH / EDIT KATEGORI */}
      {/* ========================================================================= */}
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
              style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceMuted }]}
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
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.onAccent} />
              <Text style={[styles.modalSubmitText, { color: colors.onAccent }]}>Simpan Kategori</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 2: TAMBAH / EDIT MERK / BRAND */}
      {/* ========================================================================= */}
      <Modal
        visible={brandModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setBrandModalVisible(false)}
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
                {brandEditing ? 'Ubah Merk Pakaian' : 'Merk Pakaian Baru'}
              </Text>
              <Text style={[styles.modalHeaderSubtitle, { color: colors.subtext }]}>
                {brandEditing
                  ? 'Perbarui nama merk di seluruh pakaian'
                  : 'Daftarkan brand favorit Anda'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setBrandModalVisible(false)}
              style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceMuted }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: spacing.md, gap: spacing.md }}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Nama Merk / Brand</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Contoh: Uniqlo, Zara, H&M, Erigo, Nike"
              placeholderTextColor={colors.subtext}
              value={brandInputName}
              onChangeText={setBrandInputName}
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
              onPress={handleSaveBrand}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.onAccent} />
              <Text style={[styles.modalSubmitText, { color: colors.onAccent }]}>Simpan Merk</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL 3: TAMBAH TEMPAT LAUNDRY */}
      {/* ========================================================================= */}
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
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: colors.border, backgroundColor: colors.card },
            ]}
          >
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
              style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceMuted }]}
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
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  subtitle: { fontSize: 14, lineHeight: 19, marginTop: 2 },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    padding: 4,
    borderRadius: 999,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 5,
    borderRadius: 999,
  },
  segmentText: {
    fontSize: 12.5,
    flexShrink: 1,
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  topActionBar: {
    marginTop: spacing.xs,
    marginBottom: 4,
  },
  topAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  topAddButtonText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.xs,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  listContainer: {
    paddingBottom: 32,
    paddingTop: 4,
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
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
    gap: 4,
    alignItems: 'center',
  },
  actionBtn: {
    padding: 7,
    borderRadius: radius.sm,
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
    borderRadius: 999,
    paddingVertical: 14,
    marginTop: spacing.xs,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  modalSubmitText: {
    fontWeight: '700',
    fontSize: 15,
  },
});
