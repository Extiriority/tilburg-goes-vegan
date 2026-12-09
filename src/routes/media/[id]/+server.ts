import { error } from '@sveltejs/kit';
export const GET = async ({ params, platform, url }: import('./$types').RequestEvent) => {
  if (!platform?.env.DB || !platform.env.MEDIA) error(404, 'Image not found');
  const asset = await platform.env.DB.prepare(
    `SELECT m.r2_key FROM media_assets m WHERE m.id=? AND (EXISTS(SELECT 1 FROM recipe_media rm JOIN recipes r ON r.id=rm.recipe_id WHERE rm.media_id=m.id) OR EXISTS(SELECT 1 FROM blog_media bm JOIN blog_posts p ON p.id=bm.post_id WHERE bm.media_id=m.id AND p.published_at IS NOT NULL)) LIMIT 1`,
  )
    .bind(params.id)
    .first<{ r2_key: string }>();
  if (!asset) error(404, 'Image not found');
  const key =
    url.searchParams.get('size') === 'thumb'
      ? asset.r2_key.replace('/full.webp', '/thumb.webp')
      : asset.r2_key;
  const object = await platform.env.MEDIA.get(key);
  if (!object) error(404, 'Image not found');
  return new Response(object.body, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': asset.r2_key.startsWith('blogs/') ? 'no-store' : 'public,max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
