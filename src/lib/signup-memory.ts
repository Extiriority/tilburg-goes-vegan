export const SIGNUP_MEMORY_KEY='tgv.quick-signup.identity.v1';
export const SIGNUP_MEMORY_DAYS=90;
const TTL=SIGNUP_MEMORY_DAYS*86400000;
export type SavedSignupIdentity={fullName:string;email:string;expiresAt:number};
function identity(fullName:unknown,email:unknown){
  if(typeof fullName!=='string' || typeof email!=='string')return null;
  const name=fullName.trim(),address=email.trim();
  if(name.length>160 || address.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))return null;
  return {fullName:name,email:address};
}
/** A deliberate opt-in stores only identity; never a form snapshot or private link. */
export function saveSignupIdentity(fullName:string,email:string,now=Date.now()){
  const value=identity(fullName,email);if(!value)return null;
  return JSON.stringify({...value,expiresAt:now+TTL});
}
export function readSignupIdentity(source:string|null,now=Date.now()):SavedSignupIdentity|null{
  if(!source || source.length>2000)return null;
  try{const parsed=JSON.parse(source),value=identity(parsed.fullName,parsed.email);
    if(!value || !Number.isSafeInteger(parsed.expiresAt) || parsed.expiresAt<=now || parsed.expiresAt>now+TTL)return null;
    return {...value,expiresAt:parsed.expiresAt};
  }catch{return null;}
}
