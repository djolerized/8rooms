import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface NewMessageEmailProps {
  senderName: string
  listingTitle: string
  conversationUrl: string
}

export default function NewMessageEmail({
  senderName,
  listingTitle,
  conversationUrl,
}: NewMessageEmailProps) {
  return (
    <EmailLayout preview={`Nova poruka od ${senderName} — ${listingTitle}`}>
      <Heading style={heading}>Nova poruka</Heading>
      <Text style={text}>
        <strong>{senderName}</strong> vam je poslao/la poruku u vezi oglasa{' '}
        <strong>{listingTitle}</strong>.
      </Text>
      <Section style={buttonSection}>
        <Button style={button} href={conversationUrl}>
          Pogledaj poruku
        </Button>
      </Section>
      <Text style={textMuted}>
        Ovaj email je poslat jer imate nepročitanu poruku. Nećete dobiti
        novi email dok ne pročitate postojeće poruke.
      </Text>
    </EmailLayout>
  )
}

const heading = {
  color: '#1A1A1A',
  fontSize: '20px',
  fontWeight: 700 as const,
  textAlign: 'center' as const,
  margin: '24px 0 12px',
}

const text = {
  color: '#333333',
  fontSize: '14px',
  lineHeight: '24px',
  textAlign: 'center' as const,
}

const textMuted = {
  color: '#999999',
  fontSize: '12px',
  lineHeight: '20px',
  textAlign: 'center' as const,
}

const buttonSection = {
  textAlign: 'center' as const,
  margin: '24px 0',
}

const button = {
  backgroundColor: '#E86517',
  borderRadius: '8px',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 600 as const,
  textDecoration: 'none',
  textAlign: 'center' as const,
  padding: '12px 32px',
}
