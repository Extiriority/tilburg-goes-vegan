import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { productionEnabled } from '$lib/server/runtime';
import { requestPasswordReset } from '$lib/server/admin/reset';
import { allowPublicWrite } from '$lib/server/request-limits';

export const load:import('./$types').PageServerLoad=({platform})=>{
  if (!productionEnabled(platform?.env)) error(404,'Not found');
  return {};
};
export const actions:import('./$types').Actions={default:async event=>{
  const env=event.platform?.env;
  if (!productionEnabled(env) || !env?.MANAGEMENT_TOKEN_SECRET) error(404,'Not found');
  const input=z.email().max(254).safeParse((await event.request.formData()).get('email'));
  if (input.success && await allowPublicWrite(env.DB,env.MANAGEMENT_TOKEN_SECRET,event.getClientAddress(),'reset')) {
    await requestPasswordReset(env.DB,input.data,env.MANAGEMENT_TOKEN_SECRET);
  }
  return {requested:true};
}};
