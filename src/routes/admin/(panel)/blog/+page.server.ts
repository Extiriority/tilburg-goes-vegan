import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requireAdmin } from '$lib/server/admin/auth';
import {
  blogInput,
  blogVersion,
  savePost,
  deletePost,
  type BlogPost,
} from '$lib/server/admin/blog';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async (event) => {
  const { db } = requireAdmin(event);
  const edit = event.url.searchParams.get('edit');
  return {
    rows: (
      await db
        .prepare(
          'SELECT id,title,published_at FROM blog_posts ORDER BY updated_at DESC,id DESC LIMIT 100',
        )
        .all<Pick<BlogPost, 'id' | 'title' | 'published_at'>>()
    ).results,
    selected: edit
      ? await db.prepare('SELECT * FROM blog_posts WHERE id=?').bind(edit).first<BlogPost>()
      : null,
    saved: event.url.searchParams.has('saved'),
  };
};
export const actions: Actions = {
  save: async (event) => {
    const { db } = requireAdmin(event);
    const f = await event.request.formData();
    const input = blogInput.safeParse({
      ...Object.fromEntries(f),
      published: f.get('published') === 'on',
    });
    if (!input.success) return fail(400, { error: 'invalid' });
    let result;
    try {
      result = await savePost(db, input.data);
    } catch (error) {
      if (error instanceof Error && /UNIQUE constraint/.test(error.message))
        return fail(409, { error: 'slug' });
      throw error;
    }
    if (result.error) return fail(409, { error: result.error });
    redirect(303, '/admin/blog?edit=' + result.id + '&saved=1');
  },
  delete: async (event) => {
    const { db } = requireAdmin(event);
    const f = await event.request.formData();
    const id = z.uuid().safeParse(f.get('id'));
    const v = blogVersion.safeParse(f.get('version'));
    if (!id.success || !v.success) return fail(400, { error: 'invalid' });
    if (!(await deletePost(db, id.data, v.data))) return fail(409, { error: 'conflict' });
    redirect(303, '/admin/blog');
  },
};
