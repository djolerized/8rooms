import {
  Body,
  Container,
  Head,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import { ReactNode } from 'react'

interface EmailLayoutProps {
  preview: string
  children: ReactNode
  email?: string
}

const baseUrl = 'https://motooglasi.rs'

export default function EmailLayout({ preview, children, email }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        {/* Header */}
        <Section style={header}>
          <Text style={logoText}>motooglasi.rs</Text>
        </Section>

        {/* Body */}
        <Container style={container}>
          {children}
        </Container>

        {/* Footer */}
        <Section style={footer}>
          <Text style={footerCopy}>
            &copy; 2026 motooglasi.rs &mdash; Sva prava zadržana
          </Text>
          <Text style={footerLinks}>
            <Link href={`${baseUrl}/uslovi-koriscenja`} style={footerLink}>
              Uslovi korišćenja
            </Link>
            {' | '}
            <Link href={`${baseUrl}/politika-privatnosti`} style={footerLink}>
              Politika privatnosti
            </Link>
          </Text>
          {email && (
            <>
              <Text style={footerMuted}>
                Ovaj email je poslat na {email} jer imate nalog na motooglasi.rs
              </Text>
              <Text style={footerMuted}>
                <Link href={`${baseUrl}/moj-nalog/podesavanja`} style={footerLink}>
                  Upravljaj notifikacijama
                </Link>
              </Text>
            </>
          )}
        </Section>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: '#f6f6f6',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
}

const header = {
  backgroundColor: '#E86517',
  padding: '24px',
  textAlign: 'center' as const,
}

const logoText = {
  color: '#ffffff',
  fontSize: '22px',
  fontWeight: 700 as const,
  margin: '0',
  textAlign: 'center' as const,
}

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '32px',
  maxWidth: '600px',
}

const footer = {
  backgroundColor: '#F5F5F5',
  padding: '24px',
  maxWidth: '600px',
  margin: '0 auto',
}

const footerCopy = {
  color: '#666666',
  fontSize: '12px',
  textAlign: 'center' as const,
  margin: '0 0 8px',
}

const footerLinks = {
  color: '#666666',
  fontSize: '12px',
  textAlign: 'center' as const,
  margin: '0 0 12px',
}

const footerLink = {
  color: '#E86517',
  textDecoration: 'underline',
}

const footerMuted = {
  color: '#999999',
  fontSize: '11px',
  textAlign: 'center' as const,
  margin: '0 0 4px',
}
