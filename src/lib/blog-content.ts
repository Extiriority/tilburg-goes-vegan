import { z } from 'zod';

export const blogBlocks = z
  .array(
    z.discriminatedUnion('type', [
      z.object({
        id: z.uuid(),
        type: z.literal('text'),
        text: z.string().trim().min(1).max(10000),
      }),
      z.object({ id: z.uuid(), type: z.literal('photo'), caption: z.string().trim().max(500) }),
    ]),
  )
  .max(40)
  .refine((blocks) => new Set(blocks.map((b) => b.id)).size === blocks.length, 'Duplicate blocks');
export type BlogBlock = z.infer<typeof blogBlocks>[number];
export function readBlogBlocks(value: string | null | undefined, body: string): BlogBlock[] {
  if (value) {
    try {
      const parsed = blogBlocks.safeParse(JSON.parse(value));
      if (parsed.success && parsed.data.length) return parsed.data;
    } catch {
      /* Older posts retain their plain-text body. */
    }
  }
  return [{ id: '00000000-0000-4000-8000-000000000001', type: 'text', text: body }];
}
