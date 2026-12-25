import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  FACEBOOK_URL,
  INSTAGRAM_URL,
  PINTEREST_URL,
  PRIMARY_NAV,
  STUDIO_ADDRESS_LINES,
  STUDIO_EMAIL,
  STUDIO_EMAIL_HREF,
  STUDIO_LEGAL_NAME,
  STUDIO_PHONE_DISPLAY,
  STUDIO_PHONE_HREF,
  STUDIO_WEBSITE_DISPLAY,
  STUDIO_WEBSITE_URL,
  STUDIO_WHATSAPP_URL,
} from '../data/site';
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
                <a href={STUDIO_PHONE_HREF}>{STUDIO_PHONE_DISPLAY}</a>
              </li>
              <li>
                <a href={STUDIO_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  WhatsApp · {STUDIO_PHONE_DISPLAY}
                </a>
              </li>
              <li>
                <a href={STUDIO_EMAIL_HREF}>{STUDIO_EMAIL}</a>
              </li>
              <li>
                <a href={STUDIO_WEBSITE_URL} target="_blank" rel="noopener noreferrer">
                  {STUDIO_WEBSITE_DISPLAY}
                </a>
              </li>
              <li style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', paddingTop: '0.35rem' }}>
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="eyebrow link-quiet" style={{ fontSize: '0.625rem' }}>
                  Instagram
                </a>
                <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="eyebrow link-quiet" style={{ fontSize: '0.625rem' }}>
                  Facebook
                </a>
                <a href={PINTEREST_URL} target="_blank" rel="noopener noreferrer" className="eyebrow link-quiet" style={{ fontSize: '0.625rem' }}>
                  Pinterest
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
