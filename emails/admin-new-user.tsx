import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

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
    <EmailLayout preview={`Novi korisnik: ${displayName} (${email})`}>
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
