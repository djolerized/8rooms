import {
  Heading,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface ClaimRejectedEmailProps {
  listingName: string
  adminNote: string
}

export default function ClaimRejectedEmail({ listingName, adminNote }: ClaimRejectedEmailProps) {
  return (
    <EmailLayout preview={`Vaš zahtev za preuzimanje profila ${listingName} nije odobren`}>
      <Heading style={heading}>Zahtev nije odobren</Heading>
      <Text style={text}>
        Vaš zahtev za preuzimanje profila <strong>{listingName}</strong> nije odobren.
      </Text>
      <Text style={text}>
        <strong>Razlog:</strong> {adminNote}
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
