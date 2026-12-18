import { webpDimensions } from './media';
import { AdminError } from './service';

export type BlogPhoto = { id: string; alt_text: string; width: number; height: number };
export async function blogPhoto(db: D1Database, postId: string, slot = 'cover') {
  return db
    .prepare(
      'SELECT m.id,m.alt_text,m.width,m.height FROM blog_media bm JOIN media_assets m ON m.id=bm.media_id WHERE bm.post_id=? AND bm.slot=?',
    )
    .bind(postId, slot)
    .first<BlogPhoto>();
}
export async function blogPhotos(db: D1Database, postId: string) {
  return (
    await db
      .prepare(
        'SELECT bm.slot,m.id,m.alt_text,m.width,m.height FROM blog_media bm JOIN media_assets m ON m.id=bm.media_id WHERE bm.post_id=?',
      )
      .bind(postId)
      .all<BlogPhoto & { slot: string }>()
  ).results;
}
async function checkSlot(db: D1Database, postId: string, slot: string) {
  if (slot === 'cover') return;
  if (
    !(await db
      .prepare(
        "SELECT id FROM blog_posts WHERE id=? AND EXISTS(SELECT 1 FROM json_each(COALESCE(blocks,'[]')) WHERE json_extract(value,'$.type')='photo' AND json_extract(value,'$.id')=?)",
      )
      .bind(postId, slot)
      .first())
  )
    throw new AdminError('Save this photo block first');
}
export async function cleanupBlogMedia(db: D1Database, bucket: R2Bucket) {
  const unused = await db
    .prepare(
      "SELECT id,r2_key FROM media_assets m WHERE r2_key LIKE 'blogs/%/full.webp' AND NOT EXISTS(SELECT 1 FROM blog_media WHERE media_id=m.id)",
    )
    .all<{ id: string; r2_key: string }>();
  let pendingCleanup = 0;
  for (const photo of unused.results) {
    try {
      await bucket.delete([photo.r2_key, photo.r2_key.replace('/full.webp', '/thumb.webp')]);
      await db
        .prepare(
          'DELETE FROM media_assets WHERE id=? AND NOT EXISTS(SELECT 1 FROM blog_media WHERE media_id=media_assets.id)',
        )
        .bind(photo.id)
        .run();
    } catch {
      pendingCleanup++;
    }
  }
  return { pendingCleanup };
}
export async function uploadBlogPhoto(
  db: D1Database,
  bucket: R2Bucket,
  postId: string,
  version: number,
  files: File[],
  thumbnails: File[],
  now = Date.now(),
  slot = 'cover',
) {
  await checkSlot(db, postId, slot);
  if (files.length !== 1 || thumbnails.length !== 1)
    throw new AdminError('Choose one photo and apply the crop');
  if (files[0].size > 2000000 || thumbnails[0].size > 2000000)
    throw new AdminError('Converted image too large');
  const bytes = new Uint8Array(await files[0].arrayBuffer()),
    thumb = new Uint8Array(await thumbnails[0].arrayBuffer());
  const dimensions = webpDimensions(bytes),
    small = webpDimensions(thumb);
  if (small.width > 640 || small.height > 640) throw new AdminError('Thumbnail exceeds 640 pixels');
  const id = crypto.randomUUID(),
    key = `blogs/${id}/full.webp`,
    thumbKey = `blogs/${id}/thumb.webp`;
  try {
    await bucket.put(key, bytes, { httpMetadata: { contentType: 'image/webp' } });
    await bucket.put(thumbKey, thumb, { httpMetadata: { contentType: 'image/webp' } });
    await db.batch([
      db
        .prepare('UPDATE blog_posts SET version=version+1,updated_at=? WHERE id=? AND version=?')
        .bind(now, postId, version),
      db
        .prepare('INSERT INTO admin_write_receipts VALUES (?,changes(),?)')
        .bind(crypto.randomUUID(), now),
      db.prepare('DELETE FROM blog_media WHERE post_id=? AND slot=?').bind(postId, slot),
      db
        .prepare(
          "INSERT INTO media_assets(id,r2_key,mime_type,width,height,alt_text,created_at) SELECT ?,?,'image/webp',?,?,title,? FROM blog_posts WHERE id=?",
        )
        .bind(id, key, dimensions.width, dimensions.height, now, postId),
      db
        .prepare('INSERT INTO blog_media(post_id,media_id,slot) VALUES(?,?,?)')
        .bind(postId, id, slot),
    ]);
  } catch {
    await bucket.delete([key, thumbKey]);
    throw new AdminError('Photo could not be saved. Reload before trying again.');
  }
  return cleanupBlogMedia(db, bucket);
}
export async function deleteBlogPhoto(
  db: D1Database,
  bucket: R2Bucket,
  postId: string,
  version: number,
  now = Date.now(),
  slot = 'cover',
) {
  await db.batch([
    db
      .prepare('UPDATE blog_posts SET version=version+1,updated_at=? WHERE id=? AND version=?')
      .bind(now, postId, version),
    db
      .prepare('INSERT INTO admin_write_receipts VALUES (?,changes(),?)')
      .bind(crypto.randomUUID(), now),
    db.prepare('DELETE FROM blog_media WHERE post_id=? AND slot=?').bind(postId, slot),
  ]);
  return cleanupBlogMedia(db, bucket);
}
export async function describeBlogPhoto(
  db: D1Database,
  postId: string,
  version: number,
  mediaId: string,
  alt: string,
  now = Date.now(),
) {
  if (!alt.trim() || alt.length > 500) throw new AdminError('Check the photo description');
  await db.batch([
    db
      .prepare(
        'UPDATE blog_posts SET version=version+1,updated_at=? WHERE id=? AND version=? AND EXISTS(SELECT 1 FROM blog_media WHERE post_id=blog_posts.id AND media_id=?)',
      )
      .bind(now, postId, version, mediaId),
    db
      .prepare('INSERT INTO admin_write_receipts VALUES (?,changes(),?)')
      .bind(crypto.randomUUID(), now),
    db.prepare('UPDATE media_assets SET alt_text=? WHERE id=?').bind(alt.trim(), mediaId),
  ]);
}
