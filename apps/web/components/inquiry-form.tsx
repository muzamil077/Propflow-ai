'use client';

import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Spinner } from './ui';

interface InquiryFormProps {
  agencySlug: string;
  propertyId?: string;
  propertyTitle?: string;
  consentText?: string | null;
}

export function InquiryForm({
  agencySlug,
  propertyId,
  propertyTitle,
  consentText,
}: InquiryFormProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(
    propertyTitle
      ? `I'm interested in ${propertyTitle}. Please share more details and available viewing times.`
      : 'I would like to speak to an agent about buying or renting in Dubai.',
  );
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ reference: string; message: string } | null>(null);

  if (result) {
    return (
      <div className="rounded-xl border border-brand/25 bg-brand-soft/70 p-4 text-center">
        <CheckCircle2 size={24} className="mx-auto text-brand-dark" />
        <p className="mt-2 text-[0.85rem] font-bold text-ink">Inquiry sent</p>
        <p className="mt-1 text-[0.75rem] leading-5 text-ink-muted">{result.message}</p>
        <p className="mt-2 text-[0.7rem] font-semibold text-brand-dark">
          Reference: {result.reference}
        </p>
        <p className="mt-3 text-[0.68rem] leading-5 text-ink-muted">
          Want an answer right now? Use the AI chat button at the bottom of the page.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
          const response = await fetch(`/api/public/agencies/${agencySlug}/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              firstName,
              lastName: lastName || undefined,
              email: email || undefined,
              phone: phone || undefined,
              message: message || undefined,
              propertyId,
              consentEmail: consent,
              source: 'WEBSITE_FORM',
            }),
          });
          const data = (await response.json()) as {
            message?: string;
            reference?: string;
          };
          if (!response.ok) {
            throw new Error(
              typeof data.message === 'string' ? data.message : 'The inquiry could not be sent.',
            );
          }
          setResult({
            reference: data.reference ?? '—',
            message: data.message ?? 'An agent will be in touch shortly.',
          });
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : 'The inquiry could not be sent.');
        } finally {
          setSubmitting(false);
        }
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label" htmlFor="firstName">
            First name *
          </label>
          <input
            id="firstName"
            required
            minLength={2}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            className="input"
            placeholder="Aisha"
          />
        </div>
        <div>
          <label className="label" htmlFor="lastName">
            Last name
          </label>
          <input
            id="lastName"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            className="input"
            placeholder="Al Nuaimi"
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input"
          placeholder="you@example.com"
        />
      </div>
      <div>
        <label className="label" htmlFor="phone">
          Phone
        </label>
        <input
          id="phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="input"
          placeholder="+971 50 000 0000"
        />
      </div>
      <div>
        <label className="label" htmlFor="message">
          Message
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="textarea"
          rows={3}
          maxLength={2000}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-cream px-3 py-2.5">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 accent-[#0E9F6E]"
        />
        <span className="text-[0.66rem] leading-4 text-ink-muted">
          {consentText ??
            'I agree to receive follow-up messages about my property search. I can opt out at any time.'}
        </span>
      </label>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.72rem] text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={submitting} className="btn btn-primary w-full">
        {submitting ? <Spinner className="text-white" /> : <Send size={15} />}
        {submitting ? 'Sending…' : 'Send inquiry'}
      </button>
      <p className="text-center text-[0.62rem] text-ink-muted">
        Add an email or phone so the agency can reach you.
      </p>
    </form>
  );
}
