import { error } from '@sveltejs/kit';
import { requireAdmin } from '$lib/server/admin/auth';
export const GET: import('./$types').RequestHandler = async (event) => {
  const { db } = requireAdmin(event);
  if (!event.platform?.env.MEDIA) error(404);
  const asset = await db
    .prepare(
      'SELECT m.r2_key FROM media_assets m JOIN blog_media bm ON bm.media_id=m.id WHERE m.id=?',
    )
    .bind(event.params.id)
    .first<{ r2_key: string }>();
  if (!asset) error(404);
  const object = await event.platform.env.MEDIA.get(
    event.url.searchParams.get('size') === 'thumb'
      ? asset.r2_key.replace('/full.webp', '/thumb.webp')
      : asset.r2_key,
  );
  if (!object) error(404);
  return new Response(object.body, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private,no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
