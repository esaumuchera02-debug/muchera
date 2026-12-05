import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { title?: string; reference?: string; name?: string; contactEmail?: string; serviceName?: string; projectUrl?: string }
const colors = { paper: '#ffffff', ink: '#050505', muted: '#737373' }

function NewProjectEmail({ title, reference, name, contactEmail, serviceName, projectUrl }: Props) {
  return <Html lang="en" dir="ltr"><Head /><Preview>A new client project is ready for studio review.</Preview>
    <Body style={{ backgroundColor: colors.paper, color: colors.ink, fontFamily: 'Arial, sans-serif' }}>
      <Container style={{ maxWidth: '560px', padding: '32px 24px' }}>
        <Text style={{ fontSize: '13px', fontWeight: 700 }}>MUCHERA ORIGIN</Text>
        <Heading style={{ fontSize: '28px', lineHeight: '36px' }}>New project submitted</Heading>
        <Text><strong>{name || 'A client'}</strong> has submitted <strong>{title || 'a new project'}</strong>.</Text>
        <Text>Service: <strong>{serviceName || 'Not specified'}</strong></Text>
        <Text>Client email: <strong>{contactEmail || 'Not provided'}</strong></Text>
        <Text style={{ color: colors.muted, fontSize: '13px' }}>Reference: {reference || 'See studio workspace'}</Text>
        <Button href={projectUrl || 'https://muchera.co.ke/admin'} style={{ backgroundColor: colors.ink, color: colors.paper, borderRadius: '6px', padding: '14px 22px', fontSize: '14px', fontWeight: 700 }}>Review project</Button>
        <Text style={{ color: colors.muted, fontSize: '13px', marginTop: '24px' }}>Sign in with your studio admin account to read the private brief and reply to the client.</Text>
      </Container>
    </Body>
  </Html>
}

export const template = {
  component: NewProjectEmail,
  to: 'mucheramodani@outlook.com',
  subject: 'New project submitted | MUCHERA ORIGIN',
  displayName: 'New client project',
  previewData: { title: 'Brand identity', reference: '141d14ee', name: 'Alex', contactEmail: 'alex@example.com', serviceName: 'Logo design', projectUrl: 'https://muchera.co.ke/admin' },
} satisfies TemplateEntry