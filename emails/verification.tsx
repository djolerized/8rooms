import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface VerificationEmailProps {
  confirmUrl: string
}

export default function VerificationEmail({ confirmUrl }: VerificationEmailProps) {
  return (
    <EmailLayout preview="Potvrdite vašu email adresu na motooglasi.rs">
      <Heading style={heading}>Potvrdite vaš nalog</Heading>
      <Text style={text}>
        Hvala vam što ste se registrovali na motooglasi.rs! Kliknite na dugme
        ispod da potvrdite svoju email adresu i aktivirate nalog.
      </Text>
      <Section style={buttonSection}>
        <Button style={button} href={confirmUrl}>
          Potvrdi nalog
        </Button>
      </Section>
      <Text style={textMuted}>
        Ako niste kreirali nalog na motooglasi.rs, slobodno ignorišite ovaj
        email.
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
