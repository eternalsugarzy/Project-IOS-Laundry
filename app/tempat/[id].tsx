// app/tempat/[id].tsx
import { useLocalSearchParams, router } from 'expo-router';
import { getPlaceById, updatePlace } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';

export default function EditTempatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const place = getPlaceById(Number(id));
  if (!place) return null;

  return (
    <PlaceForm
      initial={{
        nama_tempat: place.nama_tempat,
        alamat: place.alamat,
        jam_buka: place.jam_buka,
        jam_tutup: place.jam_tutup,
        foto_uri: place.foto_uri,
      }}
      submitLabel="Simpan Perubahan"
      onSubmit={(input) => {
        updatePlace(place.id, input);
        router.back();
      }}
    />
  );
}
