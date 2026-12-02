import {fail} from '@sveltejs/kit';
import {requireAdmin} from '$lib/server/admin/auth';
export const load:import('./$types').PageServerLoad=async event=>{
  const {db}=requireAdmin(event);
  const rows=await db.prepare(`SELECT o.id,o.template,o.attempts,o.created_at,
    (SELECT outcome_code FROM email_attempts a WHERE a.outbox_id=o.id ORDER BY attempted_at DESC LIMIT 1) AS outcome
    FROM email_outbox o WHERE o.status='failed' AND o.purge_at>? ORDER BY o.created_at DESC LIMIT 100`).bind(Date.now()).all<{id:string;template:string;attempts:number;created_at:number;outcome:string|null}>();
  return {messages:rows.results};
};
export const actions:import('./$types').Actions={retry:async event=>{
  const {db,admin}=requireAdmin(event);
  const form=await event.request.formData();
  const id=form.get('id');
  if(typeof id!=='string' || id.length>200 || form.get('acknowledge')!=='on') return fail(400,{invalid:true});
  const now=Date.now();
  await db.batch([
    db.prepare("UPDATE email_outbox SET status='pending',attempts=0,next_attempt_at=?,lease_until=NULL WHERE id=? AND status='failed' AND purge_at>?").bind(now,id,now),
    db.prepare("INSERT INTO audit_events (id,admin_id,action,created_at) SELECT ?,?,'email_retry',? WHERE changes()=1").bind(crypto.randomUUID(),admin.id,now),
  ]);
  return {saved:true};
}};
