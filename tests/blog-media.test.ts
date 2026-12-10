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
