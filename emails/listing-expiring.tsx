import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface ListingExpiringEmailProps {
  listingTitle: string
  daysLeft: number
  renewUrl: string
  listingUrl: string
}

export default function ListingExpiringEmail({
  listingTitle,
  daysLeft,
  renewUrl,
  listingUrl,
}: ListingExpiringEmailProps) {
  const daysText =
    daysLeft === 1 ? '1 dan' : daysLeft < 5 ? `${daysLeft} dana` : `${daysLeft} dana`

  return (
    <EmailLayout
      preview={`Vaš oglas "${listingTitle}" ističe za ${daysText}`}
    >
      <Heading style={heading}>Oglas uskoro ističe</Heading>
      <Text style={text}>
        Vaš oglas <strong>{listingTitle}</strong> ističe za{' '}
        <strong>{daysText}</strong>. Obnovite ga kako bi ostao vidljiv.
      </Text>
      <Section style={buttonSection}>
        <Button style={button} href={renewUrl}>
          Obnovi oglas
        </Button>
      </Section>
      <Section style={buttonSection}>
        <Button style={buttonSecondary} href={listingUrl}>
          Pogledaj oglas
        </Button>
      </Section>
      <Text style={textMuted}>
        Ako ne obnovite oglas, on će biti automatski deaktiviran nakon isteka.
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
  margin: '16px 0',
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

const buttonSecondary = {
  backgroundColor: '#ffffff',
  borderRadius: '8px',
  border: '1px solid #E86517',
  color: '#E86517',
  fontSize: '14px',
  fontWeight: 600 as const,
  textDecoration: 'none',
  textAlign: 'center' as const,
  padding: '12px 32px',
}
