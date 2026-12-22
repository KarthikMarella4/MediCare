import { ExtractedMedicine, ComparedMedicine } from './types';

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalizeValue(value: string): string {
  return value.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function comparePrescriptions(
  oldList: ExtractedMedicine[],
  newList: ExtractedMedicine[]
): ComparedMedicine[] {
  const result: ComparedMedicine[] = [];

  // Track which old medicines have been matched
  const oldProcessed = new Set<string>();

  // Process new list against old list
  for (const newMed of newList) {
    const newNormName = normalizeName(newMed.name);

    // Match by normalized name, skipping already matched old entries
    const oldMed = oldList.find(
      m => !oldProcessed.has(m.id) && normalizeName(m.name) === newNormName
    );

    if (!oldMed) {
      // In new but not in old → Added
      result.push({ ...newMed, status: 'Added' });
    } else {
      // Found in both → check for any differences
      oldProcessed.add(oldMed.id);

      const changes: ComparedMedicine['changes'] = {};
      let isModified = false;

      if (normalizeValue(oldMed.dosage) !== normalizeValue(newMed.dosage)) {
        changes.dosage = { old: oldMed.dosage, new: newMed.dosage };
        isModified = true;
      }
      if (normalizeValue(oldMed.timing) !== normalizeValue(newMed.timing)) {
        changes.timing = { old: oldMed.timing, new: newMed.timing };
        isModified = true;
      }
      if (normalizeValue(oldMed.foodInstruction) !== normalizeValue(newMed.foodInstruction)) {
        changes.foodInstruction = { old: oldMed.foodInstruction, new: newMed.foodInstruction };
        isModified = true;
      }

      if (isModified) {
        // Medicine found in both but something changed → Modified
        result.push({ ...newMed, status: 'Modified', changes });
      } else {
        // Exactly the same in both → Unchanged
        result.push({ ...newMed, status: 'Unchanged' });
      }
    }
  }

  // Any old medicine not matched → Removed
  for (const oldMed of oldList) {
    if (!oldProcessed.has(oldMed.id)) {
      result.push({ ...oldMed, status: 'Removed' });
    }
  }

  return result;
}
