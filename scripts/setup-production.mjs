import {readFileSync,writeFileSync,existsSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {hashPassword} from '../src/lib/server/admin/password.ts';
import {upcomingOccurrences,PLANNED_COUNT} from '../src/lib/server/events/schedule.ts';

if (process.argv[2]!=='--provision' || process.argv.length!==3) throw new Error('Use --provision. This creates only initial production records, never deploys or changes DNS.');
const configPath='wrangler.release.local.jsonc';
const config=JSON.parse(readFileSync(configPath,'utf8'));
if(config.name!=='tilburg-goes-vegan' || config.vars.APP_ENV!=='production' || config.d1_databases[0].database_name!=='tgv-production') throw new Error('Expected isolated production configuration');
const credentialsPath='.env.production-organizer';
if(!existsSync(credentialsPath)) writeFileSync(credentialsPath,`PRODUCTION_ADMIN_EMAIL=tilburg@goesvegan.nl\nPRODUCTION_ADMIN_PASSWORD=${randomBytes(24).toString('base64url')}\n`,{mode:0o600});
const credentials=readFileSync(credentialsPath,'utf8');
const password=credentials.match(/^PRODUCTION_ADMIN_PASSWORD=(.+)$/m)?.[1]?.trim();
if(!password || password.length<20) throw new Error('Missing production bootstrap password');
const secretsPath='.env.production-secrets';
if(!existsSync(secretsPath)) writeFileSync(secretsPath,`MANAGEMENT_TOKEN_SECRET=${randomBytes(32).toString('hex')}\n`,{mode:0o600});
const now=Date.now();
const passwordHash=await hashPassword(password);
const sql=[`INSERT INTO admin_users (id,email,password_hash,created_at) VALUES ('${crypto.randomUUID()}','tilburg@goesvegan.nl','${passwordHash}',${now}) ON CONFLICT(email) DO NOTHING;`,
  ...upcomingOccurrences(now,PLANNED_COUNT).map(event=>`INSERT INTO events (id,occurrence_key,slug,starts_at,ends_at,timezone,venue_id,capacity,registration_cutoff,created_at)
    SELECT '${crypto.randomUUID()}','${event.occurrenceKey}','${event.occurrenceKey}',${event.startsAt},${event.endsAt},'Europe/Amsterdam',default_venue_id,COALESCE(default_capacity,30),${event.registrationCutoff},${now}
    FROM settings WHERE id=1 AND default_venue_id IS NOT NULL ON CONFLICT(occurrence_key) DO NOTHING;`)];
const directory=mkdtempSync(join(tmpdir(),'tgv-production-'));
const file=join(directory,'bootstrap.sql');
try {
  writeFileSync(file,sql.join('\n'),{mode:0o600});
  const result=spawnSync(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),'d1','execute','tgv-production','--remote','--config',configPath,'--file',file],{stdio:['ignore','pipe','pipe']});
  if(result.status!==0) throw new Error('Production bootstrap failed; inspect Cloudflare connectivity and migrations. Credentials were not printed.');
  console.log('Production organizer and upcoming dates provisioned. Existing organizer credentials preserved. Password is in ignored .env.production-organizer; signing secret is in ignored .env.production-secrets.');
} finally { if(existsSync(file)) unlinkSync(file); rmdirSync(directory); }
