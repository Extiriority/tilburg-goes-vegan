import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { beforeEach, afterEach, it, expect } from 'vitest';
import { blogInput, savePost, deletePost, publishedPosts } from '../src/lib/server/admin/blog';
import {
  uploadBlogPhoto,
  deleteBlogPhoto,
  describeBlogPhoto,
  cleanupBlogMedia,
  blogPhoto,
} from '../src/lib/server/admin/blog-media';
import { cleanupUnusedRecipeMedia } from '../src/lib/server/admin/media';
import { GET as publicImage } from '../src/routes/media/[id]/+server';
import { GET as privateImage } from '../src/routes/admin/(panel)/blog/photo/[id]/+server';
let mf: Miniflare, db: D1Database, bucket: R2Bucket, id: string;
const input = blogInput.parse({
  id: '',
  version: '0',
  title: 'Synthetic story',
  excerpt: 'A test introduction',
  body: 'A test story.',
  author: '',
  metaDescription: '',
  published: false,
});
const bytes = new Uint8Array(
  Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64'),
);
const file = new File([bytes], 'synthetic.webp', { type: 'image/webp' });
const blockId = 'c48aa24c-bede-4bfc-a0f6-753af5e0de23';
it('preserves cover and independent inline photos, ordering and stale-write safety', async () => {
  const textId = 'c48aa24c-bede-4bfc-a0f6-753af5e0de24';
  const blocks = [
    { id: textId, type: 'text', text: 'Before the photo.' },
    { id: blockId, type: 'photo', caption: 'Our first dinner.' },
  ];
  const structured = blogInput.parse({
    ...input,
    id,
    version: '0',
    blocks: JSON.stringify(blocks),
  });
  await savePost(db, structured, 1100);
  await uploadBlogPhoto(db, bucket, id, 1, [file], [file], 1200, blockId);
  const inline = (await blogPhoto(db, id, blockId))!;
  await uploadBlogPhoto(db, bucket, id, 2, [file], [file], 1300);
  const cover = (await blogPhoto(db, id))!;
  expect(inline.id).not.toBe(cover.id);
  await expect(
    uploadBlogPhoto(db, bucket, id, 3, [file], [file], 1400, crypto.randomUUID()),
  ).rejects.toThrow();
  expect(await savePost(db, { ...structured, version: 2, blocks: [] }, 1500)).toEqual({
    error: 'conflict',
  });
  expect((await blogPhoto(db, id, blockId))?.id).toBe(inline.id);
  expect(
    (
      await savePost(
        db,
        { ...structured, version: 3, blocks: [blocks[1], blocks[0]] as typeof structured.blocks },
        1600,
      )
    ).id,
  ).toBe(id);
  expect(
    JSON.parse(
      (await db
        .prepare('SELECT blocks FROM blog_posts WHERE id=?')
        .bind(id)
        .first<{ blocks: string }>())!.blocks,
    )[0].id,
  ).toBe(blockId);
  await savePost(
    db,
    { ...structured, version: 4, blocks: [blocks[0]] as typeof structured.blocks },
    1700,
  );
  expect(await blogPhoto(db, id, blockId)).toBeNull();
  await cleanupBlogMedia(db, bucket);
  expect(await bucket.get(`blogs/${inline.id}/full.webp`)).toBeNull();
  expect((await blogPhoto(db, id))?.id).toBe(cover.id);
});

it('rejects duplicate or invalid block references without replacing legacy text', () => {
  expect(
    blogInput.safeParse({
      ...input,
      version: '0',
      blocks: JSON.stringify([{ id: blockId, type: 'photo', caption: '' }]),
    }).success,
  ).toBe(false);
  expect(
    blogInput.safeParse({
      ...input,
      version: '0',
      blocks: JSON.stringify([
        { id: blockId, type: 'text', text: 'x' },
        { id: blockId, type: 'text', text: 'y' },
      ]),
    }).success,
  ).toBe(false);
});

it('migrates existing covers and plain-text posts without losing their links', async () => {
  const legacy = new Miniflare({
    modules: true,
    script: 'export default {fetch(){return new Response("test")}}',
    compatibilityDate: '2025-10-11',
    d1Databases: ['DB'],
  });
  try {
    const old = (await legacy.getD1Database('DB')) as unknown as D1Database;
    for (const name of readdirSync('drizzle')
      .filter((name) => name.endsWith('.sql') && !name.startsWith('0027'))
      .sort()) {
      await old.batch(
        readFileSync('drizzle/' + name, 'utf8')
          .split('--> statement-breakpoint')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => old.prepare(s)),
      );
    }
    await old
      .prepare(
        "INSERT INTO blog_posts(id,slug,title,excerpt,body,updated_at) VALUES('legacy','legacy','Legacy','Intro','Original paragraphs',1000)",
      )
      .run();
    await old
      .prepare(
        "INSERT INTO media_assets(id,r2_key,mime_type,width,height,alt_text,created_at) VALUES('legacy-photo','blogs/legacy/full.webp','image/webp',1,1,'Original description',1000)",
      )
      .run();
    await old
      .prepare("INSERT INTO blog_media(post_id,media_id) VALUES('legacy','legacy-photo')")
      .run();
    await old.batch(
      readFileSync('drizzle/0027_flowery_gateway.sql', 'utf8')
        .split('--> statement-breakpoint')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => old.prepare(s)),
    );
    expect(
      await old.prepare("SELECT slot,media_id FROM blog_media WHERE post_id='legacy'").first(),
    ).toEqual({ slot: 'cover', media_id: 'legacy-photo' });
    expect(
      await old.prepare("SELECT body,blocks FROM blog_posts WHERE id='legacy'").first(),
    ).toEqual({ body: 'Original paragraphs', blocks: null });
    expect((await old.prepare('PRAGMA foreign_key_check').all()).results).toEqual([]);
  } finally {
    await legacy.dispose();
  }
});
beforeEach(async () => {
  mf = new Miniflare({
    modules: true,
    script: 'export default {fetch(){return new Response("test")}}',
    compatibilityDate: '2025-10-11',
    d1Databases: ['DB'],
    r2Buckets: ['MEDIA'],
  });
  db = (await mf.getD1Database('DB')) as unknown as D1Database;
  bucket = (await mf.getR2Bucket('MEDIA')) as unknown as R2Bucket;
  for (const f of readdirSync('drizzle')
    .filter((f) => f.endsWith('.sql'))
    .sort())
    await db.batch(
      readFileSync('drizzle/' + f, 'utf8')
        .split('--> statement-breakpoint')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => db.prepare(s)),
    );
  id = (await savePost(db, input, 1000)).id!;
});
afterEach(async () => {
  await mf.dispose();
});
function event(mediaId: string, admin = false) {
  return {
    params: { id: mediaId },
    platform: { env: { DB: db, MEDIA: bucket } },
    url: new URL('https://example.invalid/media/' + mediaId),
    locals: { stagingAccess: true, ...(admin ? { admin: { id: 'synthetic-admin' } } : {}) },
  } as never;
}
it('allows exactly one validated photo and keeps draft images private through publication changes', async () => {
  await expect(uploadBlogPhoto(db, bucket, id, 0, [file, file], [file, file])).rejects.toThrow();
  await expect(
    uploadBlogPhoto(db, bucket, id, 0, [new File(['bad'], 'bad.webp')], [file]),
  ).rejects.toThrow();
  await uploadBlogPhoto(db, bucket, id, 0, [file], [file], 2000);
  const photo = (await blogPhoto(db, id))!;
  await expect(publicImage(event(photo.id))).rejects.toMatchObject({ status: 404 });
  await expect(privateImage(event(photo.id))).rejects.toMatchObject({ status: 303 });
  const preview = await privateImage(event(photo.id, true));
  expect(preview.status).toBe(200);
  expect(preview.headers.get('Cache-Control')).toContain('no-store');
  await savePost(db, { ...input, id, version: 1, published: true }, 3000);
  expect((await publishedPosts(db))[0].cover_id).toBe(photo.id);
  const publicResponse = await publicImage(event(photo.id));
  expect(publicResponse.status).toBe(200);
  expect(publicResponse.headers.get('Cache-Control')).toBe('no-store');
  await savePost(db, { ...input, id, version: 2, published: false }, 4000);
  await expect(publicImage(event(photo.id))).rejects.toMatchObject({ status: 404 });
});
it('rejects stale photo writes, replaces one photo and cleans both variants after deletion', async () => {
  await uploadBlogPhoto(db, bucket, id, 0, [file], [file]);
  const first = (await blogPhoto(db, id))!;
  await expect(uploadBlogPhoto(db, bucket, id, 0, [file], [file])).rejects.toThrow();
  expect((await bucket.list()).objects).toHaveLength(2);
  await uploadBlogPhoto(db, bucket, id, 1, [file], [file]);
  const second = (await blogPhoto(db, id))!;
  expect(second.id).not.toBe(first.id);
  expect((await bucket.list()).objects).toHaveLength(2);
  await expect(describeBlogPhoto(db, id, 2, first.id, 'Wrong image')).rejects.toThrow();
  await describeBlogPhoto(db, id, 2, second.id, 'A clear test photo');
  expect((await blogPhoto(db, id))!.alt_text).toBe('A clear test photo');
  await expect(deleteBlogPhoto(db, bucket, id, 2)).rejects.toThrow();
  await cleanupUnusedRecipeMedia(db, bucket);
  expect(await blogPhoto(db, id)).toBeTruthy();
  await deleteBlogPhoto(db, bucket, id, 3);
  expect(await blogPhoto(db, id)).toBeNull();
  expect((await bucket.list()).objects).toHaveLength(0);
});
it('rolls back a failed photo replacement without losing the previous photo', async () => {
  await uploadBlogPhoto(db, bucket, id, 0, [file], [file]);
  const photo = await blogPhoto(db, id);
  await db
    .prepare(
      "CREATE TRIGGER reject_blog_photo BEFORE INSERT ON blog_media BEGIN SELECT RAISE(ABORT,'synthetic failure'); END",
    )
    .run();
  await expect(uploadBlogPhoto(db, bucket, id, 1, [file], [file])).rejects.toThrow();
  expect(await blogPhoto(db, id)).toEqual(photo);
  expect((await bucket.list()).objects).toHaveLength(2);
  expect(
    await db.prepare('SELECT version FROM blog_posts WHERE id=?').bind(id).first('version'),
  ).toBe(1);
});
it('cascades post photo links and retains failed storage cleanup for a later retry', async () => {
  await uploadBlogPhoto(db, bucket, id, 0, [file], [file]);
  expect(await deletePost(db, id, 1)).toBe(true);
  expect(await blogPhoto(db, id)).toBeNull();
  const failing = {
    delete: async () => {
      throw new Error('synthetic storage failure');
    },
  } as unknown as R2Bucket;
  expect(await cleanupBlogMedia(db, failing)).toEqual({ pendingCleanup: 1 });
  expect(await db.prepare('SELECT count(*) AS count FROM media_assets').first('count')).toBe(1);
  expect(await cleanupBlogMedia(db, bucket)).toEqual({ pendingCleanup: 0 });
  expect((await bucket.list()).objects).toHaveLength(0);
});
