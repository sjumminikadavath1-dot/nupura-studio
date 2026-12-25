import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Globe, Mail, Phone } from 'lucide-react';
import {
  FACEBOOK_URL,
  INSTAGRAM_URL,
  PINTEREST_URL,
  PROJECT_TYPES,
  STUDIO_ADDRESS_LINES,
  STUDIO_EMAIL,
  STUDIO_EMAIL_HREF,
  STUDIO_LEGAL_NAME,
  STUDIO_MAPS_URL,
  STUDIO_PHONE_DISPLAY,
  STUDIO_PHONE_HREF,
  STUDIO_WEBSITE_DISPLAY,
  STUDIO_WEBSITE_URL,
  STUDIO_WHATSAPP_URL,
} from '../data/site';
import {
  FacebookIcon,
  GoogleMapsIcon,
  InstagramIcon,
  PinterestIcon,
  WhatsAppIcon,
} from '../components/BrandIcons';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { QuietSelect } from '../components/QuietSelect';

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  projectType?: string;
  message?: string;
}

export function ContactPage() {
  useDocumentMeta(
    'Contact — start a project | .nupura',
    'Connect with .Nupura Design Studio Private Limited in Ravipuram, Kochi via Google Maps, WhatsApp, phone, email, Instagram, Facebook, or Pinterest.',
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const buildBriefText = () => {
    const lines = [
      `Hello .Nupura Design Studio,`,
      name.trim() ? `Name: ${name.trim()}` : '',
      email.trim() ? `Email: ${email.trim()}` : '',
      phone.trim() ? `Phone: ${phone.trim()}` : '',
      projectType ? `Project type: ${projectType}` : '',
      location.trim() ? `Location: ${location.trim()}` : '',
      message.trim() ? `Project brief: ${message.trim()}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const whatsappBriefHref = `${STUDIO_WHATSAPP_URL}?text=${encodeURIComponent(
    buildBriefText(),
  )}`;
  const emailBriefHref = `${STUDIO_EMAIL_HREF}?subject=${encodeURIComponent(
    `Project inquiry${projectType ? ` — ${projectType}` : ''}`,
  )}&body=${encodeURIComponent(buildBriefText())}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};

    if (!name.trim()) next.name = 'Please share your name.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Please enter a valid email address.';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7) {
      next.phone = 'Please enter a valid phone number.';
    }
    if (!projectType) next.projectType = 'Please choose a project type.';
    if (message.trim().length < 8) {
      next.message = 'Tell us a little about your plot or project.';
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitted(true);
  };

  return (
    <div className="container-editorial">
      <section className="page-hero" style={{ paddingBottom: '3.5rem' }}>
        <p className="eyebrow text-brass rise-in">Contact</p>
        <h1
          className="display heading-xl rise-in"
          style={{ marginTop: '0.85rem', maxWidth: '18ch', animationDelay: '70ms' }}
        >
          Tell us about the home you have in mind.
        </h1>
        <p className="lead-copy rise-in" style={{ animationDelay: '140ms', maxWidth: '54ch' }}>
          A few lines are enough to begin. Share what you know about the plot, the brief and the timing — or reach us directly on WhatsApp, phone, email, or Google Maps.
        </p>

        <div
          className="rise-in"
          style={{
            marginTop: '2rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            animationDelay: '200ms',
          }}
        >
          <a
            href={STUDIO_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brass"
          >
            <WhatsAppIcon size={15} />
            <span>Connect on WhatsApp</span>
          </a>
          <a href={STUDIO_PHONE_HREF} className="btn-outline">
            <Phone size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>{STUDIO_PHONE_DISPLAY}</span>
          </a>
          <a href={STUDIO_EMAIL_HREF} className="btn-outline">
            <Mail size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>{STUDIO_EMAIL}</span>
          </a>
          <a
            href={STUDIO_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            <GoogleMapsIcon size={15} />
            <span>Google Maps</span>
          </a>
        </div>
      </section>

      <div className="contact-grid">
        {/* Left: Full Studio Details with Brand Icons */}
        <aside className="contact-details-list">
          <div>
            <p className="eyebrow text-brass">Registered studio</p>
            <p style={{ marginTop: '0.6rem', fontSize: '1.05rem', fontWeight: 500, color: 'var(--foreground)' }}>
              {STUDIO_LEGAL_NAME}
            </p>
            <address
              style={{
                marginTop: '0.45rem',
                fontStyle: 'normal',
                fontSize: '0.96rem',
                lineHeight: 1.7,
                color: 'rgba(239, 232, 218, 0.84)',
              }}
            >
              {STUDIO_ADDRESS_LINES.map((line, i) => (
                <span key={line}>
                  {line}
                  {i < STUDIO_ADDRESS_LINES.length - 1 && <br />}
                </span>
              ))}
            </address>
            <a
              href={STUDIO_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="app-link-item"
              style={{ marginTop: '0.95rem' }}
            >
              <span className="app-icon-box" aria-hidden="true">
                <GoogleMapsIcon size={15} />
              </span>
              <span className="eyebrow link-quiet text-brass" style={{ fontSize: '0.64rem' }}>
                <span>Open in Google Maps</span>
                <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
              </span>
            </a>
          </div>

          <div>
            <p className="eyebrow text-brass">Phone &amp; WhatsApp</p>
            <ul className="footer-list" style={{ marginTop: '0.65rem', gap: '0.7rem' }}>
              <li>
                <a href={STUDIO_PHONE_HREF} className="app-link-item">
                  <span className="app-icon-box" aria-hidden="true">
                    <Phone size={14} strokeWidth={1.6} />
                  </span>
                  <span>{STUDIO_PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a
                  href={STUDIO_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-link-item"
                >
                  <span className="app-icon-box" aria-hidden="true">
                    <WhatsAppIcon size={15} />
                  </span>
                  <span>WhatsApp chat · {STUDIO_PHONE_DISPLAY}</span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow text-brass">Email &amp; website</p>
            <ul className="footer-list" style={{ marginTop: '0.65rem', gap: '0.7rem' }}>
              <li>
                <a href={STUDIO_EMAIL_HREF} className="app-link-item">
                  <span className="app-icon-box" aria-hidden="true">
                    <Mail size={14} strokeWidth={1.6} />
                  </span>
                  <span>{STUDIO_EMAIL}</span>
                </a>
              </li>
              <li>
                <a
                  href={STUDIO_WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-link-item"
                >
                  <span className="app-icon-box" aria-hidden="true">
                    <Globe size={14} strokeWidth={1.6} />
                  </span>
                  <span>{STUDIO_WEBSITE_DISPLAY}</span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow text-brass">Follow &amp; connect</p>
            <ul className="footer-list" style={{ marginTop: '0.7rem', gap: '0.75rem' }}>
              <li>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-link-item"
                >
                  <span className="app-icon-box" aria-hidden="true">
                    <InstagramIcon size={15} />
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span>Instagram — @studio_nupura</span>
                    <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-link-item"
                >
                  <span className="app-icon-box" aria-hidden="true">
                    <FacebookIcon size={15} />
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span>Facebook — Nupura Design Studio</span>
                    <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={PINTEREST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-link-item"
                >
                  <span className="app-icon-box" aria-hidden="true">
                    <PinterestIcon size={15} />
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span>Pinterest — @studionupura</span>
                    <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow text-brass">Disciplines</p>
            <p style={{ marginTop: '0.5rem', fontSize: '0.96rem', color: 'rgba(239, 232, 218, 0.85)', lineHeight: 1.65 }}>
              Architecture · Construction · Interiors · Renovation · Engineering
            </p>
          </div>
        </aside>

        {/* Right: Inquiry Form */}
        <div>
          {submitted ? (
            <div className="status-banner" role="status">
              <p className="eyebrow text-brass">Inquiry ready</p>
              <h2 className="display" style={{ fontSize: '2.2rem', marginTop: '0.65rem' }}>
                Thank you, {name.trim()}.
              </h2>
              <p style={{ marginTop: '0.85rem', color: 'rgba(239, 232, 218, 0.86)', lineHeight: 1.65 }}>
                We have prepared your {projectType.toLowerCase()} brief
                {location.trim() ? ` for ${location.trim()}` : ''} ({email.trim()} · {phone.trim()}). Send it directly to the studio via WhatsApp or email, or call us on{' '}
                <a href={STUDIO_PHONE_HREF} className="text-brass link-quiet">
                  {STUDIO_PHONE_DISPLAY}
                </a>
                .
              </p>

              <div style={{ marginTop: '1.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <a
                  href={whatsappBriefHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brass"
                >
                  <WhatsAppIcon size={15} />
                  <span>Send via WhatsApp</span>
                </a>
                <a href={emailBriefHref} className="btn-outline">
                  <Mail size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>Send via Email</span>
                </a>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  style={{ height: '3rem' }}
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setPhone('');
                    setProjectType('');
                    setLocation('');
                    setMessage('');
                  }}
                >
                  Send another note
                </button>
              </div>
            </div>
          ) : (
            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              <div className="field-group">
                <label htmlFor="contact-name" className="eyebrow text-muted">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className="input-underline"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="field-group">
                <label htmlFor="contact-email" className="eyebrow text-muted">
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="input-underline"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="field-group">
                <label htmlFor="contact-phone" className="eyebrow text-muted">
                  Phone number
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  className="input-underline"
                  placeholder="+91 9847 000 000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                />
                {errors.phone && <span className="field-error">{errors.phone}</span>}
              </div>

              <div className="field-group">
                <label htmlFor="contact-type" className="eyebrow text-muted">
                  Project type
                </label>
                <QuietSelect
                  id="contact-type"
                  label="Project type"
                  variant="underline"
                  placeholder="Choose one"
                  value={projectType}
                  options={PROJECT_TYPES.map((t) => ({ value: t, label: t }))}
                  onChange={setProjectType}
                />
                {errors.projectType && (
                  <span className="field-error">{errors.projectType}</span>
                )}
              </div>

              <div className="field-group contact-field-full">
                <label htmlFor="contact-location" className="eyebrow text-muted">
                  Project location — optional
                </label>
                <input
                  id="contact-location"
                  type="text"
                  className="input-underline"
                  placeholder="Town or district"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              <div className="field-group contact-field-full">
                <label htmlFor="contact-message" className="eyebrow text-muted">
                  About the project
                </label>
                <textarea
                  id="contact-message"
                  className="input-underline"
                  placeholder="Plot, brief, timeline — whatever you know so far."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                {errors.message && (
                  <span className="field-error">{errors.message}</span>
                )}
              </div>

              <div
                className="contact-field-full"
                style={{ paddingTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}
              >
                <button type="submit" className="btn-brass">
                  Send inquiry
                </button>
                <a
                  href={whatsappBriefHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline"
                >
                  <WhatsAppIcon size={15} />
                  <span>Send on WhatsApp</span>
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
