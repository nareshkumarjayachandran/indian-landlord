import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ read: vi.fn(), sign: vi.fn(), eq: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: () => ({ select: () => ({ eq: mocks.eq }) }),
  storage: { from: (bucket: string) => ({ createSignedUrl: (path: string, ttl: number) => mocks.sign(bucket, path, ttl) }) },
} }));
import { publishedListingMedia } from '@/lib/listing-media.server';
describe('Public listing media access', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const owner = '22222222-2222-4222-8222-222222222222';
  const photo = `${owner}/${id}/photo.jpg`;
  const video = `${owner}/${id}/video.mp4`;
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.eq.mockReturnValue({ eq: mocks.eq, maybeSingle: mocks.read });
    mocks.read.mockResolvedValue({ data: { id, owner_id: owner, status: 'published', photo_paths: [photo], video_path: video }, error: null });
    mocks.sign.mockImplementation(async (bucket, path) => ({ data: { signedUrl: `signed:${bucket}/${path}` }, error: null }));
  });
  it('issues short-lived links only for attached published media', async () => {
    expect(await publishedListingMedia(id, true)).toEqual({ image: `signed:property-photos/${photo}`, videoPlaybackUrl: `signed:property-videos/${video}` });
    expect(mocks.eq).toHaveBeenCalledWith('status', 'published');
    expect(mocks.sign).toHaveBeenCalledWith('property-photos', photo, 300);
    expect(mocks.sign).toHaveBeenCalledWith('property-videos', video, 300);
  });
  for (const status of ['draft', 'pending', 'rejected']) it(`never signs ${status} media`, async () => {
    mocks.read.mockResolvedValue({ data: { id, owner_id: owner, status, photo_paths: [photo], video_path: video }, error: null });
    expect(await publishedListingMedia(id, true)).toEqual({ image: '', videoPlaybackUrl: '' });
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it('never signs missing listings', async () => {
    mocks.read.mockResolvedValue({ data: null, error: null });
    await publishedListingMedia(id, true);
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it('rejects another owners folder and path traversal', async () => {
    mocks.read.mockResolvedValue({ data: { id, owner_id: owner, status: 'published', photo_paths: [`other/${id}/photo.jpg`], video_path: `${owner}/${id}/../video.mp4` }, error: null });
    expect(await publishedListingMedia(id, true)).toEqual({ image: '', videoPlaybackUrl: '' });
    expect(mocks.sign).not.toHaveBeenCalled();
  });
  it('does not issue video links for catalogue cards', async () => {
    expect((await publishedListingMedia(id, false)).videoPlaybackUrl).toBe('');
    expect(mocks.sign).toHaveBeenCalledTimes(1);
  });
  it('fails closed when the listing lookup fails', async () => {
    mocks.read.mockResolvedValue({ data: null, error: { message: 'private internals' } });
    await expect(publishedListingMedia(id, true)).rejects.toThrow('Property media could not load. Please try again.');
    expect(mocks.sign).not.toHaveBeenCalled();
  });
});