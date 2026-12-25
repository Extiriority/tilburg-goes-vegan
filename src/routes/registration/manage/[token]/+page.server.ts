import {dev} from "$app/environment";
import {bunqPaymentUrl} from "$lib/payments";
import { fail } from '@sveltejs/kit';
import { readDietaryForm } from '$lib/dietary';
import { expireUndecided } from '$lib/server/events/undecided';
import { z } from 'zod';
import type { PageServerLoad, Actions } from './$types';
import { getManagedRegistration, changeRegistration, RegistrationError } from '$lib/server/registrations/service';
import { detailsInput } from '$lib/server/registrations/validation';
import { coordinationInvite, registrationEnabled } from '$lib/server/registrations/config';
import { confirmedSite } from '$lib/server/site';

export const load:PageServerLoad=async({platform,params,url,locals})=>{
  let registration=null;
  try { if(platform?.env.DB) {
    registration=await getManagedRegistration(platform.env.DB,params.token);
    if(registration?.status==='undecided' && registration.registration_cutoff<=Date.now()) {
      await expireUndecided(platform.env.DB);
      registration=await getManagedRegistration(platform.env.DB,params.token);
    }
  } } catch { /* Do not log bearer URLs or participant data. */ }
  return {paymentUrl:dev && registration?.booking_state==='reserved' && registration.status!=='cancelled' && registration.event_status==='scheduled' && Date.now()<registration.registration_cutoff && registration.expected_cents && !registration.received_cents ? bunqPaymentUrl(registration.payment_reference!,registration.expected_cents):null,registration,managementUrl:url.origin+url.pathname,site:confirmedSite,
    invite:coordinationInvite(registration,platform?.env.WHATSAPP_INVITE_URL),
    editable:registrationEnabled(platform?.env, locals.stagingAccess), started:registration ? Date.now()>=registration.starts_at : false,
    late:registration?Date.now()>=registration.registration_cutoff:false};
};

function action(kind:'cancel'|'confirm'|'details'):Actions[string] {
  return async({request,platform,params,locals})=>{
    if(!registrationEnabled(platform?.env, locals.stagingAccess)) return fail(503,{managementError:'unavailable'});
    const form=await request.formData();
    const version=z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().nonnegative()).safeParse(form.get('version'));
    if(!version.success) return fail(400,{managementError:'conflict'});
    if(kind==='cancel' && form.get('confirmCancellation')!=='on') return fail(400,{managementError:'cancellationRequired'});
    const details=kind==='details'?detailsInput.safeParse({version:version.data,dietaryNotes:readDietaryForm(form),dietaryConsent:form.get('dietaryConsent')==='on',comments:form.get('comments')??''}):null;
    if(details && !details.success) return fail(400,{managementError:'invalid',consentError:details.error.issues.some(issue=>issue.path[0]==='dietaryConsent')});
    try {
      await changeRegistration(platform!.env.DB,params.token!,kind,version.data,details?.success?details.data:undefined);
      return {saved:true};
    } catch(error) {
      return fail(error instanceof RegistrationError?400:500,{managementError:error instanceof RegistrationError?error.code:'server'});
    }
  };
}
export const actions:Actions={cancel:action('cancel'),confirm:action('confirm'),details:action('details')};
