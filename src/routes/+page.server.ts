import { dev } from "$app/environment";
import { publishedPosts } from '$lib/server/admin/blog';
import {
  upcomingOccurrences,
  availability,
  registrationOpensAt,
  UPCOMING_COUNT,
} from '$lib/server/events/schedule';
import type { PageServerLoad } from './$types';
import type { Actions } from '@sveltejs/kit';
import { confirmedSite } from '$lib/server/site';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { registrationEnabled } from '$lib/server/registrations/config';
import { createSubmissionToken, createFormGuard, verifyFormGuard } from '$lib/server/registrations/tokens';
import { readRegistrationForm } from '$lib/server/registrations/validation';
import { register, RegistrationError } from '$lib/server/registrations/service';
import { registrationWindow } from '$lib/server/events/window';
import { publishedAnnouncements } from '$lib/server/admin/announcements';

export const load = async ({ platform, locals }: Pick<Parameters<PageServerLoad>[0],'platform'|'locals'>) => {
  const now = Date.now();
  const occurrences = upcomingOccurrences(now);
  const ready = registrationEnabled(platform?.env, locals.stagingAccess);
  const submissionToken = ready ? await createSubmissionToken(platform!.env.MANAGEMENT_TOKEN_SECRET!) : '';
  const registration = {
    registrationReady: ready,
    submissionToken,
    formGuard: ready ? await createFormGuard(platform!.env.MANAGEMENT_TOKEN_SECRET!,submissionToken,now) : '',
    recipes: [] as {
      slug: string;
      title: string;
      category: string;
      cover_id: string | null;
      cover_alt: string | null;
    }[],
    posts: [] as Awaited<ReturnType<typeof publishedPosts>>,
    hasRecipes: false,
    announcements: [] as Awaited<ReturnType<typeof publishedAnnouncements>>,
  };
  if (!platform?.env.DB)
    return {
      ...registration,
      site: confirmedSite,
      gatherings: occurrences.map((event) => ({
        ...event,
        paymentPilot:false,
        id: '',
        canRegister: false,
        registrationOpensAt: registrationOpensAt(event.startsAt),
        venue: confirmedSite.venue,
        address: confirmedSite.address,
        mapsUrl: confirmedSite.mapsUrl,
        availability: 'setup_pending',
      })),
    };
  const rows = await platform.env.DB.prepare(
    `
    SELECT e.capacity-MAX(0,3-(SELECT count(*) FROM confirmed_participants WHERE event_id=e.id AND role='chef')) -MAX(0,3-(SELECT count(*) FROM confirmed_participants WHERE event_id=e.id AND role='helper_chef')) AS public_capacity,(SELECT count(*) FROM confirmed_participants WHERE event_id=e.id AND role='helper_chef') AS helpers,e.payment_pilot,e.id,e.slug,e.occurrence_key,e.starts_at,e.ends_at,e.registration_cutoff,e.capacity,e.status,v.name AS venue,v.address,
      (SELECT COALESCE(sum(seats),0) FROM confirmed_participants r WHERE r.event_id=e.id) AS confirmed
    FROM events e JOIN venues v ON v.id=e.venue_id WHERE e.ends_at>? ORDER BY e.starts_at,e.id LIMIT ?
  `,
  )
    .bind(now, UPCOMING_COUNT)
    .all<{
      public_capacity:number;
      helpers:number;
      payment_pilot:number;
      id: string;
      slug: string;
      occurrence_key: string;
      starts_at: number;
      ends_at: number;
      registration_cutoff: number;
      capacity: number;
      status: string;
      confirmed: number;
      venue: string;
      address: string;
    }>();
  const [recipe, announcements, posts, recipeData] = await Promise.all([
    platform.env.DB.prepare('SELECT id FROM recipes LIMIT 1').first(),
    publishedAnnouncements(platform.env.DB),
    publishedPosts(platform.env.DB, 3),
    platform.env.DB.prepare(
      'SELECT r.slug,r.title,r.category,m.id AS cover_id,m.alt_text AS cover_alt FROM recipes r LEFT JOIN recipe_media rm ON rm.recipe_id=r.id AND rm.is_cover=1 LEFT JOIN media_assets m ON m.id=rm.media_id WHERE r.published_at IS NOT NULL ORDER BY r.published_at DESC,r.id DESC LIMIT 12',
    ).all<{
      slug: string;
      title: string;
      category: string;
      cover_id: string | null;
      cover_alt: string | null;
    }>(),
  ]);
  const hasRecipes = !!recipe;
  const gatherings = await Promise.all(
    rows.results.map(async (row) => {
      const window = await registrationWindow(platform.env.DB, row.id);
      const opensAt = window?.opensAt ?? registrationOpensAt(row.starts_at);
      const availableNow=now>=opensAt && ready && row.status==='scheduled' && now<row.registration_cutoff;
      const canRegisterGuest=availableNow && (!row.payment_pilot || (dev && row.confirmed<row.public_capacity));
      const canRegisterHelper=availableNow && (!row.payment_pilot || (dev && row.helpers<3 && row.confirmed<row.public_capacity+1));
      return {
        canRegisterGuest,canRegisterHelper,
        helperPlacesLeft: Math.max(0,3-row.helpers),
        paymentPilot: dev && row.payment_pilot===1,
        occurrenceKey: row.occurrence_key,
        slug: row.slug,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        registrationOpensAt: opensAt,
        id: row.id,
        canRegister:
          canRegisterGuest || canRegisterHelper,
        registrationCutoff: row.registration_cutoff,
        venue: row.venue,
        address: row.address,
        mapsUrl:
          row.address === confirmedSite.address
            ? confirmedSite.mapsUrl
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(row.address)}`,
        availability: row.payment_pilot && canRegisterHelper && !canRegisterGuest ? 'almost_full' : availability(
          {
            registrationOpensAt: opensAt,
            status: row.status,
            registrationCutoff: row.registration_cutoff,
            capacity: row.payment_pilot?row.public_capacity:row.capacity,
          },
          row.confirmed,
          now,
        ),
      };
    }),
  );
  return {
    ...registration,
    recipes: recipeData.results,
    posts,
    hasRecipes,
    announcements,
    site: confirmedSite,
    gatherings: gatherings.length
      ? gatherings
      : occurrences.map((occurrence) => ({
          ...occurrence,
          paymentPilot:false,
          id: '',
          canRegister: false,
          registrationOpensAt: registrationOpensAt(occurrence.startsAt),
          venue: confirmedSite.venue,
          address: confirmedSite.address,
          mapsUrl: confirmedSite.mapsUrl,
          availability: 'setup_pending',
        })),
  };
};

export const actions: Actions = {
  register: async ({ request, platform, locals }) => {
    if (!registrationEnabled(platform?.env, locals.stagingAccess))
      return fail(503, { registrationError: 'unavailable', registrationFields: [] as string[] });
    const fields = await request.formData();
    if (!await verifyFormGuard(platform!.env.MANAGEMENT_TOKEN_SECRET!,String(fields.get('submissionToken') ?? ''),String(fields.get('formGuard') ?? ''),String(fields.get('website') ?? ''))) return fail(400,{registrationError:'invalid_token',registrationFields:[] as string[]});
    const parsed = readRegistrationForm(fields);
    if (!parsed.success)
      return fail(400, {
        registrationError: 'invalid',
        registrationFields: [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))],
      });
    let token: string;
    try {
      ({ token } = await register(
        platform!.env.DB,
        platform!.env.MANAGEMENT_TOKEN_SECRET!,
        parsed.data,
        Date.now(),dev,
      ));
    } catch (error) {
      return fail(error instanceof RegistrationError ? 400 : 500, {
        registrationError: error instanceof RegistrationError ? error.code : 'server',
        registrationFields: [] as string[],
      });
    }
    redirect(303, `/registration/manage/${token}`);
  },
  language: async ({ request, cookies, url }) => {
    const language = z.enum(['en', 'nl']).safeParse((await request.formData()).get('language'));
    if (!language.success) return fail(400);
    cookies.set('language', language.data, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 365 * 24 * 60 * 60,
    });
    if (request.headers.get('x-sveltekit-action') === 'true') return { language: language.data };
    redirect(303, `/${language.data}/`);
  },
};
