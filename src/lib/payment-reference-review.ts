import type {BankRow} from './payment-csv';
import type {PaymentBooking} from './payments';

export function isWeakerReferenceMatch(source:string,selected:string,comparison?:string){
  return !!selected && !!comparison && referenceDistance(source,selected)>referenceDistance(source,comparison);
}

/** Only compare an amount after a booking is identified, never from a suggestion. */
export function paymentReviewIssues(primary:string,receivedCents:number,expectedCents?:number){
  const issues=[primary];
  if(['unknown','duplicate'].includes(primary) && expectedCents!==undefined && receivedCents>0 && receivedCents!==expectedCents){
    issues.push(receivedCents<expectedCents?'partial':'overpayment');
  }
  return issues;
}

/** Suggestions never establish payer identity or approve a payment. */
export function paymentCandidates(rows:BankRow[],bookings:PaymentBooking[],eventId:string,row:number,showAll=false){
  const source=rows.find(value=>value.row===row);
  if(!source)return [];
  return bookings.filter(booking=>booking.eventId===eventId && booking.status==='confirmed'
    && ['pending','review'].includes(booking.state) && !booking.receivedCents
    && (showAll || !rows.some(other=>other.row!==row && other.cents>0
      && (other.description===booking.reference || other.description===booking.bankReference))))
    .sort((a,b)=>referenceDistance(source.description,a.reference)-referenceDistance(source.description,b.reference));
}

/** Visual suggestions only. A person must explicitly select and verify the booking. */
export function referenceDistance(left:string,right:string){
  const a=left.replace(/^TGV-/,'').replaceAll('-',''),b=right.replace(/^TGV-/,'').replaceAll('-','');
  let previous=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));previous=next;
  }
  return previous[b.length];
}
export function referenceCharacters(value:string,comparison:string){
  const grid=Array.from({length:value.length+1},()=>Array<number>(comparison.length+1).fill(0));
  for(let i=value.length-1;i>=0;i--)for(let j=comparison.length-1;j>=0;j--)grid[i][j]=value[i]===comparison[j]?grid[i+1][j+1]+1:Math.max(grid[i+1][j],grid[i][j+1]);
  const matched=new Set<number>();let i=0,j=0;
  while(i<value.length && j<comparison.length){if(value[i]===comparison[j]){matched.add(i++);j++;}else if(grid[i+1][j]>=grid[i][j+1])i++;else j++;}
  return [...value].map((character,index)=>({character,matched:matched.has(index)}));
}
