import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe, Mail, Phone } from 'lucide-react';
import {
  FACEBOOK_URL,
  INSTAGRAM_URL,
  PINTEREST_URL,
  PRIMARY_NAV,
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
} from './BrandIcons';
import { Wordmark } from './Wordmark';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container-editorial">
        <div className="footer-grid">
          <div>
            <Link to="/" aria-label=".nupura home">
              <Wordmark className="footer-brand" />
            </Link>
            <p className="display footer-tagline">
              Designed for living. Built for life.
            </p>
            <p className="eyebrow text-muted" style={{ marginTop: '0.85rem' }}>
              Architecture · Construction · Interiors
            </p>
            <p
              style={{
                marginTop: '1.25rem',
                fontSize: '0.88rem',
                lineHeight: 1.6,
                color: 'var(--muted-foreground)',
                maxWidth: '34ch',
              }}
            >
              {STUDIO_LEGAL_NAME}
              <br />
              {STUDIO_ADDRESS_LINES.map((line, i) => (
                <span key={line}>
                  {line}
                  {i < STUDIO_ADDRESS_LINES.length - 1 && <br />}
                </span>
              ))}
            </p>
          </div>

          <div>
            <p className="eyebrow text-brass">Explore</p>
            <ul className="footer-list">
              {PRIMARY_NAV.map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a
                      href={item.to}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                    </a>
                  ) : (
                    <Link to={item.to}>{item.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-brass">Connect</p>
            <ul className="footer-list">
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
                  <span>WhatsApp · {STUDIO_PHONE_DISPLAY}</span>
                </a>
              </li>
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
              <li className="footer-social-badges" aria-label="App and social links">
                <a
                  href={STUDIO_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open location in Google Maps"
                  title="Google Maps"
                  className="footer-social-btn"
                >
                  <GoogleMapsIcon size={16} />
                </a>
                <a
                  href={STUDIO_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  title="WhatsApp"
                  className="footer-social-btn"
                >
                  <WhatsAppIcon size={16} />
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram @studio_nupura"
                  title="Instagram"
                  className="footer-social-btn"
                >
                  <InstagramIcon size={16} />
                </a>
                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook — Nupura Design Studio"
                  title="Facebook"
                  className="footer-social-btn"
                >
                  <FacebookIcon size={16} />
                </a>
                <a
                  href={PINTEREST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Pinterest @studionupura"
                  title="Pinterest"
                  className="footer-social-btn"
                >
                  <PinterestIcon size={16} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="eyebrow">© 2026 {STUDIO_LEGAL_NAME}</p>
          <p className="eyebrow">{STUDIO_WEBSITE_DISPLAY}</p>
        </div>
      </div>
    </footer>
  );
}
