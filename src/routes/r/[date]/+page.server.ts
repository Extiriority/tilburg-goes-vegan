import {dev} from '$app/environment';
import {error,fail} from '@sveltejs/kit';
import {load as homeLoad,actions as homeActions} from '../../+page.server';
import type {PageServerLoad,Actions} from './$types';
import {quickDinner} from '$lib/server/payments/quick-link';

export const load:PageServerLoad=async(event)=>{
  if(!dev || !/^\d{4}-\d{2}-\d{2}$/.test(event.params.date))error(404);
  event.setHeaders({'cache-control':'private, no-store','x-robots-tag':'noindex, nofollow'});
  const exact=event.platform?.env.DB?await quickDinner(event.platform.env.DB,event.params.date):null;
  if(!exact)error(404);
  const data=await homeLoad(event);
  const dinner=data.gatherings.find(e=>e.occurrenceKey===event.params.date);
  // Never silently switch a fixed-date link to the next available dinner.
  if(!dinner || !dinner.id || !dinner.paymentPilot || new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(dinner.startsAt)!==event.params.date)error(404);
  return {...data,dinner,gatherings:[dinner]};
};
export const actions:Actions={register:async(event)=>{
  if(!dev)error(404);
  const fields=await event.request.clone().formData();
  const dinner=event.platform?.env.DB?await quickDinner(event.platform.env.DB,event.params.date):null;
  if(!dinner || fields.get('eventId')!==dinner.id)return fail(400,{registrationError:'closed',registrationFields:[] as string[]});
  return homeActions.register(event);
}};
