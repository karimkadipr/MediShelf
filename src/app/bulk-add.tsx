import { router } from 'expo-router';

import { BulkAddForm } from '@/features/drugs/components/bulk-add-form';

/** Add several drugs at once. Presented as a modal. */
export default function BulkAddScreen() {
  return <BulkAddForm onCancel={() => router.back()} onSaved={() => router.back()} />;
}
