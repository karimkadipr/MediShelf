import { router, useLocalSearchParams } from 'expo-router';

import { DrugDetail } from '@/features/drugs/components/drug-detail';

export default function DrugDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <DrugDetail
      key={id}
      id={id}
      onBack={() => router.back()}
      onEdit={(drugId) => router.push({ pathname: '/drug-form', params: { id: drugId } })}
      onDeleted={() => router.back()}
    />
  );
}
