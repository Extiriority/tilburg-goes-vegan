import { runOperations } from './operations.ts';
import { smtpTransport } from './email/smtp.ts';
import { claimNotification, renderClaimedNotification, finishNotification } from './email/production-outbox.ts';

interface Env {
  DB: D1Database; APP_ENV:string; PRODUCTION_ENABLED?:string;
  MANAGEMENT_TOKEN_SECRET?:string; MAILGUN_SMTP_USERNAME?:string; MAILGUN_SMTP_PASSWORD?:string;
  WHATSAPP_INVITE_URL?:string;
}

export default {
  async scheduled(_controller, env) {
    if (env.APP_ENV !== 'production' || env.PRODUCTION_ENABLED !== 'true') return;
    // Retention must keep running even when mail credentials/provider fail.
    await runOperations(env.DB);
    const secret=env.MANAGEMENT_TOKEN_SECRET;
    if (!secret || secret.length<32 || env.MAILGUN_SMTP_USERNAME !== 'noregt@mailgun.tilburggoesvegan.nl' || !env.MAILGUN_SMTP_PASSWORD) return;
    const pending=await env.DB.prepare("SELECT 1 FROM email_outbox WHERE status='pending' AND next_attempt_at<=? AND purge_at>? AND attempts<3 LIMIT 1").bind(Date.now(),Date.now()).first();
    if (!pending) return;
    const transport=smtpTransport(env.MAILGUN_SMTP_USERNAME,env.MAILGUN_SMTP_PASSWORD);
    try { await transport.verify(); } catch { console.warn('Production SMTP preflight failed'); return; }
    try {
      for (let count=0;count<10;count++) {
        const claim=await claimNotification(env.DB,Date.now());
        if (!claim) break;
        const message=await renderClaimedNotification(env.DB,claim,secret,Date.now(),env.WHATSAPP_INVITE_URL);
        let outcome:'accepted'|'temporary'|'permanent'|'uncertain'|'obsolete'='obsolete';
        if (message) {
          try {
            const result=await transport.sendMail({from:{name:'Tilburg Goes Vegan',address:'hallo@mailgun.tilburggoesvegan.nl'},replyTo:message.replyTo ?? 'tilburg@goesvegan.nl',to:claim.recipient,
              subject:message.subject,text:message.body,html:message.html,headers:{'X-Mailgun-Track-Clicks':'no','X-Mailgun-Track-Opens':'no'}});
            outcome=result.accepted.length===1?'accepted':'uncertain';
          } catch (error) {
            const code=(error as {responseCode?:number})?.responseCode;
            outcome=code && code>=400 && code<500?'temporary':code && code>=500?'permanent':'uncertain';
          }
        }
        await finishNotification(env.DB,claim,outcome,Date.now());
      }
    } finally { transport.close(); }
  },
} satisfies ExportedHandler<Env>;
