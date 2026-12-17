import type { SQLiteDatabase } from 'expo-sqlite';

import { notifyDataChanged } from '@/db/change-events';
import { insertDrug } from '@/db/drug-repository';
import { addDays, toISODate } from '@/lib/dates';

/** [name, description, expires in N days, quantity]: covers every status. */
const SAMPLES: [string, string, number, number][] = [
  ['Paracetamol 500 mg', 'Analgesic and antipyretic. Box of 16 tablets.', 420, 64],
  ['Amoxicillin 1 g', 'Broad-spectrum penicillin antibiotic. 12 film-coated tablets.', -6, 18],
  ['Ibuprofen 400 mg', 'NSAID for pain and inflammation. 30 tablets.', 22, 40],
  ['Omeprazole 20 mg', 'Proton pump inhibitor, gastro-resistant capsules.', 610, 3],
  ['Metformin 850 mg', 'Oral antidiabetic, biguanide. 60 tablets.', 280, 55],
  ['Amlodipine 5 mg', 'Calcium channel blocker for hypertension.', 9, 12],
  ['Salbutamol inhaler 100 µg', 'Short-acting bronchodilator, 200 doses.', 190, 0],
  ['Cetirizine 10 mg', 'Antihistamine for allergic rhinitis. 15 tablets.', -40, 7],
  ['Azithromycin 250 mg', 'Macrolide antibiotic. 6 tablets.', 75, 4],
  ['Vitamin D3 drops', 'Cholecalciferol oral solution, 10 ml.', 365, 25],
  ['Insulin glargine 100 U/ml', 'Long-acting insulin, pre-filled pens. Keep refrigerated.', 2, 9],
  ['Loratadine 10 mg', 'Non-drowsy antihistamine. 10 tablets.', 500, 33],
];

export async function loadSampleData(db: SQLiteDatabase): Promise<void> {
  const today = new Date();
  for (const [name, description, days, quantity] of SAMPLES) {
    await insertDrug(db, {
      name,
      description,
      expirationDate: toISODate(addDays(today, days)),
      quantity,
      photoFileNames: [],
    });
  }
  notifyDataChanged();
}
