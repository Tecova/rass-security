import { site, img, telHref } from './lib/format';

// Privacy Policy page (/privacy/), written for Kenya's Data Protection Act, 2019. Static: no JavaScript needed.
export default function Privacy() {
  const ct = site.contact || {};
  const name = site.company?.full_name ?? '';
  const short = site.company?.short_name ?? '';
  const p = site.privacy || {};
  const months = p.retention_months || '24';
  const ext = { target: '_blank', rel: 'noopener' };
  return (
    <>
      <header><div className="bar"><a className="brand" href="/"><img src={img(site.company?.logo)} alt={`${short} logo`} />{short}</a><a className="back" href="/">← Back to website</a></div></header>
      <main>
        <h1>Privacy Policy</h1>
        <div className="updated">Last updated: {p.last_updated}</div>

        <p>{name} ("{short}", "we", "us") respects your privacy. This policy explains what personal data we collect through this website, why we collect it, and your rights under Kenya's <strong>Data Protection Act, 2019</strong>.</p>

        <h2>1. Who we are</h2>
        <p>{name} is a private security, surveillance and security technology company in Kenya. We are the data controller for personal data collected through this website.</p>
        <div className="box">
          <strong>Contact for privacy questions</strong><br />
          Email: <a href={`mailto:${ct.email ?? ''}`}>{ct.email}</a><br />
          Phone: <a href={telHref(ct.call)}>{ct.call}</a><br />
          Address: {ct.address}{ct.po_box ? `, ${ct.po_box}` : ''}
        </div>

        <h2>2. What we collect</h2>
        <ul>
          <li><strong>Quote and contact requests:</strong> your name, phone number, email address (optional), the service you need and your message.</li>
          <li><strong>Job applications</strong> sent through our Careers page: your name, phone number, email (optional), the position, your town, your experience, whether you hold a PSRA registration and a Certificate of Good Conduct, your message, and any CV or certificate you choose to attach.</li>
          <li><strong>Newsletter sign-ups:</strong> your email address.</li>
          <li><strong>WhatsApp, phone and email:</strong> if you contact us this way, we receive your number or address and what you send us.</li>
        </ul>
        <p>We do not use advertising or tracking cookies, and we do not ask for ID numbers, payment details or other sensitive data on this website. Please do not attach your ID card to a job application: we check it in person at the interview.</p>

        <h2>3. Why we use it</h2>
        <ul>
          <li>To reply to your enquiry, visit your site, and prepare and send you a quote (steps you ask us to take before a contract).</li>
          <li>To consider your job application, with your consent, which you give when you apply.</li>
          <li>To send our newsletter, only if you subscribed (your consent, which you can withdraw at any time).</li>
          <li>To keep the website secure and prevent spam and abuse (our legitimate interests).</li>
        </ul>
        <p>We do <strong>not</strong> sell your personal data or share it with others for their marketing.</p>

        <h2>4. Who can see it and where it is stored</h2>
        <p>Only authorised {short} staff can see enquiries and job applications, through a password-protected admin page. Our website and its database are run by trusted service providers (Vercel and Redis) that may store data on servers outside Kenya. Where this happens we rely on their security safeguards and contractual protections, as the Data Protection Act requires.</p>
        <p>When you tap a WhatsApp, phone or email button, that conversation is handled by WhatsApp (Meta), your phone network or your email provider under their own privacy policies.</p>

        <h2>5. How long we keep it</h2>
        <p>We keep job applications and any attached files for up to <strong>6 months</strong>, then delete them automatically; we may delete attached files sooner once we have reviewed them. We keep enquiries for up to <strong>{months} months</strong>, unless you become a client or an employee, in which case we keep records as long as needed for our contract and legal obligations. Newsletter emails are kept until you unsubscribe. After that, we delete the data.</p>

        <h2>6. Your rights</h2>
        <p>Under the Data Protection Act, 2019 you have the right to:</p>
        <ul>
          <li>be told how your personal data is used;</li>
          <li>access the personal data we hold about you;</li>
          <li>have wrong or misleading data corrected;</li>
          <li>have your data deleted;</li>
          <li>object to us processing your data, and withdraw your consent at any time;</li>
          <li>complain to the <strong>Office of the Data Protection Commissioner (ODPC)</strong> at <a href="https://www.odpc.go.ke" {...ext}>www.odpc.go.ke</a>.</li>
        </ul>
        <p>To use any of these rights, contact us using the details above. We will respond within the time required by law.</p>

        <h2>7. Security</h2>
        <p>We protect your data with encrypted connections (HTTPS), password-protected staff access, limits on repeated sign-in attempts, and by collecting only what we need.</p>

        <h2>8. Third-party content on this website</h2>
        <p>This website shows a map from Google Maps and uses Google Fonts. When your browser loads them, Google may receive technical information such as your IP address, under <a href="https://policies.google.com/privacy" {...ext}>Google's Privacy Policy</a>.</p>

        {p.extra_note && <><h2>9. Additional information</h2><p>{p.extra_note}</p></>}

        <h2>{p.extra_note ? '10' : '9'}. Changes to this policy</h2>
        <p>We may update this policy from time to time. The latest version is always on this page, with the date it was last updated.</p>
      </main>
      <footer>© {new Date().getFullYear()} {name} ({short}). · <a href="/">Home</a> · <a href="/#contact">Contact us</a></footer>
    </>
  );
}
