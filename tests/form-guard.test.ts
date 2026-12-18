import { it, expect } from 'vitest';
import {
  createFormGuard,
  createSubmissionToken,
  verifyFormGuard,
} from '../src/lib/server/registrations/tokens';
it('rejects trapped, immediate, expired, forged or transplanted forms', async () => {
  const secret = 'x'.repeat(32),
    issued = 1800000000000;
  const token = await createSubmissionToken(secret);
  const guard = await createFormGuard(secret, token, issued);
  expect(await verifyFormGuard(secret, token, guard, '', issued + 1999)).toBe(false);
  expect(await verifyFormGuard(secret, token, guard, '', issued + 2000)).toBe(true);
  expect(await verifyFormGuard(secret, token, guard, 'spam', issued + 3000)).toBe(false);
  expect(await verifyFormGuard(secret, token, guard, '', issued + 86400001)).toBe(false);
  expect(await verifyFormGuard(secret, token, guard + 'a', '', issued + 3000)).toBe(false);
  expect(
    await verifyFormGuard(secret, await createSubmissionToken(secret), guard, '', issued + 3000),
  ).toBe(false);
});
