import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface WelcomeEmailProps {
  displayName: string
}

export default function WelcomeEmail({ displayName }: WelcomeEmailProps) {
  const baseUrl = 'https://motooglasi.rs'

  return (
    <EmailLayout preview={`Dobrodošli na motooglasi.rs, ${displayName}!`}>
      <Heading style={heading}>Dobrodošli, {displayName}!</Heading>
      <Text style={text}>
        Vaš nalog je uspešno kreiran. Sada možete postavljati oglase i
        pretraživati najnovije ponude motocikala, opreme i delova.
      </Text>
      <Section style={buttonRow}>
        <Button style={button} href={`${baseUrl}/postavi-oglas`}>
          Postavi prvi oglas
        </Button>
      </Section>
      <Section style={buttonRow}>
        <Button style={buttonOutline} href={`${baseUrl}/motocikli`}>
          Istraži oglase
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

const text = {
  color: '#333333',
  fontSize: '14px',
  lineHeight: '24px',
  textAlign: 'center' as const,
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

const buttonOutline = {
  backgroundColor: '#ffffff',
  borderRadius: '8px',
  border: '2px solid #E86517',
  color: '#E86517',
  fontSize: '14px',
  fontWeight: 600 as const,
  textDecoration: 'none',
  textAlign: 'center' as const,
  padding: '10px 32px',
}
