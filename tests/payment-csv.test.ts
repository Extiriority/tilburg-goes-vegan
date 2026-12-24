import {describe,it,expect} from 'vitest';
import {bunqPaymentUrl,expectedPayment,paymentBudget,type PaymentBooking} from '../src/lib/payments';
import {parseBankCsv,parseCents,reconcilePayments} from '../src/lib/payment-csv';

const ref='TGV-1234567890ABCDEF';
const booking=(overrides:Partial<PaymentBooking>={}):PaymentBooking=>({registrationId:'a',eventId:'e',reference:ref,expectedCents:2100,receivedCents:0,refundedCents:0,state:'pending',version:0,status:'confirmed',role:'guest',extraGuests:2,fullName:'Synthetic guest',registrationVersion:0,...overrides});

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
  expect(parseBankCsv('Date,Amount,Description\n')).toEqual({rows:[],warnings:['empty']});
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
