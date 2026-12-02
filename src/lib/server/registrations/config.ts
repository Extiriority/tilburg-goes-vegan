import type { ManagedRegistration } from './service';
import { productionEnabled } from '../runtime';

export function registrationEnabled(env: App.Platform['env'] | undefined, stagingAccess = false) {
  return (import.meta.env.DEV || productionEnabled(env) || (env?.APP_ENV === 'staging' && stagingAccess)) && env?.REGISTRATION_ENABLED==='true' && (env.MANAGEMENT_TOKEN_SECRET?.length ?? 0)>=32;
}

export function coordinationInvite(registration: ManagedRegistration | null, invite: string | undefined) {
  if (!registration || registration.role==='guest' || !['confirmed','waiting_list'].includes(registration.status) || registration.event_status!=='scheduled' || !invite) return null;
  try {
    const url=new URL(invite);
    return url.protocol==='https:' && url.hostname==='chat.whatsapp.com' ? url.href : null;
  } catch { return null; }
}
