"use server";

import { resend, EMAIL_FROM } from "@/lib/email/resend";

type State = { error?: string; success?: string } | null;

export async function sendContactMessage(
  _prev: State,
  formData: FormData
): Promise<State> {
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();
  const message = (formData.get("message") as string)?.trim();

  if (!name || !email || !message) {
    return { error: "Sva polja su obavezna." };
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    return { error: "Greška u konfiguraciji servera. Pokušajte ponovo kasnije." };
  }

  try {
    await resend.emails.send({
      from: EMAIL_FROM,
      to: adminEmail,
      replyTo: email,
      subject: `Kontakt forma: ${name} — motooglasi.rs`,
      text: `Ime: ${name}\nEmail: ${email}\n\nPoruka:\n${message}`,
    });

    return { success: "Poruka je uspešno poslata. Odgovorićemo vam u najkraćem roku." };
  } catch {
    return { error: "Došlo je do greške pri slanju. Pokušajte ponovo." };
  }
}
