// app/tempat/new.tsx
import { router } from 'expo-router';
import { createPlace } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';

export default function NewTempatScreen() {
  return (
    <PlaceForm
      submitLabel="Simpan Tempat"
      onSubmit={(input) => {
        createPlace(input);
        router.back();
      }}
    />
  );
}
