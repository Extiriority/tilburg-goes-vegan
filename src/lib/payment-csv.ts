import { BANK_REFERENCE, PAYMENT_REFERENCE,WALK_IN_REFERENCE,type PaymentBooking } from './payments';
import {parseStatementDate,type StatementDates} from './payment-statement-period';

export type BankRow = { row: number; description: string; cents: number };
export type PaymentMatch = { reference: string; expectedCents: number; version: number };
export type PaymentException = { row: number; reason: string; reference?: string; cents?: number };

/** Deliberately strict: no grouping separators, exponent notation or rounding. */
export function parseCents(value: string) {
  const text = value.trim();
  if (!/^[+-]?\d+(?:[.,]\d{1,2})?$/.test(text)) throw new Error('Ambiguous amount');
  const sign = text.startsWith('-') ? -1 : 1;
  const [whole, fraction=''] = text.replace(/^[+-]/,'').split(/[.,]/);
  const cents = sign * (Number(whole) * 100 + Number(fraction.padEnd(2,'0')));
  if (!Number.isSafeInteger(cents) || Math.abs(cents)>100000000) throw new Error('Invalid amount');
  return cents;
}

function parseTable(text: string, delimiter: string) {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false, closed = false;
  for (let i=0;i<text.length;i++) {
    const c=text[i];
    if (quoted) {
      if (c==='"' && text[i+1]==='"') { cell+='"'; i++; }
      else if(c==='"') { quoted=false; closed=true; }
      else cell+=c;
    } else if(c==='"') {
      if(cell || closed) throw new Error('Malformed CSV');
      quoted=true;
    } else if(c===delimiter || c==='\r' || c==='\n') {
      row.push(cell); cell=''; closed=false;
      if(c!==delimiter) {
        if(row.some(value=>value!=='')) rows.push(row);
        row=[];
        if(c==='\r' && text[i+1]==='\n') i++;
      }
    } else {
      if(closed) throw new Error('Malformed CSV');
      cell+=c;
    }
  }
  if(quoted) throw new Error('Unclosed CSV quote');
  if(cell || closed || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Browser-only caller: account, counterparty and name cells are discarded here. */
export function parseBankCsv(source: string): { rows: BankRow[]; warnings: string[];dates:StatementDates } {
  if(source.length>2_000_000) throw new Error('CSV too large');
  const text=source.replace(/^\uFEFF/,'');
  const candidates=[',',';'].map(delimiter=>{
    try {const rows=parseTable(text,delimiter);const headers=rows[0]?.map(h=>h.trim());
      if(!headers || headers.filter(h=>h==='Amount').length!==1 || headers.filter(h=>h==='Description').length!==1 || headers.filter(h=>h==='Date').length!==1) return null;
      return {rows,headers};
    } catch {return null;}
  }).filter(x=>x!==null);
  if(candidates.length!==1) throw new Error('Unsupported or ambiguous CSV headers');
  const {rows,headers}=candidates[0];
  if(rows.length>10001) throw new Error('Too many CSV rows');
  const amount=headers.indexOf('Amount'), description=headers.indexOf('Description'),dateIndex=headers.indexOf('Date');
  const dates:StatementDates={values:[],unreadableRows:[]};
  return {rows:rows.slice(1).map((cells,i)=>{
    if(cells.length!==headers.length || cells[description].length>2000) throw new Error('Malformed CSV row');
    const date=parseStatementDate(cells[dateIndex]);
    if(date)dates.values.push({row:i+2,date});else dates.unreadableRows.push(i+2);
    return {row:i+2,description:cells[description].trim(),cents:parseCents(cells[amount])};
  }),warnings:rows.length===1?['empty']:[],dates};
}

export function reconcilePayments(rows: BankRow[], bookings: PaymentBooking[], eventId: string) {
  const matches: PaymentMatch[]=[], exceptions: PaymentException[]=[];
  const occurrences=new Map<string,number>();
  for(const row of rows) occurrences.set(row.description,(occurrences.get(row.description)??0)+1);
  for(const row of rows) {
    const b=bookings.find(b=>b.reference===row.description || b.bankReference===row.description);
    let reason='';
    if(row.cents<=0) reason='outgoing';
    else if(WALK_IN_REFERENCE.test(row.description))reason='walk_in';
    else if(occurrences.get(row.description)!==1) reason='duplicate';
    else if(!b || (!PAYMENT_REFERENCE.test(row.description) && b.bankReference!==row.description)) reason='unknown';
    else if(b.eventId!==eventId) reason='other_event';
    else if(b.status==='cancelled') reason='cancelled';
    else if(b.state==='verified' && b.receivedCents===row.cents) continue;
    else if(row.cents!==b.expectedCents) reason=row.cents<b.expectedCents?'partial':'overpayment';
    else if(b.receivedCents>0 || !['pending','review'].includes(b.state)) reason='review';
    if(reason) exceptions.push({row:row.row,reason,reference:b?.reference??(BANK_REFERENCE.test(row.description)?row.description:undefined),cents:row.cents});
    else matches.push({reference:b!.reference,expectedCents:b!.expectedCents,version:b!.version});
  }
  const matched=new Set(matches.map(m=>m.reference));
  return {matches,exceptions,totalCents:matches.reduce((n,m)=>n+m.expectedCents,0),outstanding:bookings.filter(b=>b.eventId===eventId && b.status!=='cancelled' && ['pending','review'].includes(b.state) && !matched.has(b.reference))};
}
