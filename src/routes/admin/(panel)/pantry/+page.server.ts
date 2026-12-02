import {fail,redirect} from '@sveltejs/kit';
import {requireAdmin} from '$lib/server/admin/auth';
import {pantryInput,savePantryItem} from '$lib/server/admin/pantry';
import type {PantryItem} from '$lib/pantry';
export const load:import('./$types').PageServerLoad=async event=>{
  const {db}=requireAdmin(event);
  const rows=await db.prepare('SELECT * FROM pantry_items ORDER BY category,name_en,id').all<PantryItem>();
  const edit=(event.url.searchParams.get('edit')??'').slice(0,100);
  return {rows:rows.results,selected:rows.results.find(row=>row.id===edit)??null,adding:event.url.searchParams.has('new'),saved:event.url.searchParams.has('saved')};
};
export const actions:import('./$types').Actions={save:async event=>{
  const {db}=requireAdmin(event);
  const parsed=pantryInput.safeParse(Object.fromEntries(await event.request.formData()));
  if(!parsed.success) return fail(400,{error:'invalid'});
  let id:string|null;
  try {id=await savePantryItem(db,parsed.data);} catch(error) {return String(error).includes('UNIQUE')?fail(400,{error:'duplicate'}):fail(500,{error:'save'});}
  if(!id) return fail(409,{error:'conflict'});
  redirect(303,`/admin/pantry?edit=${encodeURIComponent(id)}&saved=1#pantry-editor`);
}};
