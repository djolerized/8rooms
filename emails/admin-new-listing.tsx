import {
  Button,
  Heading,
  Section,
  Text,
} from '@react-email/components'
import EmailLayout from './components/EmailLayout'

interface AdminNewListingEmailProps {
  listingTitle: string
  category: string
  price: string
  sellerName: string
  slug: string
}

export default function AdminNewListingEmail({
  listingTitle,
  category,
  price,
  sellerName,
  slug,
}: AdminNewListingEmailProps) {
  const baseUrl = 'https://motooglasi.rs'

  return (
    <EmailLayout preview={`Novi oglas: ${listingTitle}`}>
      <Heading style={heading}>Novi oglas</Heading>

      <Section style={infoBox}>
        <Text style={infoRow}>
          <strong>Naziv:</strong> {listingTitle}
        </Text>
        <Text style={infoRow}>
          <strong>Kategorija:</strong> {category}
        </Text>
        <Text style={infoRow}>
          <strong>Cena:</strong> {price}
        </Text>
        <Text style={infoRow}>
          <strong>Prodavac:</strong> {sellerName}
        </Text>
      </Section>

      <Section style={buttonRow}>
        <Button style={button} href={`${baseUrl}/oglas/${slug}`}>
          Pogledaj oglas
        </Button>
      </Section>
      <Section style={buttonRow}>
        <Button style={buttonOutline} href={`${baseUrl}/admin/oglasi`}>
          Admin pregled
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
