import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

const publishInput = z.object({
  listingId: z.string().uuid(),
  status: z.enum(['draft', 'published']),
})

/**
 * Moves the caller's own listing to a draft or to the marketplace.
 * When the listing really reaches 'published', matched seekers are emailed.
 */
export const publishListing = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(publishInput)
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from('property_listings')
      .update({ status: data.status })
      .eq('id', data.listingId)
      .eq('owner_id', context.userId)
      .select('status')
      .single()
    if (error) throw new Error('Your listing could not be updated. Please try again.')

    if (row.status === 'published') {
      const { sendPropertyAlertsForListing } = await import('./email-notifications.server')
      await sendPropertyAlertsForListing(data.listingId).catch((error) => {
        console.error('[email] property alerts could not be sent', error)
      })
    }

    return { status: row.status }
  })

const reviewInput = z.object({
  listingId: z.string().uuid(),
  approve: z.boolean(),
  note: z.string().trim().max(1000),
})

/**
 * Reviewer decision on a pending listing. The marketplace function still decides
 * who may approve; this only adds the seeker notifications afterwards.
 */
export const reviewListingDecision = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(reviewInput)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('review_listing', {
      listing_id: data.listingId,
      approve: data.approve,
      note: data.note,
    })
    if (error) throw new Error(error.message)

    if (data.approve) {
      const { sendPropertyAlertsForListing } = await import('./email-notifications.server')
      await sendPropertyAlertsForListing(data.listingId).catch((error) => {
        console.error('[email] property alerts could not be sent', error)
      })
    }

    return { saved: true }
  })
