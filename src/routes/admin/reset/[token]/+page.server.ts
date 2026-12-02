import { error,fail,redirect } from '@sveltejs/kit';
import { productionEnabled } from '$lib/server/runtime';
import { resetPassword } from '$lib/server/admin/reset';
export const load:import('./$types').PageServerLoad=({platform})=>{
  if (!productionEnabled(platform?.env)) error(404,'Not found');
  return {};
};
export const actions:import('./$types').Actions={default:async({platform,params,request,cookies})=>{
  if (!productionEnabled(platform?.env) || !platform?.env.DB) error(404,'Not found');
  const form=await request.formData();
  const password=form.get('password');
  if (typeof password!=='string' || password!==form.get('confirmation') || !await resetPassword(platform.env.DB,params.token,password)) return fail(400,{invalid:true});
  cookies.delete('tgv_admin',{path:'/admin'});
  redirect(303,'/admin/login');
}};
