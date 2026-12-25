/** A public date link identifies one occurrence; it never chooses another dinner. */
export async function quickDinner(db:D1Database,date:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  const row=await db.prepare('SELECT id,starts_at FROM events WHERE occurrence_key=? AND payment_pilot=1').bind(date).first<{id:string;starts_at:number}>();
  if(!row)return null;
  const actual=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(row.starts_at);
  return actual===date?row:null;
}
