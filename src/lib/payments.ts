export const PAYMENT_REFERENCE = /^TGV-[A-Z0-9]{16}$/;
export type PaymentState = 'pending' | 'review' | 'verified' | 'exempt' | 'refund_pending' | 'refunded';
export type PaymentBooking = {
  registrationId: string; eventId: string; reference: string; expectedCents: number;
  receivedCents: number; refundedCents: number; state: PaymentState; version: number;
  status: string; role: string; extraGuests: number; fullName: string;
  registrationVersion: number;
};

export function expectedPayment(role: string, extraGuests: number) {
  if (!['guest','helper_chef','chef'].includes(role) || !Number.isInteger(extraGuests) || extraGuests < 0 || extraGuests > 99) throw new Error('Invalid party');
  return 700 * (extraGuests + (role === 'chef' ? 0 : 1));
}

/** Construct only; calling this never contacts bunq or proves payment. */
export function bunqPaymentUrl(reference: string, expectedCents: number) {
  if (!PAYMENT_REFERENCE.test(reference) || !Number.isSafeInteger(expectedCents) || expectedCents <= 0 || expectedCents > 70000) throw new Error('Invalid payment');
  const url = new URL('https://bunq.me/TilburgGoesVegan');
  url.searchParams.set('amount', (expectedCents / 100).toFixed(2));
  url.searchParams.set('description', reference);
  return url.href;
}

export function paymentBudget(bookings: PaymentBooking[]) {
  let diners = 0, receivedCents = 0, retainedCancellationCents = 0;
  for (const b of bookings) {
    const net = Math.max(0, b.receivedCents - b.refundedCents);
    if (b.status === 'cancelled') { retainedCancellationCents += net; continue; }
    if (b.state === 'exempt') { diners += 1 + b.extraGuests; continue; }
    if (b.state !== 'verified' || b.receivedCents !== b.expectedCents || b.refundedCents) continue;
    diners += 1 + b.extraGuests;
    receivedCents += net;
  }
  const paidSeats = receivedCents / 700;
  return { diners, receivedCents, starterCents: paidSeats * 200, mainCents: paidSeats * 300, dessertCents: paidSeats * 200, retainedCancellationCents };
}
