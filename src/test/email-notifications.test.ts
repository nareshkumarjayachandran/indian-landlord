import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '@/lib/email-templates/registry'
import { enquiryNoticeKey, propertyAlertKey } from '@/lib/email-notifications'

const LISTING = '7c1f6a2e-9b4d-4f0a-8e31-2d5c7a90b112'
const OTHER_LISTING = 'b2d4e6f8-1a3c-5e7g-9i0k-2l4m6n8o0p1q'
const SEEKER = '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d'
const OTHER_SEEKER = '9z8y7x6w-5v4u-3t2s-1r0q-ponmlkjiyhgf'

describe('automatic app emails', () => {
  it('registers both notice templates so a send never fails on a missing template', () => {
    expect(Object.keys(TEMPLATES)).toEqual(
      expect.arrayContaining(['property-alert', 'new-enquiry']),
    )
  })

  it('keys a property alert by listing and seeker together', () => {
    expect(propertyAlertKey(LISTING, SEEKER)).toBe(propertyAlertKey(LISTING, SEEKER))
    expect(propertyAlertKey(LISTING, SEEKER)).not.toBe(propertyAlertKey(LISTING, OTHER_SEEKER))
    expect(propertyAlertKey(LISTING, SEEKER)).not.toBe(propertyAlertKey(OTHER_LISTING, SEEKER))
  })

  it('keys an enquiry notice by the enquiry itself so a retry cannot mail twice', () => {
    expect(enquiryNoticeKey(LISTING)).toBe(enquiryNoticeKey(LISTING))
    expect(enquiryNoticeKey(LISTING)).not.toBe(enquiryNoticeKey(OTHER_LISTING))
  })

  it('never builds a key from an address or a name', () => {
    const key = propertyAlertKey(LISTING, SEEKER)
    expect(key).not.toContain('@')
    expect(key.startsWith('property-alert-')).toBe(true)
  })
})
