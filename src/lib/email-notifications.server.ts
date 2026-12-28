import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { sendTemplateEmail } from '@/lib/email-templates/send-email'
import { enquiryNoticeKey, propertyAlertKey } from '@/lib/email-notifications'

const SITE_URL = 'https://www.indianlandlord.com'

/** Account addresses are read server-side only; the browser never supplies a recipient. */
async function emailFor(userId: string): Promise<string | undefined> {
  try {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId)
    if (error) return undefined
    return data.user?.email ?? undefined
  } catch {
    return undefined
  }
}

function rupees(value: number | string): string {
  const amount = Number(value)
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN')}` : ''
}

/**
 * Emails every seeker whose saved search matched this listing.
 * One send per recipient, keyed by listing + seeker so a re-publish does not re-mail.
 */
export async function sendPropertyAlertsForListing(listingId: string): Promise<number> {
  const { data: listing } = await supabaseAdmin
    .from('property_listings')
    .select('id,name,city,locality,property_type,purpose,price,beds,area,status')
    .eq('id', listingId)
    .maybeSingle()
  if (!listing || listing.status !== 'published') return 0

  const { data: matches } = await supabaseAdmin
    .from('property_notifications')
    .select('user_id')
    .eq('listing_id', listingId)
  if (!matches?.length) return 0

  const ids = matches.map((match) => match.user_id)
  const { data: people } = await supabaseAdmin
    .from('profiles')
    .select('id,display_name')
    .in('id', ids)
  const nameById = new Map((people ?? []).map((person) => [person.id, person.display_name]))

  let sent = 0
  for (const match of matches) {
    const email = await emailFor(match.user_id)
    if (!email) continue
    try {
      const result = await sendTemplateEmail('property-alert', email, {
        templateData: {
          name: nameById.get(match.user_id) || undefined,
          listingName: listing.name,
          locality: listing.locality,
          city: listing.city,
          price: rupees(listing.price),
          purpose: listing.purpose,
          type: listing.property_type,
          beds: listing.beds == null ? undefined : String(listing.beds),
          area: listing.area == null ? undefined : Number(listing.area).toLocaleString('en-IN'),
          url: `${SITE_URL}/property/${listing.id}`,
        },
        idempotencyKey: propertyAlertKey(listingId, match.user_id),
      })
      if (result.sent) sent += 1
    } catch (error) {
      // A failed alert must never undo the listing that triggered it.
      console.error('[email] property alert could not be sent', error)
    }
  }
  return sent
}

/**
 * Emails the advertiser about one enquiry they just received.
 * The recipient is the listing's owner as stored by the server-side enquiry,
 * never an address supplied by the browser.
 */
export async function sendEnquiryNotice(enquiryId: string): Promise<boolean> {
  const { data: enquiry } = await supabaseAdmin
    .from('enquiries')
    .select('id,owner_id,buyer_name,buyer_email,buyer_phone,message,kind,listing_id')
    .eq('id', enquiryId)
    .maybeSingle()
  if (!enquiry) return false

  const { data: listing } = await supabaseAdmin
    .from('property_listings')
    .select('id,name,city,locality')
    .eq('id', enquiry.listing_id)
    .maybeSingle()

  const email = await emailFor(enquiry.owner_id)
  if (!email) return false

  const { data: advertiser } = await supabaseAdmin
    .from('profiles')
    .select('display_name')
    .eq('id', enquiry.owner_id)
    .maybeSingle()

  const result = await sendTemplateEmail('new-enquiry', email, {
    templateData: {
      name: advertiser?.display_name || undefined,
      buyerName: enquiry.buyer_name,
      listingName: listing?.name,
      locality: listing?.locality,
      city: listing?.city,
      message: enquiry.message,
      buyerPhone: enquiry.buyer_phone || undefined,
      buyerEmail: enquiry.buyer_email || undefined,
      phoneReveal: enquiry.kind === 'phone_reveal',
      url: `${SITE_URL}/inbox`,
    },
    idempotencyKey: enquiryNoticeKey(enquiryId),
    ...(enquiry.buyer_email ? { replyTo: enquiry.buyer_email } : {}),
  })
  return result.sent
}
