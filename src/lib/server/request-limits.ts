export async function allowPublicWrite(db:D1Database, secret:string, address:string, action:'register'|'manage'|'reset', now=Date.now()) {
  const window=600000;
  const expires=Math.floor(now/window)*window+window;
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  // Window in the keyed hash prevents tracking one IP across windows.
  const digest=await crypto.subtle.sign('HMAC',key,encoder.encode(`${action}:${expires}:${address}`));
  const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  const result=await db.prepare(`INSERT INTO request_limits (key,attempts,expires_at) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts`).bind(hash,expires).first<{attempts:number}>();
  return !!result && result.attempts <= (action==='register'?10:action==='reset'?3:60);
}
