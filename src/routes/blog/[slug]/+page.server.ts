import { blogPhoto, blogPhotos } from '$lib/server/admin/blog-media';
import { readBlogBlocks } from '$lib/blog-content';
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
  return {
    post,
    blocks: readBlogBlocks(post.blocks, post.body),
    photos: await blogPhotos(platform!.env.DB, post.id),
    blogPhoto: await blogPhoto(platform!.env.DB, post.id),
  };
};
