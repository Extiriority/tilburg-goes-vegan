import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { it, expect } from 'vitest';
import {
  blogInput,
  blogSlug,
  savePost,
  publishedPosts,
  deletePost,
} from '../src/lib/server/admin/blog';
import { load as detail } from '../src/routes/blog/[slug]/+page.server';
import { actions } from '../src/routes/admin/(panel)/blog/+page.server';
import { publicPath, localizedPath } from '../src/lib/public-paths';
it('validates content and keeps localized public routes separate from admin', () => {
  expect(blogSlug('Café & onze Tafel!')).toBe('cafe-onze-tafel');
  expect(
    blogInput.safeParse({
      id: '',
      version: '0',
      title: '!!!',
      excerpt: 'x',
      body: 'x',
      author: '',
      metaDescription: '',
      published: false,
    }).success,
  ).toBe(false);
  for (const path of ['/blog', '/blog/our-table', '/faq']) {
    expect(publicPath(path)).toBe(true);
    expect(localizedPath(path, 'nl')).toBe('/nl' + path);
  }
  expect(publicPath('/admin/blog')).toBe(false);
});
it('keeps drafts private, supports publication/editing and rejects stale edits/deletion', async () => {
  const mf = new Miniflare({
    modules: true,
    script: 'export default {fetch(){return new Response("test")}}',
    compatibilityDate: '2025-10-11',
    d1Databases: ['DB'],
  });
  try {
    const db = (await mf.getD1Database('DB')) as unknown as D1Database;
    for (const f of readdirSync('drizzle')
      .filter((f) => f.endsWith('.sql'))
      .sort())
      await db.exec(
        readFileSync('drizzle/' + f, 'utf8')
          .replace(/--[^\n]*\n/g, '')
          .replace(/\n/g, ' '),
      );
    const input = blogInput.parse({
      id: '',
      version: '0',
      title: 'Our table',
      excerpt: 'A community story',
      body: 'First paragraph.\n\nSecond paragraph.',
      author: 'Test author',
      metaDescription: 'A test description',
      published: false,
    });
    const result = await savePost(db, input, 1000);
    expect(result.id).toBeTruthy();
    const id = result.id!;
    expect(await publishedPosts(db)).toEqual([]);
    await expect(
      detail({ platform: { env: { DB: db } }, params: { slug: 'our-table' } } as never),
    ).rejects.toMatchObject({ status: 404 });
    expect((await savePost(db, { ...input, id, published: true }, 2000)).id).toBe(id);
    expect((await publishedPosts(db, 3))[0].published_at).toBe(2000);
    expect(await savePost(db, { ...input, id, title: 'Stale' }, 3000)).toEqual({
      error: 'conflict',
    });
    expect(await deletePost(db, id, 0)).toBe(false);
    expect(await savePost(db, { ...input, published: true }, 3000)).toEqual({ error: 'slug' });
    expect((await savePost(db, { ...input, id, version: 1, published: false }, 4000)).id).toBe(id);
    expect(await publishedPosts(db)).toEqual([]);
    expect(await deletePost(db, id, 2)).toBe(true);
    expect(await db.prepare('SELECT id FROM blog_posts').first()).toBeNull();
  } finally {
    await mf.dispose();
  }
});
it('requires organizer authentication for blog mutations', async () => {
  await expect(actions.save!({ platform: { env: {} }, locals: {} } as never)).rejects.toBeDefined();
});
