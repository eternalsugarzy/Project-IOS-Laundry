import { useLocalSearchParams, router } from 'expo-router';
import { getWardrobeById, updateWardrobeItem } from '../../db/wardrobe';
import { WardrobeForm } from '../../components/WardrobeForm';

export default function EditBajuScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getWardrobeById(Number(id));
  if (!item) return null;

  return (
    <WardrobeForm
      initial={{
        nama_baju: item.nama_baju,
        merk: item.merk,
        category_id: item.category_id,
        foto_uri: item.foto_uri,
      }}
      submitLabel="Simpan Perubahan"
      onSubmit={(input) => {
        updateWardrobeItem(item.id, input);
        router.back();
      }}
    />
  );
}
