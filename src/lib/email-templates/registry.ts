import type { ComponentType } from 'react'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 */
import { template as newEnquiryTemplate } from './new-enquiry'
import { template as propertyAlertTemplate } from './property-alert'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'new-enquiry': newEnquiryTemplate,
  'property-alert': propertyAlertTemplate,
}
