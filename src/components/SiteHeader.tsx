import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { PRIMARY_NAV } from '../data/site';
import { Wordmark } from './Wordmark';

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header className={`site-header ${scrolled || !isHome ? 'scrolled' : ''}`}>
        <div className="container-editorial site-header-inner">
          <Link to="/" aria-label=".nupura home">
            <Wordmark className="header-brand" />
          </Link>

          <nav className="header-nav" aria-label="Primary">
            {PRIMARY_NAV.map((item) =>
              item.external ? (
                <a
                  key={item.label}
                  href={item.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="eyebrow header-link-external"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                </a>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `eyebrow header-link ${isActive ? 'active' : ''}`
                  }
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={18} strokeWidth={1.6} />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-nav-drawer" role="dialog" aria-modal="true" aria-label="Navigation">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link to="/" onClick={() => setMenuOpen(false)}>
                <Wordmark className="header-brand" />
              </Link>
              <button
                type="button"
                className="mobile-menu-btn"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={18} strokeWidth={1.6} />
              </button>
            </div>

            <nav className="mobile-nav-links" aria-label="Mobile primary">
              {PRIMARY_NAV.map((item) =>
                item.external ? (
                  <a
                    key={item.label}
                    href={item.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brass"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight size={22} strokeWidth={1.25} />
                  </a>
                ) : (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    className={({ isActive }) => (isActive ? 'active' : '')}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>{item.label}</span>
                  </NavLink>
                ),
              )}
            </nav>
          </div>

          <div className="eyebrow text-muted">
            Kochi, Kerala — India
          </div>
        </div>
      )}
    </>
  );
}
