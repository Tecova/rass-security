import { site, intl } from './format';

export type EnquiryType = 'quote' | 'newsletter';
export interface Enquiry {
  type: EnquiryType;
  name?: string; phone?: string; email?: string; service?: string; message?: string;
  website?: string; // honeypot: real visitors leave it empty
}
export interface FormStatus {
  kind: 'ok' | 'err';
  text: string;
  whatsapp?: { href: string; label: string };
}

const company = () => site.company?.short_name || 'RASS';
export const waLink = (text: string) => `https://wa.me/${intl(site.contact?.whatsapp)}?text=${encodeURIComponent(text)}`;

// The same request written as a WhatsApp message (used as a backup)
export function summary(d: Enquiry) {
  if (d.type === 'newsletter') return `Hello ${company()}, please add ${d.email} to your newsletter.`;
  return `Hello ${company()}, I would like a quote.\nName: ${d.name}\nPhone: ${d.phone}` +
    (d.email ? `\nEmail: ${d.email}` : '') + `\nService: ${d.service}` + (d.message ? `\nMessage: ${d.message}` : '');
}

// Returns an error message, or null when the form is fine
export function validate(d: Enquiry): string | null {
  if (d.type === 'quote') {
    if (!d.name) return 'Please enter your name.';
    if (!/^[+0-9 ()-]{9,20}$/.test(d.phone || '')) return 'Please enter a valid phone number, e.g. 0712 345 678.';
    if (!d.service) return 'Please choose the service you need.';
  }
  if ((d.type === 'newsletter' || d.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) return 'Please enter a valid email address.';
  return null;
}

// Saves the enquiry for the admin page; on failure offers WhatsApp instead
export async function sendEnquiry(raw: Enquiry): Promise<FormStatus> {
  const d = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, String(v ?? '').trim()])) as unknown as Enquiry;
  const problem = validate(d);
  if (problem) return { kind: 'err', text: problem };
  try {
    const ctrl = new AbortController();
    const t = window.setTimeout(() => ctrl.abort(), 20000);
    const r = await fetch('/api/enquiry', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), signal: ctrl.signal,
    });
    window.clearTimeout(t);
    if (!r.ok) throw new Error('status ' + r.status);
    if (d.type === 'newsletter') return { kind: 'ok', text: 'Subscribed! Thank you.' };
    return {
      kind: 'ok',
      text: `Thank you, ${d.name}! We have received your request and will call you shortly.`,
      whatsapp: { href: waLink(summary(d)), label: 'Also send on WhatsApp' },
    };
  } catch {
    return {
      kind: 'err',
      text: 'Sorry, we could not send your request online. Please send it to us on WhatsApp instead:',
      whatsapp: { href: waLink(summary(d)), label: 'Send on WhatsApp' },
    };
  }
}
