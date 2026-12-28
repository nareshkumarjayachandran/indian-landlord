import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

const enquiryInput = z.object({
  listingId: z.string().uuid(),
  message: z.string().trim().max(2000),
  buyerPhone: z.string().trim().max(30),
  reveal: z.boolean(),
})

/**
 * Records an enquiry through the marketplace function, then notifies the advertiser by email.
 * The enquiry itself stays the authority: the email is a follow-up that must never block it.
 */
export const submitEnquiry = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(enquiryInput)
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.rpc('contact_advertiser', {
      listing_id: data.listingId,
      message: data.message,
      buyer_phone: data.buyerPhone,
      reveal: data.reveal,
    })
    if (error) throw new Error(error.message)

    const row = rows?.[0]
    if (!row) throw new Error('Your enquiry could not be recorded. Please try again.')

    const enquiryId = String(row.enquiry_id)
    const { sendEnquiryNotice } = await import('./email-notifications.server')
    await sendEnquiryNotice(enquiryId).catch((error) => {
      console.error('[email] enquiry notice could not be sent', error)
    })

    return { enquiryId, phone: String(row.phone ?? '') }
  })
