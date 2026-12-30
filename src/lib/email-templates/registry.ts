import type { ComponentType } from 'react'
import { template as projectUpdateTemplate } from './project-update'
import { template as projectMessageTemplate } from './project-message'
import { template as newProjectTemplate } from './new-project'
import { template as paymentReceiptTemplate } from './payment-receipt'
import { template as projectInvoiceTemplate } from './project-invoice'
import { template as customOfferReceiptTemplate } from './custom-offer-receipt'
import { confirmationTemplate, adminTemplate, receiptTemplate, statusTemplate } from './print-order'
import { template as printDiscountVerificationTemplate } from './print-discount-verification'
import { template as privacyRequestTemplate } from './privacy-request'
import { template as projectMeetingConfirmedTemplate } from './project-meeting-confirmed'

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
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'project-update': projectUpdateTemplate,
  'project-message': projectMessageTemplate,
  'new-project': newProjectTemplate,
  'payment-receipt': paymentReceiptTemplate,
  'project-invoice': projectInvoiceTemplate,
  'print-order-confirmation': confirmationTemplate,
  'print-order-admin': adminTemplate,
  'print-order-receipt': receiptTemplate,
  'print-order-status': statusTemplate,
  'custom-offer-receipt': customOfferReceiptTemplate,
  'print-discount-verification': printDiscountVerificationTemplate,
  'privacy-request': privacyRequestTemplate,
  'project-meeting-confirmed': projectMeetingConfirmedTemplate,
}
