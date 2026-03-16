import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface ClaimApprovedEmailProps {
  listingName: string
}

export default function ClaimApprovedEmail({ listingName }: ClaimApprovedEmailProps) {
  const baseUrl = 'https://motooglasi.rs'

  return (
    <EmailLayout preview={`Vaš zahtev za preuzimanje profila ${listingName} je odobren`}>
      <Heading style={heading}>Zahtev odobren</Heading>
      <Text style={text}>
        Vaš zahtev za preuzimanje profila <strong>{listingName}</strong> je odobren.
        Možete upravljati profilom na stranici Moj profil.
      </Text>
      <Section style={buttonRow}>
        <Button style={button} href={`${baseUrl}/adresar/moj-profil`}>
          Upravljaj profilom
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
