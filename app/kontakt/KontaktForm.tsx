"use client";

import { useState, useTransition } from "react";
import { sendContactMessage } from "./actions";

export default function KontaktForm() {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<{ error?: string; success?: string } | null>(null);

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await sendContactMessage(formData);
      setState(result);
    });
  };

  return (
    <form action={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium text-dark">
          Ime i prezime
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium text-dark">
          Email adresa
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      <div>
        <label htmlFor="message" className="mb-1 block text-sm font-medium text-dark">
          Poruka
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
        />
      </div>

      {state?.error && (
        <p className="text-sm text-red-600">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-sm text-green-600">{state.success}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
      >
        {isPending ? "Slanje..." : "Pošalji poruku"}
      </button>
    </form>
  );
}
