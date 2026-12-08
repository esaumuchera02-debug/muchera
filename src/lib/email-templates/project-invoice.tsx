import { Body, Container, Head, Heading, Hr, Html, Img, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
interface Props { name?: string; invoiceNumber?: string; issueDate?: string; projectTitle?: string; projectReference?: string; scope?: string; deliveryDate?: string; total?: string; deposit?: string; balance?: string; paymentTerms?: string }
const colors = { ink: '#172033', muted: '#667085', line: '#e6e8ec', accent: '#d65b4a' }
function ProjectInvoiceEmail({ name, invoiceNumber, issueDate, projectTitle, projectReference, scope, deliveryDate, total, deposit, balance, paymentTerms }: Props) {
  return <Html lang="en" dir="ltr"><Head /><Preview>Invoice {invoiceNumber || ''} from Muchera · {total || ''}</Preview>
    <Body style={{ backgroundColor: '#f5f6f8', color: colors.ink, fontFamily: 'Arial, sans-serif', padding: '24px 0' }}>
      <Container style={{ maxWidth: '600px', margin: '0 auto', padding: '32px 24px', backgroundColor: '#ffffff' }}>
        <Img src="https://muchera.co.ke/__l5e/assets-v1/aa5696c6-b9a4-4294-8c3b-a75d83064973/muchera-logo.png" alt="Muchera Origin" width="190" style={{ display: "block", width: "190px", height: "auto", maxHeight: "82px", objectFit: "contain", objectPosition: "left center" }} />
        <Heading style={{ fontSize: '30px', lineHeight: '36px', marginBottom: '6px' }}>INVOICE</Heading>
        <Text style={{ color: colors.muted, fontSize: '13px' }}>Invoice no. <strong>{invoiceNumber || '—'}</strong> · Issued {issueDate || '—'}</Text>
        <Hr style={{ borderColor: colors.line, margin: '22px 0' }} />
        <Text>Bill to: <strong>{name || 'Client'}</strong></Text><Text>Project: <strong>{projectTitle || 'Studio project'}</strong></Text><Text>Project reference: <strong>{projectReference || '—'}</strong></Text>
        <Section style={{ backgroundColor: '#f8f8f8', borderRadius: '10px', padding: '20px', margin: '24px 0' }}>
          <Text style={{ color: colors.muted, fontSize: '12px', fontWeight: 700 }}>DESCRIPTION OF WORK</Text>
          <Text style={{ whiteSpace: 'pre-wrap', lineHeight: '24px' }}>{scope || 'As agreed with the studio.'}</Text>
          {deliveryDate && <Text style={{ color: colors.muted, fontSize: '13px' }}>Target delivery: {deliveryDate}</Text>}
        </Section>
        <Section style={{ border: '1px solid ' + colors.line, borderRadius: '10px', padding: '20px' }}>
          <Text style={{ color: colors.muted, fontSize: '12px', margin: '0 0 5px' }}>TOTAL INVOICE AMOUNT</Text>
          <Heading style={{ fontSize: '30px', color: colors.accent, margin: '0 0 18px' }}>{total || 'KES 0'}</Heading>
          <Text style={{ margin: '8px 0' }}>Deposit due to commence: <strong>{deposit || '—'}</strong></Text><Text style={{ margin: '8px 0' }}>Remaining balance: <strong>{balance || '—'}</strong></Text>
        </Section>
        <Heading as="h2" style={{ fontSize: '17px', marginTop: '24px' }}>Payment terms</Heading>
        <Text style={{ lineHeight: '24px' }}>{paymentTerms || 'Please follow the agreed payment plan shown above.'}</Text>
        <Text style={{ color: colors.muted, fontSize: '13px', lineHeight: '22px' }}>This invoice records the agreed project charges and payment terms. It is not a payment receipt. A separate receipt will be emailed after each successful M-PESA payment has been verified.</Text>
        <Hr style={{ borderColor: colors.line, margin: '24px 0' }} />
        <Text style={{ color: colors.muted, fontSize: '12px' }}>Muchera · Parklands, Nairobi · Kenya</Text><Text style={{ color: colors.muted, fontSize: '12px' }}>Thank you for choosing Muchera.</Text>
      </Container>
    </Body>
  </Html>
}
export const template = {
  component: ProjectInvoiceEmail,
  subject: (data: Record<string, any>) => 'Invoice ' + (data['invoiceNumber'] || '') + ' | MUCHERA',
  displayName: 'Project invoice',
  previewData: { name: 'Alex', invoiceNumber: 'MUCH-INV-141D14EE', issueDate: '7 Dec 2026', projectTitle: 'Brand identity', projectReference: 'MUCH-141D14EE', scope: 'Brand identity design and final logo files.', deliveryDate: '21 Dec 2026', total: 'KES 30,000', deposit: 'KES 15,000', balance: 'KES 15,000', paymentTerms: '50% deposit is due upon acceptance. The remaining 50% is due before final delivery.' },
} satisfies TemplateEntry
