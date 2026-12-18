import { z } from 'zod';
import { blogBlocks } from '../../blog-content';
export const blogVersion = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative());
export function blogSlug(title: string) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 160)
    .replace(/-$/, '');
}
export const blogInput = z
  .object({
    id: z.union([z.uuid(), z.literal('')]),
    version: blogVersion,
    title: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .refine((title) => !!blogSlug(title)),
    excerpt: z.string().trim().min(1).max(400),
    body: z.string().trim().max(30000).default(''),
    blocks: z
      .string()
      .max(100000)
      .optional()
      .transform((value, ctx) => {
        if (value === undefined) return null;
        try {
          return blogBlocks.parse(JSON.parse(value));
        } catch {
          ctx.addIssue({ code: 'custom', message: 'Check the content blocks' });
          return z.NEVER;
        }
      }),
    author: z.string().trim().max(120),
    metaDescription: z.string().trim().max(320),
    published: z.boolean(),
  })
  .refine(
    (value) =>
      value.blocks ? value.blocks.some((b) => b.type === 'text' && b.text.length) : !!value.body,
    'Add text to the post',
  );
export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  blocks?: string | null;
  author: string | null;
  meta_description: string | null;
  published_at: number | null;
  updated_at: number;
  version: number;
  cover_id?: string | null;
  cover_alt?: string | null;
};
export async function publishedPosts(db: D1Database, limit = 100) {
  return (
    await db
      .prepare(
        "SELECT p.*,m.id AS cover_id,m.alt_text AS cover_alt FROM blog_posts p LEFT JOIN blog_media bm ON bm.post_id=p.id AND bm.slot='cover' LEFT JOIN media_assets m ON m.id=bm.media_id WHERE p.published_at IS NOT NULL ORDER BY p.published_at DESC,p.id DESC LIMIT ?",
      )
      .bind(limit)
      .all<BlogPost>()
  ).results;
}
export async function savePost(db: D1Database, input: z.infer<typeof blogInput>, now = Date.now()) {
  const slug = blogSlug(input.title);
  const body = input.blocks
    ? input.blocks
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('\n\n')
    : input.body;
  if (body.length > 30000) return { error: 'conflict' as const };
  const blocks = input.blocks ? JSON.stringify(input.blocks) : null;
  if (
    await db
      .prepare('SELECT id FROM blog_posts WHERE slug=? AND id<>?')
      .bind(slug, input.id)
      .first()
  )
    return { error: 'slug' as const };
  if (!input.id) {
    const id = crypto.randomUUID();
    await db
      .prepare(
        'INSERT INTO blog_posts(id,slug,title,excerpt,body,author,meta_description,published_at,updated_at,blocks) VALUES(?,?,?,?,?,?,?,?,?,?)',
      )
      .bind(
        id,
        slug,
        input.title,
        input.excerpt,
        body,
        input.author || null,
        input.metaDescription || null,
        input.published ? now : null,
        now,
        blocks,
      )
      .run();
    return { id };
  }
  const write = db
    .prepare(
      `UPDATE blog_posts SET slug=?,title=?,excerpt=?,body=?,author=?,meta_description=?,published_at=CASE WHEN ? THEN COALESCE(published_at,?) ELSE NULL END,updated_at=?,blocks=?,version=version+1 WHERE id=? AND version=?`,
    )
    .bind(
      slug,
      input.title,
      input.excerpt,
      body,
      input.author || null,
      input.metaDescription || null,
      input.published ? 1 : 0,
      now,
      now,
      blocks,
      input.id,
      input.version,
    );
  try {
    await db.batch([
      write,
      db
        .prepare('INSERT INTO admin_write_receipts VALUES (?,changes(),?)')
        .bind(crypto.randomUUID(), now),
      ...(input.blocks
        ? [
            db
              .prepare(
                "DELETE FROM blog_media WHERE post_id=? AND slot<>'cover' AND slot NOT IN (SELECT json_extract(value,'$.id') FROM json_each(?) WHERE json_extract(value,'$.type')='photo')",
              )
              .bind(input.id, blocks),
          ]
        : []),
    ]);
  } catch (error) {
    if (
      String(error).includes('admin_write_receipts') ||
      String(error).includes('CHECK constraint')
    )
      return { error: 'conflict' as const };
    throw error;
  }
  return { id: input.id };
}
export async function deletePost(db: D1Database, id: string, version: number) {
  return !!(await db
    .prepare('DELETE FROM blog_posts WHERE id=? AND version=? RETURNING id')
    .bind(id, version)
    .first<{ id: string }>());
}
