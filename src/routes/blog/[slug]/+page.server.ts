import { blogPhoto } from '$lib/server/admin/blog-media';
import { error } from '@sveltejs/kit';
import type { BlogPost } from '$lib/server/admin/blog';
export const load: import('./$types').PageServerLoad = async ({ platform, params }) => {
  const post = platform?.env.DB
    ? await platform.env.DB.prepare(
        'SELECT * FROM blog_posts WHERE slug=? AND published_at IS NOT NULL',
      )
        .bind(params.slug)
        .first<BlogPost>()
    : null;
  if (!post) error(404, 'Post not found');
  return { post, blogPhoto: await blogPhoto(platform!.env.DB, post.id) };
};
