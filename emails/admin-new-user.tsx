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

interface AdminNewUserEmailProps {
  displayName: string
  email: string
  accountType: 'individual' | 'company'
  city: string
  date: string
}

export default function AdminNewUserEmail({
  displayName,
  email,
  accountType,
  city,
  date,
}: AdminNewUserEmailProps) {
  const baseUrl = 'https://motooglasi.rs'

  return (
    <Html>
      <Head />
      <Preview>Novi korisnik: {displayName} ({email})</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={logo}>motooglasi.rs</Heading>
          <Hr style={hr} />
          <Heading style={heading}>Novi korisnik</Heading>

          <Section style={infoBox}>
            <Text style={infoRow}>
              <strong>Ime:</strong> {displayName}
            </Text>
            <Text style={infoRow}>
              <strong>Email:</strong> {email}
            </Text>
            <Text style={infoRow}>
              <strong>Tip naloga:</strong>{' '}
              {accountType === 'company' ? 'Firma' : 'Fizičko lice'}
            </Text>
            <Text style={infoRow}>
              <strong>Grad:</strong> {city}
            </Text>
            <Text style={infoRow}>
              <strong>Datum:</strong> {date}
            </Text>
          </Section>

          <Section style={buttonRow}>
            <Button style={button} href={`${baseUrl}/admin/korisnici`}>
              Pogledaj korisnika
            </Button>
          </Section>

          <Hr style={hr} />
          <Text style={footer}>motooglasi.rs — Admin notifikacija</Text>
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

const infoBox = {
  backgroundColor: '#f9f9f9',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '16px 0',
}

const infoRow = {
  color: '#333333',
  fontSize: '14px',
  lineHeight: '12px',
  margin: '0 0 8px',
}

const buttonRow = {
  textAlign: 'center' as const,
  margin: '12px 0',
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

const footer = {
  color: '#999999',
  fontSize: '11px',
  textAlign: 'center' as const,
}
