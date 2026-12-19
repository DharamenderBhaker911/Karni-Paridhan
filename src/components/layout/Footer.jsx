import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { sanitizeSafeHref } from "../../utils/errors";
import WhatsAppIcon from "../common/WhatsAppIcon";
import {
  FOOTER_INFO_LINKS,
  FOOTER_PAYMENT_LOGOS,
  FOOTER_SUPPORT_LINKS,
  FOOTER_TRUST_BADGES,
  STORE_CONTACT_DEFAULTS,
} from "../../utils/brandAssets";
import { useNewsletter } from "../../hooks/useNewsletter";

const IconInsta = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

const IconFB = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const IconYT = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const IconWA = () => <WhatsAppIcon />;

const IconMail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const IconPin = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.18l3-.01a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.16 6.16l1.27-.9a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const IconArrow = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
    <path
      fillRule="evenodd"
      d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

const TRUST_ICONS = {
  truck: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="1" y="3" width="15" height="13" />
      <path d="M16 8h4l3 5v3h-7V8zM5.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM18.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
    </svg>
  ),
  return: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
};

function Footer() {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState("");
  const { mutate: subscribe, isSuccess, isPending } = useNewsletter();
  const { categories, settings } = useStore();

  const waNum = settings?.whatsapp_number || STORE_CONTACT_DEFAULTS.whatsapp_number;
  const waMsg = settings?.whatsapp_default_message || STORE_CONTACT_DEFAULTS.whatsapp_default_message;
  const supportPhone = settings?.support_phone || STORE_CONTACT_DEFAULTS.support_phone;
  const supportEmail = settings?.support_email || STORE_CONTACT_DEFAULTS.support_email;
  const storeAddress = settings?.store_address || STORE_CONTACT_DEFAULTS.store_address;

  const instaUrl = sanitizeSafeHref(settings?.instagram_url, { allowHash: false });
  const fbUrl = sanitizeSafeHref(settings?.facebook_url, { allowHash: false });
  const ytUrl = sanitizeSafeHref(settings?.youtube_url, { allowHash: false });

  const socialLinks = [
    ...(instaUrl
      ? [{ icon: <IconInsta />, label: "Instagram", href: instaUrl, color: "#E1306C" }]
      : []),
    ...(fbUrl
      ? [{ icon: <IconFB />, label: "Facebook", href: fbUrl, color: "#1877F2" }]
      : []),
    ...(ytUrl
      ? [{ icon: <IconYT />, label: "YouTube", href: ytUrl, color: "#FF0000" }]
      : []),
    {
      icon: <IconWA />,
      label: "WhatsApp",
      href: `https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`,
      color: "#25D366",
    },
  ];

  const shopLinks =
    categories && categories.length > 0
      ? categories.slice(0, 6).map((c) => ({
          label: c.name,
          to: `/?category=${encodeURIComponent(c.slug)}`,
        }))
      : [
          { label: "All Collections", to: "/" },
          { label: "Featured Picks", to: "/" },
        ];

  function handleSubscribe(e) {
    e.preventDefault();
    if (email.trim()) {
      subscribe(email);
    }
  }

  return (
    <footer className="footer-v2" id="contact">
      <div className="footer-trust-strip">
        <div className="footer-trust-inner">
          {FOOTER_TRUST_BADGES.map((b) => (
            <div className="footer-trust-item" key={b.title}>
              <span className="footer-trust-icon">{TRUST_ICONS[b.iconKey]}</span>
              <div>
                <span className="footer-trust-title">{b.title}</span>
                <span className="footer-trust-sub">{b.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="footer-body">
        <div className="footer-main-grid">
          <div className="footer-brand-col">
            <div className="footer-logo-wrap">
              <img
                src="/logo.png"
                alt="Karni Paridhan"
                className="h-16 w-16 sm:h-[72px] sm:w-[72px] aspect-square shrink-0 rounded-full object-cover bg-[#4B0E16] ring-2 ring-[#C9A227]/75 shadow-md"
              />
              <div>
                <p className="footer-brand-name serif">Karni Paridhan</p>
                <p className="footer-brand-tagline">करणी परिधान</p>
              </div>
            </div>

            <p className="footer-brand-desc">
              Royal ethnic wear crafted with intention — from heritage designs to
              premium fabrics. Every piece tells the story of artisan hands and
              the timeless elegance of Rajputana traditions.
            </p>

            <div className="footer-socials">
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="footer-social-btn"
                  style={{ "--social-color": s.color }}
                >
                  {s.icon}
                </a>
              ))}
            </div>

            <div className="footer-payment-wrap">
              <p className="footer-payment-label">We Accept</p>
              <div className="footer-payment-logos">
                {FOOTER_PAYMENT_LOGOS.map((p) => (
                  <div key={p.alt} className="footer-payment-chip">
                    <img src={p.src} alt={p.alt} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="footer-link-col">
            <h4 className="footer-col-heading">Shop</h4>
            <ul className="footer-link-list">
              {shopLinks.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="footer-link">
                    <IconArrow />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-link-col">
            <h4 className="footer-col-heading">Information</h4>
            <ul className="footer-link-list">
              {FOOTER_INFO_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="footer-link">
                    <IconArrow />
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-link-col">
            <h4 className="footer-col-heading">Support</h4>
            <ul className="footer-link-list">
              {FOOTER_SUPPORT_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="footer-link">
                    <IconArrow />
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-contact-col-v2">
            <h4 className="footer-col-heading">Contact Us</h4>

            <ul className="footer-contact-list">
              <li>
                <span className="footer-contact-icon">
                  <IconPin />
                </span>
                <span>{storeAddress}</span>
              </li>
              <li>
                <span className="footer-contact-icon">
                  <IconPhone />
                </span>
                <a href={`tel:${supportPhone.replace(/\s+/g, "")}`}>{supportPhone}</a>
              </li>
              <li>
                <span className="footer-contact-icon">
                  <IconMail />
                </span>
                <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
              </li>
            </ul>

            <div className="footer-newsletter">
              <p className="footer-newsletter-title">Get Exclusive Offers</p>
              <p className="footer-newsletter-sub">
                Join our mailing list for sale alerts &amp; new drops.
              </p>
              {isSuccess ? (
                <div className="footer-subscribed">
                  🎉 You&apos;re on the list! Thank you.
                </div>
              ) : (
                <form className="footer-newsletter-form" onSubmit={handleSubscribe}>
                  <input
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isPending}
                    className="footer-newsletter-input"
                    aria-label="Email for newsletter"
                  />
                  <button
                    type="submit"
                    className="footer-newsletter-btn"
                    disabled={isPending}
                  >
                    {isPending ? "..." : "Subscribe"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="footer-divider" />

      <div className="footer-bottom-v2">
        <div className="footer-bottom-inner">
          <p className="footer-copy">
            © {year} <strong>Karni Paridhan</strong>. All rights reserved.
          </p>
          <p className="footer-made">
            Made with <span className="footer-heart">♥</span> in India 🇮🇳
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
