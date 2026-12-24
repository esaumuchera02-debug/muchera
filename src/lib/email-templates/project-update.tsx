import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  title?: string
  reference?: string
  status?: string
  note?: string
  updatedAt?: string
  projectUrl?: string
  senderName?: string
  isMessageNotification?: boolean
}

const colors = { paper: '#ffffff', ink: '#050505', muted: '#737373', line: '#E5E5E5' }

function ProjectUpdateEmail({ name, title, reference, status, note, updatedAt, projectUrl, senderName, isMessageNotification }: Props) {
  return <Html lang="en" dir="ltr">
    <Head />
    <Preview>{isMessageNotification ? `New message about ${title || 'your project'}.` : title ? `${title} has an update from the studio.` : 'Your project has an update from MUCHERA ORIGIN.'}</Preview>
    <Body style={{ backgroundColor: colors.paper, color: colors.ink, fontFamily: 'Arial, sans-serif' }}>
      <Container style={{ maxWidth: '560px', padding: '32px 24px' }}>
        <Text style={{ fontSize: '13px', fontWeight: 700 }}>MUCHERA ORIGIN</Text>
        <Heading style={{ fontSize: '28px', lineHeight: '36px' }}>{isMessageNotification ? 'You have a new project message' : 'Your project has an update'}</Heading>
        <Text>Hi {name || 'there'},</Text>
        <Text>{isMessageNotification ? <><strong>{senderName || 'A project participant'}</strong> sent a new message about <strong>{title || 'your project'}</strong>.</> : <>The studio has posted an update for <strong>{title || 'your project'}</strong>.</>}</Text>
        <Text style={{ color: colors.muted, fontSize: '13px' }}>Reference: {reference || 'See your project'}{status ? ` · ${status}` : ''}</Text>
        {updatedAt && <Text style={{ color: colors.muted, fontSize: '13px' }}>{updatedAt}</Text>}
        {note && <Section style={{ borderLeft: `3px solid ${colors.line}`, paddingLeft: '18px', margin: '24px 0' }}><Text style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: '26px' }}>{note}</Text></Section>}
        <Button href={projectUrl || 'https://muchera.co.ke/projects'} style={{ backgroundColor: colors.ink, color: colors.paper, borderRadius: '6px', padding: '14px 22px', fontSize: '14px', fontWeight: 700 }}>View your project</Button>
        <Text style={{ color: colors.muted, fontSize: '13px', marginTop: '24px' }}>Sign in with your client account to see the timeline and any files shared by the studio.</Text>
      </Container>
    </Body>
  </Html>
}

export const template = {
  component: ProjectUpdateEmail,
  subject: (data: Record<string, any>) => data['isMessageNotification'] ? 'New project message: ' + (data['title'] || 'Muchera Connect') + ' | MUCHERA ORIGIN' : 'Your project has an update | MUCHERA ORIGIN',
  displayName: 'Project update',
  previewData: {
    name: 'Alex', title: 'Brand identity', reference: '141d14ee', status: 'Client review',
    note: 'Your first design draft is ready for review. Please share your feedback in our project chat.',
    updatedAt: '5 Dec 2026, 11:55 EAT', projectUrl: 'https://muchera.co.ke/projects',
  },
} satisfies TemplateEntry