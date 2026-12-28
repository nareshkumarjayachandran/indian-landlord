/**
 * Idempotency keys for the app's automatic notices.
 *
 * A key is derived from the triggering event, never from an address or a name,
 * so retrying the same send cannot mail the recipient twice.
 */

export function propertyAlertKey(listingId: string, userId: string): string {
  return `property-alert-${listingId}-${userId}`
}

export function enquiryNoticeKey(enquiryId: string): string {
  return `new-enquiry-${enquiryId}`
}
