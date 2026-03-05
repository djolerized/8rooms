import { resend, EMAIL_FROM } from './resend'
import VerificationEmail from '@/emails/verification'
import WelcomeEmail from '@/emails/welcome'
import NewMessageEmail from '@/emails/new-message'

export async function sendVerificationEmail(to: string, confirmUrl: string) {
  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: 'Potvrdite vaš nalog — motooglasi.rs',
    react: VerificationEmail({ confirmUrl }),
  })
}

export async function sendWelcomeEmail(to: string, displayName: string) {
  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: 'Dobrodošli na motooglasi.rs!',
    react: WelcomeEmail({ displayName }),
  })
}

export async function sendNewMessageEmail(
  to: string,
  senderName: string,
  listingTitle: string,
  conversationId: number
) {
  const conversationUrl = `https://motooglasi.rs/poruke?conv=${conversationId}`

  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Nova poruka od ${senderName} — motooglasi.rs`,
    react: NewMessageEmail({ senderName, listingTitle, conversationUrl }),
  })
}
