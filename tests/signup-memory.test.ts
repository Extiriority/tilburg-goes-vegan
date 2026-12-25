import {it,expect} from 'vitest';
import {saveSignupIdentity,readSignupIdentity,SIGNUP_MEMORY_DAYS} from '../src/lib/signup-memory';
it('stores only opted-in identity with a bounded expiry',()=>{
  const json=saveSignupIdentity(' Test Guest ',' test@example.invalid ',1000)!;
  expect(JSON.parse(json)).toEqual({fullName:'Test Guest',email:'test@example.invalid',expiresAt:1000+SIGNUP_MEMORY_DAYS*86400000});
  expect(readSignupIdentity(json,1001)?.fullName).toBe('Test Guest');
  expect(Object.keys(JSON.parse(json))).toEqual(['fullName','email','expiresAt']);
});
it('rejects expired, malformed or oversized saved details',()=>{
  const json=saveSignupIdentity('Test Guest','test@example.invalid',1000)!;
  expect(readSignupIdentity(json,1000+SIGNUP_MEMORY_DAYS*86400000)).toBeNull();
  for(const source of ['not json','{}',JSON.stringify({fullName:'x',email:'bad',expiresAt:9000}),'x'.repeat(2001)])expect(readSignupIdentity(source,1000)).toBeNull();
  expect(readSignupIdentity(saveSignupIdentity('','test@example.invalid',1000),1001)?.fullName).toBe('');
});
it('does not return hidden form fields from an altered preference',()=>{
  const source=JSON.stringify({fullName:'Test Guest',email:'test@example.invalid',expiresAt:2000,dietaryNotes:'PRIVATE',comments:'PRIVATE',token:'PRIVATE',reference:'PRIVATE'});
  expect(JSON.stringify(readSignupIdentity(source,1000))).not.toContain('PRIVATE');
});
