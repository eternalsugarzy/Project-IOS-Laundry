import { router } from 'expo-router';
import { createWardrobeItem } from '../../db/wardrobe';
import { WardrobeForm } from '../../components/WardrobeForm';

export default function NewBajuScreen() {
  return (
    <WardrobeForm
      submitLabel="Simpan Baju"
      onSubmit={(input) => {
        createWardrobeItem(input);
        router.back();
      }}
    />
  );
}
