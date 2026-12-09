import { publishedPosts } from '$lib/server/admin/blog';
export const load: import('./$types').PageServerLoad = async ({ platform }) => ({
  posts: platform?.env.DB ? await publishedPosts(platform.env.DB) : [],
});
