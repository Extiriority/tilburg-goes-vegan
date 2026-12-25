import {describe,it,expect} from 'vitest';
import {bunqPaymentUrl,walkInPaymentRequest,expectedPayment,paymentBudget,type PaymentBooking} from '../src/lib/payments';
import {parseBankCsv,parseCents,reconcilePayments} from '../src/lib/payment-csv';
import {referenceDistance,referenceCharacters,paymentCandidates,paymentReviewIssues,isWeakerReferenceMatch} from '../src/lib/payment-reference-review';

const ref='TGV-1234567890ABCDEF';
const booking=(overrides:Partial<PaymentBooking>={}):PaymentBooking=>({registrationId:'a',eventId:'e',reference:ref,expectedCents:2100,receivedCents:0,refundedCents:0,state:'pending',version:0,status:'confirmed',role:'guest',extraGuests:2,fullName:'Synthetic guest',registrationVersion:0,...overrides});

it('builds actual walk-in requests using the Amsterdam dinner date and keeps them separate',()=>{
  const request=walkInPaymentRequest(Date.parse('2027-01-04T18:00:00Z'),2);
  expect(request.reference).toBe('TGV-WI-20270104');expect(request.cents).toBe(1400);
  expect(new URL(request.url).searchParams.get('description')).toBe(request.reference);
  expect(new URL(request.url).searchParams.get('amount')).toBe('14.00');
  expect(walkInPaymentRequest(Date.parse('2027-07-04T23:30:00Z')).reference).toBe('TGV-WI-20270705');
  const rows=[{row:2,description:request.reference,cents:700},{row:3,description:request.reference,cents:700}];
  expect(reconcilePayments(rows,[booking()],'e').exceptions.map(e=>e.reason)).toEqual(['walk_in','walk_in']);
  for(const count of [0,-1,1.5,101])expect(()=>walkInPaymentRequest(Date.now(),count)).toThrow();
});

it('uses readable grouped references in the actual payment URL and exact bank matching',()=>{
  const reference='TGV-7K4M-AB';
  expect(new URL(bunqPaymentUrl(reference,2100)).searchParams.get('description')).toBe(reference);
  const b=booking({reference});
  expect(reconcilePayments([{row:2,description:reference,cents:2100}],[b],'e').matches).toHaveLength(1);
  expect(reconcilePayments([{row:2,description:'TGV-7K4M-AC',cents:2100}],[b],'e').exceptions[0]).toMatchObject({reason:'unknown',reference:'TGV-7K4M-AC'});
});
it('suggests similar references visually without automatically assigning them',()=>{
  expect(referenceDistance('TGV-7K4M-AB','TGV-7K4M-AZ')).toBe(1);
  expect(referenceDistance('TGV-7K4M-AB','TGV-9P2H-CD')).toBeGreaterThan(1);
  const parts=referenceCharacters('TGV-7K4M-AZ','TGV-7K4M-AB');
  expect(parts.filter(p=>!p.matched).map(p=>p.character).join('')).toBe('Z');
});
it('recognises manually linked references and approved actual amounts on reimport',()=>{
  const b=booking({reference:'TGV-7K4M-AB',bankReference:'TGV-7K4M-AZ',expectedCents:700,receivedCents:800,state:'verified',extraGuests:0});
  expect(reconcilePayments([{row:2,description:'TGV-7K4M-AZ',cents:800}],[b],'e').exceptions).toHaveLength(0);
  expect(reconcilePayments([{row:2,description:'TGV-7K4M-AZ',cents:800}],[b],'e').matches).toHaveLength(0);
});
it('holds repeated unknown references and recognises explicitly linked missing-character typos',()=>{
  const source='TGV-7K4M-A',rows=[{row:2,description:source,cents:700},{row:3,description:source,cents:700}];
  expect(reconcilePayments(rows,[booking()],'e').exceptions.map(e=>e.reason)).toEqual(['duplicate','duplicate']);
  const linked=booking({reference:'TGV-7K4M-AB',bankReference:source,state:'verified',receivedCents:700,expectedCents:700,extraGuests:0});
  expect(reconcilePayments([rows[0]],[linked],'e').exceptions).toHaveLength(0);
});

it('builds a group URL containing only amount and opaque reference, with a chef-only exemption',()=>{
  expect(expectedPayment('guest',2)).toBe(2100);expect(expectedPayment('chef',2)).toBe(1400);expect(expectedPayment('chef',0)).toBe(0);
  const url=new URL(bunqPaymentUrl(ref,2100));expect(url.origin).toBe('https://bunq.me');expect([...url.searchParams]).toEqual([['amount','21.00'],['description',ref]]);
  for(const amount of [0,-1,1.1,NaN])expect(()=>bunqPaymentUrl(ref,amount)).toThrow();
  for(const extra of [-1,.5,100])expect(()=>expectedPayment('guest',extra)).toThrow();
  expect(()=>expectedPayment('exempt',0)).toThrow();
});

it('parses quoted bunq headers, BOM and multiline cells while discarding bank identities',()=>{
  const parsed=parseBankCsv('\uFEFF"Date","Interest Date","Amount","Account","Counterparty","Name","Description"\r\n"2027-01-02","2027-01-02","21.00","PRIVATE IBAN","PRIVATE BANK","A, \"\"quoted\"\"\nname"," '+ref+' "\r\n');
  expect(parsed.rows).toEqual([{row:2,description:ref,cents:2100}]);expect(JSON.stringify(parsed)).not.toContain('PRIVATE');expect(JSON.stringify(parsed)).not.toContain('quoted');
  const result=reconcilePayments(parsed.rows,[booking()],'e');expect(result.matches).toEqual([{reference:ref,expectedCents:2100,version:0}]);expect(result.totalCents).toBe(2100);
});

it('accepts semicolon files, decimal commas and explicit outgoing refunds',()=>{
  const parsed=parseBankCsv('Date;Amount;Description\n2027-01-02;"7,00";'+ref+'\n2027-01-02;-7.00;REFUND');
  expect(parsed.rows.map(r=>r.cents)).toEqual([700,-700]);
  expect(reconcilePayments(parsed.rows,[booking({expectedCents:700,extraGuests:0})],'e').exceptions.map(e=>e.reason)).toEqual(['outgoing']);
});

it('rejects malformed or ambiguous data and makes header-only files a no-change warning',()=>{
  for(const value of ['1,000','1.000,00','7e0','€7','7.001','NaN',''])expect(()=>parseCents(value)).toThrow();
  for(const source of ['Date,Amount,Amount,Description\nx,7,7,a','Date,Amount,Description\nx,7,"unclosed','Date,Amount,Description\nx,7,a,extra','Date,Amount,Description\nx,7.001,a'])expect(()=>parseBankCsv(source)).toThrow();
  expect(parseBankCsv('Date,Amount,Description\n')).toEqual({rows:[],warnings:['empty'],dates:{values:[],unreadableRows:[]}});
});

it('never silently approves duplicate, partial, excessive, cancelled, wrong-event or unknown credits',()=>{
  const rows=[{row:2,description:ref,cents:2100},{row:3,description:ref,cents:2100}];
  expect(reconcilePayments(rows,[booking()],'e').exceptions.map(e=>e.reason)).toEqual(['duplicate','duplicate']);
  const one=(cents:number,b=booking(),event='e')=>reconcilePayments([{row:2,description:ref,cents}],[b],event);
  expect(one(1).exceptions[0].reason).toBe('partial');expect(one(2200).exceptions[0].reason).toBe('overpayment');
  expect(one(2100,booking({status:'cancelled'})).exceptions[0].reason).toBe('cancelled');
  expect(one(2100,booking(),'other').exceptions[0].reason).toBe('other_event');
  expect(reconcilePayments([{row:2,description:'Payer name',cents:2100}],[booking()],'e').exceptions[0].reason).toBe('unknown');
  expect(reconcilePayments([], [booking()], 'e').outstanding).toHaveLength(1);
});

it('makes a verified reimport a no-op while retaining repeated identical rows for review',()=>{
  const b=booking({state:'verified',receivedCents:2100,version:1}), row={row:2,description:ref,cents:2100};
  expect(reconcilePayments([row],[b],'e').matches).toHaveLength(0);
  expect(reconcilePayments([row,{...row,row:3}],[b],'e').exceptions).toHaveLength(2);
});

it('splits verified paid places rather than deducting a fixed three chefs',()=>{
  const paid=Array.from({length:15},(_,i)=>booking({registrationId:String(i),expectedCents:700,receivedCents:700,state:'verified',extraGuests:0}));
  const chefs=Array.from({length:3},()=>booking({role:'chef',extraGuests:0,expectedCents:0,state:'exempt'}));
  const result=paymentBudget([...paid,...chefs,booking(),booking({status:'cancelled',receivedCents:700,state:'refund_pending'})]);
  expect(result).toEqual({diners:18,receivedCents:10500,starterCents:3000,mainCents:4500,dessertCents:3000,retainedCancellationCents:700});
});

it('prunes bookings claimed by other CSV rows without automatically selecting the last candidate',()=>{
  const a=booking({reference:'TGV-7K4M-AA',registrationId:'a',expectedCents:700});
  const b=booking({reference:'TGV-7K4M-AB',registrationId:'b',expectedCents:700});
  const c=booking({reference:'TGV-7K4M-AC',registrationId:'c',expectedCents:700});
  const rows=[{row:2,description:'TGV-7K4M-AZ',cents:700},{row:3,description:b.reference,cents:700},{row:4,description:c.reference,cents:800}];
  expect(paymentCandidates(rows,[a,b,c],'e',2).map(b=>b.reference)).toEqual([a.reference]);
  expect(paymentCandidates(rows,[a,b,c],'e',2,true)).toHaveLength(3);
  expect(a.receivedCents).toBe(0);expect(a.state).toBe('pending');
});
it('prunes known bank aliases but not outgoing rows, and never offers ineligible bookings',()=>{
  const a=booking({reference:'TGV-7K4M-AA',bankReference:'TGV-7K4M-AZ'});
  const rows=[{row:2,description:'TGV-7K4M-AX',cents:700},{row:3,description:'TGV-7K4M-AZ',cents:700}];
  expect(paymentCandidates(rows,[a],'e',2)).toEqual([]);
  expect(paymentCandidates([{...rows[1],cents:-700},rows[0]],[a],'e',2)).toEqual([a]);
  for(const change of [{eventId:'other'},{status:'cancelled' as const},{state:'verified' as const},{receivedCents:700}])expect(paymentCandidates(rows,[{...a,...change}],'e',2,true)).toEqual([]);
  expect(paymentCandidates(rows,[a],'e',99,true)).toEqual([]);
});

it('shows combined reference and amount issues only after identifying the booking',()=>{
  expect(paymentReviewIssues('unknown',800)).toEqual(['unknown']);
  expect(paymentReviewIssues('unknown',700,700)).toEqual(['unknown']);
  expect(paymentReviewIssues('unknown',800,700)).toEqual(['unknown','overpayment']);
  expect(paymentReviewIssues('unknown',600,700)).toEqual(['unknown','partial']);
  expect(paymentReviewIssues('duplicate',600,700)).toEqual(['duplicate','partial']);
  expect(paymentReviewIssues('overpayment',800,700)).toEqual(['overpayment']);
  expect(paymentReviewIssues('outgoing',-700,700)).toEqual(['outgoing']);
});

it('warns only when a selected reference is strictly less accurate than the comparison',()=>{
  expect(isWeakerReferenceMatch('TGV-7K4M-AZ','TGV-9P8Q-BB','TGV-7K4M-AA')).toBe(true);
  expect(isWeakerReferenceMatch('TGV-7K4M-AZ','TGV-7K4M-AA','TGV-7K4M-AB')).toBe(false);
  expect(isWeakerReferenceMatch('TGV-7K4M-AZ','TGV-7K4M-AZ','TGV-7K4M-AA')).toBe(false);
  expect(isWeakerReferenceMatch('TGV-7K4M-AZ','','TGV-7K4M-AA')).toBe(false);
  expect(isWeakerReferenceMatch('TGV-7K4M-AZ','TGV-7K4M-AA')).toBe(false);
});
