export type StatementDates={values:{row:number;date:string}[];unreadableRows:number[]};
export type StatementRange={from:string;to:string};
export type PeriodIssue='filename_missing'|'filename_invalid'|'incomplete'|'broader'|'unknown_opening'|'not_open_yet'|'unreadable_dates'|'outside_filename'|'outside_dinner'|'future_dates'|'no_dates';
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'});
export const statementCalendarDate=(timestamp:number)=>calendar.format(timestamp);

function calendarDate(value:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const parsed=new Date(value+'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10)===value?value:null;
}
/** Return a calendar date only; never retain an unparseable bank cell. */
export function parseStatementDate(value:string){
  const text=value.trim(),date=calendarDate(text);if(date)return date;
  const stamp=/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(text);
  if(!stamp || !calendarDate(stamp[1]) || Number(stamp[2])>23 || Number(stamp[3])>59 || Number(stamp[4]??0)>59)return null;
  if(!stamp[5])return stamp[1];
  const timestamp=Date.parse(text.replace(' ','T'));
  return Number.isFinite(timestamp)?statementCalendarDate(timestamp):null;
}

/** The two leading dates are useful evidence; account IDs after them are ignored. */
export function statementFilenameRange(filename:string):{range:StatementRange|null;invalid:boolean}{
  const match=/^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})(?:_|\.|$)/.exec(filename);
  if(!match)return {range:null,invalid:false};
  const from=calendarDate(match[1]),to=calendarDate(match[2]);
  return !from || !to || from>to?{range:null,invalid:true}:{range:{from,to},invalid:false};
}

/** Client-side preflight, not proof of authenticity or complete bank delivery. */
export function checkStatementPeriod(filename:string,dates:StatementDates,opening:number,cutoff:number,today:string){
  const from=opening>0?statementCalendarDate(opening):null,to=statementCalendarDate(cutoff);
  const notOpen=!!from && from>today;
  const requiredTo=to;
  const declared=statementFilenameRange(filename),issues:PeriodIssue[]=[];
  if(!from)issues.push('unknown_opening');
  if(notOpen)issues.push('not_open_yet');
  if(!declared.range)issues.push(declared.invalid?'filename_invalid':'filename_missing');
  else{
    if((from && declared.range.from>from) || declared.range.to<requiredTo)issues.push('incomplete');
    if((from && declared.range.from<from) || declared.range.to>to)issues.push('broader');
  }
  const outsideFilename=dates.values.filter(d=>declared.range && (d.date<declared.range.from || d.date>declared.range.to)).map(d=>d.row);
  const outsideDinner=dates.values.filter(d=>(from && d.date<from) || d.date>to).map(d=>d.row);
  const futureRows=dates.values.filter(d=>d.date>today).map(d=>d.row);
  if(dates.unreadableRows.length)issues.push('unreadable_dates');
  if(!dates.values.length && !dates.unreadableRows.length)issues.push('no_dates');
  if(outsideFilename.length)issues.push('outside_filename');
  if(outsideDinner.length)issues.push('outside_dinner');
  if(futureRows.length)issues.push('future_dates');
  let first:string|null=null,last:string|null=null;
  for(const d of dates.values){if(first===null || d.date<first)first=d.date;if(last===null || d.date>last)last=d.date;}
  const hardIssues=issues.filter(issue=>!['filename_missing','not_open_yet'].includes(issue));
  const fallback=!declared.range && !declared.invalid && !!from && dates.values.length>0 && !hardIssues.length;
  const blocking=hardIssues.length>0 || (!declared.range && !fallback);
  return {blocking,fallback,issues,declared:declared.range,required:{from,to:requiredTo},observed:first && last?{from:first,to:last}:null,
    reviewBeforeDeadline:today<to,unreadableRows:dates.unreadableRows,outsideFilename,outsideDinner,futureRows};
}
