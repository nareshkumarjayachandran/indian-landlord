import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const getPublishedListingMedia = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ listingId: z.string().uuid(), includeVideo: z.boolean().default(false) }))
  .handler(async ({ data }) => {
    const { publishedListingMedia } = await import('./listing-media.server');
    return publishedListingMedia(data.listingId, data.includeVideo);
  });