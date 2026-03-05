import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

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
    <Html>
      <Head />
      <Preview>
        Vaš oglas &quot;{listingTitle}&quot; ističe za {daysText}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>motooglasi.rs</Heading>
          <Hr style={hr} />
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
          <Hr style={hr} />
          <Text style={footer}>motooglasi.rs — Oglasi za motocikle u Srbiji</Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: '#f6f6f6',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
}

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '40px 24px',
  maxWidth: '480px',
  borderRadius: '8px',
}

const logo = {
  color: '#E86517',
  fontSize: '22px',
  fontWeight: 700 as const,
  textAlign: 'center' as const,
  margin: '0 0 16px',
}

const hr = {
  borderColor: '#ebebeb',
  margin: '20px 0',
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

const footer = {
  color: '#999999',
  fontSize: '11px',
  textAlign: 'center' as const,
}
