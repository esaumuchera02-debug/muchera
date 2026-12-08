import { Body, Container, Head, Heading, Hr, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  projectTitle?: string
  reference?: string
  paymentType?: string
  amount?: string
  receipt?: string
  paymentDate?: string
  quoteTotal?: string
  remainingBalance?: string
}

const colors = { paper: '#ffffff', ink: '#172033', muted: '#667085', line: '#e6e8ec', accent: '#d65b4a' }

function PaymentReceiptEmail({ name, projectTitle, reference, paymentType, amount, receipt, paymentDate, quoteTotal, remainingBalance }: Props) {
  return <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your Muchera payment receipt · {receipt || reference || 'Payment confirmed'}</Preview>
    <Body style={{ backgroundColor: '#f5f6f8', color: colors.ink, fontFamily: 'Arial, sans-serif', padding: '24px 0' }}>
      <Container style={{ maxWidth: '560px', margin: '0 auto', padding: '32px 24px', backgroundColor: colors.paper }}>
        <Text style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '2px' }}>MUCHERA</Text>
        <Heading style={{ fontSize: '28px', lineHeight: '36px', marginBottom: '8px' }}>Payment received</Heading>
        <Text style={{ color: colors.muted, lineHeight: '24px' }}>Hi {name || 'there'}, we have received and verified your M-PESA payment. Please keep this email for your records.</Text>
        <Section style={{ backgroundColor: '#f8f8f8', borderRadius: '10px', padding: '20px', margin: '24px 0' }}>
          <Text style={{ color: colors.muted, fontSize: '12px', margin: '0 0 6px' }}>AMOUNT RECEIVED</Text>
          <Heading style={{ fontSize: '30px', margin: '0 0 18px', color: colors.accent }}>{amount || 'KES 0'}</Heading>
          <Text style={{ margin: '8px 0' }}>Project: <strong>{projectTitle || 'Studio project'}</strong></Text>
          <Text style={{ margin: '8px 0' }}>Project reference: <strong>{reference || '—'}</strong></Text>
          <Text style={{ margin: '8px 0' }}>Payment stage: <strong>{paymentType || 'Payment'}</strong></Text>
          <Text style={{ margin: '8px 0' }}>M-PESA receipt: <strong>{receipt || '—'}</strong></Text>
          <Text style={{ margin: '8px 0' }}>Payment date: <strong>{paymentDate || '—'}</strong></Text>
          {quoteTotal && <Text style={{ margin: '8px 0' }}>Accepted quote total: <strong>{quoteTotal}</strong></Text>}
          {remainingBalance && <Text style={{ margin: '8px 0' }}>Remaining balance: <strong>{remainingBalance}</strong></Text>}
        </Section>
        <Text style={{ color: colors.muted, fontSize: '13px', lineHeight: '22px' }}>This receipt confirms the payment shown above only. Your project updates and agreed milestones remain available in your Muchera client portal.</Text>
        <Hr style={{ borderColor: colors.line, margin: '24px 0' }} />
        <Text style={{ color: colors.muted, fontSize: '12px' }}>Muchera · Parklands, Nairobi · Kenya</Text>
        <Text style={{ color: colors.muted, fontSize: '12px' }}>Questions? Reply to this email or contact the studio.</Text>
      </Container>
    </Body>
  </Html>
}

export const template = {
  component: PaymentReceiptEmail,
  subject: (data: Record<string, any>) => 'M-PESA payment receipt ' + (data['receipt'] ? '· ' + data['receipt'] : '') + ' | MUCHERA',
  displayName: 'M-PESA payment receipt',
  previewData: {
    name: 'Alex', projectTitle: 'Brand identity', reference: 'MUCH-141D14EE',
    paymentType: '50% commencement deposit', amount: 'KES 15,000',
    receipt: 'QAB12CDEF3', paymentDate: '7 Dec 2026, 10:30 EAT',
    quoteTotal: 'KES 30,000', remainingBalance: 'KES 15,000',
  },
} satisfies TemplateEntry
