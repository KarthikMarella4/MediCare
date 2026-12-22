import { ComparedMedicine, ExtractedMedicine } from './types';

const NEW_KEY = 'medicom_new';
const OLD_KEY = 'medicom_old';

export function savePrescriptions(
  newMeds: (ExtractedMedicine | ComparedMedicine)[],
  oldMeds?: (ExtractedMedicine | ComparedMedicine)[] | null
) {
  localStorage.setItem(NEW_KEY, JSON.stringify(newMeds));
  if (oldMeds) {
    localStorage.setItem(OLD_KEY, JSON.stringify(oldMeds));
  } else if (oldMeds === null) {
    localStorage.removeItem(OLD_KEY);
  }
}

export function loadNewPrescriptions(): ExtractedMedicine[] {
  try {
    const raw = localStorage.getItem(NEW_KEY) || sessionStorage.getItem(NEW_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to parse saved prescriptions', e);
    return [];
  }
}

export function loadOldPrescriptions(): ExtractedMedicine[] {
  try {
    const raw = localStorage.getItem(OLD_KEY) || sessionStorage.getItem(OLD_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to parse old prescriptions', e);
    return [];
  }
}

export function clearPrescriptions() {
  localStorage.removeItem(NEW_KEY);
  localStorage.removeItem(OLD_KEY);
  sessionStorage.removeItem(NEW_KEY);
  sessionStorage.removeItem(OLD_KEY);
}
