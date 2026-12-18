import {
  blogPhoto,
  blogPhotos,
  uploadBlogPhoto,
  deleteBlogPhoto,
  describeBlogPhoto,
  cleanupBlogMedia,
} from '$lib/server/admin/blog-media';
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
    photo: edit ? await blogPhoto(db, edit) : null,
    photos: edit ? await blogPhotos(db, edit) : [],
    mediaReady: !!event.platform?.env.MEDIA,
    cleanup: event.url.searchParams.has('cleanup'),
  };
};
export const actions: Actions = {
  photos: async (event) => {
    const { db } = requireAdmin(event);
    const f = await event.request.formData();
    const id = z.uuid().safeParse(f.get('id')),
      version = blogVersion.safeParse(f.get('version'));
    if (!id.success || !version.success || !event.platform?.env.MEDIA)
      return fail(400, { error: 'photo' });
    let cleanup;
    try {
      cleanup = await uploadBlogPhoto(
        db,
        event.platform.env.MEDIA,
        id.data,
        version.data,
        f.getAll('photos').filter((v): v is File => v instanceof File && v.size > 0),
        f.getAll('thumbnails').filter((v): v is File => v instanceof File && v.size > 0),
        Date.now(),
        String(f.get('slot') ?? 'cover'),
      );
    } catch {
      return fail(409, { error: 'photo' });
    }
    redirect(
      303,
      '/admin/blog?edit=' + id.data + '&saved=1' + (cleanup.pendingCleanup ? '&cleanup=1' : ''),
    );
  },
  deletePhoto: async (event) => {
    const { db } = requireAdmin(event);
    const f = await event.request.formData();
    const id = z.uuid().safeParse(f.get('id')),
      version = blogVersion.safeParse(f.get('version'));
    if (!id.success || !version.success || !event.platform?.env.MEDIA)
      return fail(400, { error: 'photo' });
    let cleanup;
    try {
      cleanup = await deleteBlogPhoto(
        db,
        event.platform.env.MEDIA,
        id.data,
        version.data,
        Date.now(),
        String(f.get('slot') ?? 'cover'),
      );
    } catch {
      return fail(409, { error: 'photo' });
    }
    redirect(
      303,
      '/admin/blog?edit=' + id.data + '&saved=1' + (cleanup.pendingCleanup ? '&cleanup=1' : ''),
    );
  },
  photoDetails: async (event) => {
    const { db } = requireAdmin(event);
    const f = await event.request.formData();
    const id = z.uuid().safeParse(f.get('id')),
      version = blogVersion.safeParse(f.get('version'));
    if (!id.success || !version.success) return fail(400, { error: 'photo' });
    try {
      await describeBlogPhoto(
        db,
        id.data,
        version.data,
        String(f.get('mediaId') ?? ''),
        String(f.get('alt') ?? ''),
      );
    } catch {
      return fail(409, { error: 'photo' });
    }
    redirect(303, '/admin/blog?edit=' + id.data + '&saved=1');
  },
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
    if (event.platform?.env.MEDIA) await cleanupBlogMedia(db, event.platform.env.MEDIA);
    redirect(303, '/admin/blog?edit=' + result.id + '&saved=1');
  },
  delete: async (event) => {
    const { db } = requireAdmin(event);
    const f = await event.request.formData();
    const id = z.uuid().safeParse(f.get('id'));
    const v = blogVersion.safeParse(f.get('version'));
    if (!id.success || !v.success) return fail(400, { error: 'invalid' });
    if (!(await deletePost(db, id.data, v.data))) return fail(409, { error: 'conflict' });
    if (event.platform?.env.MEDIA) await cleanupBlogMedia(db, event.platform.env.MEDIA);
    redirect(303, '/admin/blog');
  },
};
