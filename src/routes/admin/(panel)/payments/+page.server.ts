import {dev} from '$app/environment';
import {error,redirect} from '@sveltejs/kit';
import {requireAdmin} from '$lib/server/admin/auth';
export const load:import('./$types').PageServerLoad=event=>{
  if(!dev)error(404,'Not found');requireAdmin(event);
  const selected=event.url.searchParams.get('event');
  redirect(303,'/admin/events'+(selected?'?event='+encodeURIComponent(selected):'')+'#payments');
};
