import { supabaseAdmin } from '@/integrations/supabase/client.server';

// Public capability issuance is limited to media attached to a published listing.
// Never accept a bucket or object path from the caller.
export async function publishedListingMedia(listingId: string, includeVideo: boolean) {
  const { data: listing, error } = await supabaseAdmin.from('property_listings')
    .select('id,owner_id,status,photo_paths,video_path').eq('id', listingId)
    .eq('status', 'published').maybeSingle();
  if (error) throw new Error('Property media could not load. Please try again.');
  if (!listing || listing.status !== 'published') return { image: '', videoPlaybackUrl: '' };
  const prefix = `${listing.owner_id}/${listing.id}/`;
  async function sign(bucket: 'property-photos' | 'property-videos', path: string | undefined) {
    if (!path) return '';
    const filename = path.startsWith(prefix) ? path.slice(prefix.length) : '';
    if (!/^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|mp4|webm)$/.test(filename)) return '';
    const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, 300);
    if (error) throw new Error('Property media could not load. Please try again.');
    return data.signedUrl;
  }
  const [image, videoPlaybackUrl] = await Promise.all([
    sign('property-photos', listing.photo_paths[0]),
    includeVideo ? sign('property-videos', listing.video_path) : Promise.resolve(''),
  ]);
  return { image, videoPlaybackUrl };
}