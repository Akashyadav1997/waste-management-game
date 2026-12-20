import { shopTypes } from '../data/shop/catalogue';
export const professions = ['Student', 'Household', 'House-helper', 'Office', 'Godown', 'Restaurant', 'Cafeteria', 'Mess', 'Hospital', 'Lab', 'Clinic', 'Chemist shop', 'Shopkeeper', 'Small or medium business', 'Other'] as const;
export type Registration = {
  profession: string; subcategory: string; gender: string; name: string; age: number; phone: string; familyCount: number;
  school: string; schoolType: string; address: string; area: string; pinCode: string;
};
export function validateRegistration(p: Registration): string | undefined {
  if (!professions.includes(p.profession as typeof professions[number])) return 'Choose a profession.';
  if (typeof p.subcategory !== 'string' || p.subcategory.length > 100 || (!['Student', 'Household', 'House-helper', 'Office'].includes(p.profession) && !p.subcategory.trim())) return 'Enter your profession or business details (up to 100 characters).';
  if (p.profession === 'Shopkeeper' && !shopTypes.includes(p.subcategory)) return 'Choose a type of shop.';
  if (!['', 'Female', 'Male', 'Other', 'Prefer not to say'].includes(p.gender)) return 'Choose a gender option or leave it blank.';
  if (!p.name.trim() || p.name.length > 100) return 'Enter a name of up to 100 characters.';
  if (!Number.isInteger(p.age) || p.age < 3 || p.age > 120) return 'Enter an age from 3 to 120.';
  if (!/^[6-9][0-9]{9}$/.test(p.phone)) return 'Enter a 10-digit Indian mobile number.';
  if (!Number.isInteger(p.familyCount) || p.familyCount < 1 || p.familyCount > 100) return 'Enter a household size from 1 to 100.';
  if (p.profession === 'Student') {
    if (!p.school.trim() || p.school.length > 150 || !['MCD', 'Central', 'Private', 'Other'].includes(p.schoolType)) return 'Enter the school name and choose its type.';
    if (p.address || p.area || p.pinCode) return 'Students should use their school details.';
  } else {
    if (!p.address.trim() || p.address.length > 250 || !p.area.trim() || p.area.length > 100 || !/^[1-9][0-9]{5}$/.test(p.pinCode)) return 'Enter an address, area and six-digit PIN code.';
    if (p.school || p.schoolType) return 'Use address details for a non-student registration.';
  }
}
export const emptyRegistration = (): Registration => ({ profession: 'Student', subcategory: '', gender: '', name: '', age: 0, phone: '', familyCount: 0, school: '', schoolType: '', address: '', area: '', pinCode: '' });
