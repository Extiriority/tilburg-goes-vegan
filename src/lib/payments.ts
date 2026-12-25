export const PAYMENT_REFERENCE = /^TGV-(?:[2-9A-HJ-NP-Z]{4}-[A-Z]{2}|[0-9]{6,9}|[A-Z0-9]{16})$/;
// Reference-shaped typo evidence only; never a free-form bank description.
export const BANK_REFERENCE = /^TGV-[A-Z0-9-]{1,32}$/;
export const WALK_IN_REFERENCE = /^TGV-WI-[0-9]{8}$/;
export type PaymentState = 'pending' | 'review' | 'verified' | 'exempt' | 'refund_pending' | 'refunded';
export type PaymentBooking = {
  registrationId: string; eventId: string; reference: string; expectedCents: number;
  receivedCents: number; refundedCents: number; state: PaymentState; version: number;
  status: string; role: string; extraGuests: number; fullName: string;
  registrationVersion: number;
  bankReference?:string|null; undoId?:string|null;
  bookingState?: 'reserved'|'confirmed'|'cancelled'|null;
};

export function expectedPayment(role: string, extraGuests: number) {
  if (!['guest','helper_chef','chef'].includes(role) || !Number.isInteger(extraGuests) || extraGuests < 0 || extraGuests > 99) throw new Error('Invalid party');
  return 700 * (extraGuests + (role === 'chef' ? 0 : 1));
}

/** Construct only; calling this never contacts bunq or proves payment. */
export function bunqPaymentUrl(reference: string, expectedCents: number) {
  if (!PAYMENT_REFERENCE.test(reference) || !Number.isSafeInteger(expectedCents) || expectedCents <= 0 || expectedCents > 70000) throw new Error('Invalid payment');
  return paymentRequestUrl(reference,expectedCents);
}
function paymentRequestUrl(reference:string,cents:number){
  const url = new URL('https://bunq.me/TilburgGoesVegan');
  url.searchParams.set('amount', (cents / 100).toFixed(2));
  url.searchParams.set('description', reference);
  return url.href;
}
/** Shared day reference for unannounced guests, kept out of website-booking matching. */
export function walkInPaymentRequest(startsAt:number,people=1){
  if(!Number.isFinite(startsAt) || !Number.isInteger(people) || people<1 || people>100)throw new Error('Invalid walk-in payment');
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(startsAt).replaceAll('-','');
  const reference='TGV-WI-'+date;if(!WALK_IN_REFERENCE.test(reference))throw new Error('Invalid dinner date');
  const cents=people*700;return {reference,cents,url:paymentRequestUrl(reference,cents)};
}

export function paymentBudget(bookings: PaymentBooking[]) {
  let diners = 0, receivedCents = 0, allocatedCents=0, retainedCancellationCents = 0;
  for (const b of bookings) {
    const net = Math.max(0, b.receivedCents - b.refundedCents);
    if (b.status === 'cancelled') { retainedCancellationCents += net; continue; }
    if (b.state === 'exempt') { diners += 1 + b.extraGuests; continue; }
    if (b.state !== 'verified' || b.receivedCents < b.expectedCents || b.refundedCents) continue;
    diners += 1 + b.extraGuests;
    receivedCents += net;
    allocatedCents += b.expectedCents;
  }
  const paidSeats = allocatedCents / 700;
  return { diners, receivedCents, starterCents: paidSeats * 200, mainCents: paidSeats * 300, dessertCents: paidSeats * 200, retainedCancellationCents };
}
