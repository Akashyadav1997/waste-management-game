import { expect, it } from 'vitest';
import { emptyRegistration, validateRegistration } from './model';
const student = { ...emptyRegistration(), name: 'Fictional Student', age: 12, phone: '9000000000', familyCount: 4, school: 'Fictional School', schoolType: 'MCD' };
it('validates both paths and rejects incomplete or malformed participant details', () => {
  expect(validateRegistration(student)).toBeUndefined();
  expect(validateRegistration({ ...student, profession: 'Household', school: '', schoolType: '', address: '1 Fictional Street', area: 'Test Area', pinCode: '110001' })).toBeUndefined();
  for (const patch of [{name:''},{name:'x'.repeat(101)},{phone:'123'},{age:2},{age:12.5},{familyCount:0},{school:''},{profession:'Unknown'},{address:'mixed path'},{gender:'invalid'}]) expect(validateRegistration({...student,...patch})).toBeTruthy();
});
