import { resend, EMAIL_FROM } from './resend'
import VerificationEmail from '@/emails/verification'
import WelcomeEmail from '@/emails/welcome'
import NewMessageEmail from '@/emails/new-message'
import ListingExpiringEmail from '@/emails/listing-expiring'
import AdminNewUserEmail from '@/emails/admin-new-user'
import AdminNewListingEmail from '@/emails/admin-new-listing'
import AdminNewReportEmail from '@/emails/admin-new-report'
import ClaimApprovedEmail from '@/emails/claim-approved'
import ClaimRejectedEmail from '@/emails/claim-rejected'
import ClaimLinkedEmail from '@/emails/claim-linked'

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

export async function sendListingExpiringEmail(
  to: string,
  listingTitle: string,
  daysLeft: number,
  listingSlug: string
) {
  const listingUrl = `https://motooglasi.rs/oglas/${listingSlug}`
  const renewUrl = `https://motooglasi.rs/moj-nalog/oglasi/${listingSlug}/obnovi`

  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Vaš oglas "${listingTitle}" ističe za ${daysLeft === 1 ? '1 dan' : `${daysLeft} dana`} — motooglasi.rs`,
    react: ListingExpiringEmail({ listingTitle, daysLeft, renewUrl, listingUrl }),
  })
}

export async function sendAdminNewUserEmail(data: {
  displayName: string
  email: string
  accountType: 'individual' | 'company'
  city: string
  date: string
}) {
  const adminEmail = process.env.ADMIN_EMAIL
  if (!adminEmail) return

  return resend.emails.send({
    from: EMAIL_FROM,
    to: adminEmail,
    subject: `Novi korisnik: ${data.displayName} — motooglasi.rs`,
    react: AdminNewUserEmail(data),
  })
}

export async function sendAdminNewListingEmail(data: {
  listingTitle: string
  category: string
  price: string
  sellerName: string
  slug: string
}) {
  const adminEmail = process.env.ADMIN_EMAIL
  if (!adminEmail) return

  return resend.emails.send({
    from: EMAIL_FROM,
    to: adminEmail,
    subject: `Novi oglas: ${data.listingTitle} — motooglasi.rs`,
    react: AdminNewListingEmail(data),
  })
}

export async function sendAdminNewReportEmail(data: {
  listingTitle: string
  reason: string
  reporterEmail: string
  message: string
  listingSlug: string
}) {
  const adminEmail = process.env.ADMIN_EMAIL
  if (!adminEmail) return

  return resend.emails.send({
    from: EMAIL_FROM,
    to: adminEmail,
    subject: `Prijava oglasa: ${data.listingTitle} — motooglasi.rs`,
    react: AdminNewReportEmail(data),
  })
}

export async function sendClaimApprovedEmail(to: string, listingName: string) {
  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Zahtev odobren: ${listingName} — motooglasi.rs`,
    react: ClaimApprovedEmail({ listingName }),
  })
}

export async function sendClaimRejectedEmail(to: string, listingName: string, adminNote: string) {
  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Zahtev nije odobren: ${listingName} — motooglasi.rs`,
    react: ClaimRejectedEmail({ listingName, adminNote }),
  })
}

export async function sendClaimLinkedEmail(to: string, listingName: string) {
  return resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Profil povezan: ${listingName} — motooglasi.rs`,
    react: ClaimLinkedEmail({ listingName }),
  })
}
