/**
 * ContactPage — Karni Paridhan
 * Contact form, store details, social links
 */
import { useState } from "react";
import toast from "react-hot-toast";
import Header from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import CartDrawer from "../components/store/CartDrawer";
import { useStore } from "../context/StoreContext";
import { STORE_CONTACT_DEFAULTS } from "../utils/brandAssets";

export default function ContactPage() {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const waNum = settings?.whatsapp_number || STORE_CONTACT_DEFAULTS.whatsapp_number;
  const waMsg = settings?.whatsapp_default_message || STORE_CONTACT_DEFAULTS.whatsapp_default_message;
  const supportPhone = settings?.support_phone || STORE_CONTACT_DEFAULTS.support_phone;
  const supportEmail = settings?.support_email || STORE_CONTACT_DEFAULTS.support_email;
  const storeAddress = settings?.store_address || STORE_CONTACT_DEFAULTS.store_address;

  const contactDetails = [
    {
      icon: "📍",
      title: "Visit Our Store",
      lines: [storeAddress],
    },
    {
      icon: "📞",
      title: "Call Us",
      lines: [supportPhone],
      href: `tel:${supportPhone.replace(/\s+/g, "")}`,
    },
    {
      icon: "📧",
      title: "Email Us",
      lines: [supportEmail],
      href: `mailto:${supportEmail}`,
    },
    {
      icon: "🕐",
      title: "Business Hours",
      lines: ["Mon – Sat: 10 AM – 8 PM", "Sunday: 11 AM – 6 PM"],
    },
  ];

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }
    setSubmitting(true);
    try {
      // Send message via WhatsApp to shop owner
      const waText = encodeURIComponent(
        `📩 *New Contact Message — Karni Paridhan*\n` +
        `Name: ${form.name}\n` +
        `Email: ${form.email}\n` +
        `Phone: ${form.phone || "—"}\n` +
        `Message: ${form.message}`
      );
      window.open(`https://wa.me/${waNum}?text=${waText}`, "_blank");
      setSent(true);
      toast.success("Opening WhatsApp to send your message! 🙏");
    } catch (err) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header />
      <CartDrawer />

      <div className="inner-page-hero">
        <div className="container-narrow">
          <span className="eyebrow">Get in Touch</span>
          <h1 className="inner-page-title serif">Contact Us</h1>
          <p className="inner-page-sub">We'd love to hear from you. Reach out for orders, queries, or collaborations.</p>
        </div>
      </div>

      <section className="contact-section section-pad">
        <div className="contact-inner container-narrow">

          {/* Left: Details */}
          <div className="contact-details-col">
            <h2 className="contact-col-title serif">We're Here to Help</h2>
            <p className="contact-col-sub">
              Whether you have a question about sizing, want to track an order, or simply want to say hello — we are just a message away.
            </p>

            <div className="contact-detail-list">
              {contactDetails.map((d) => (
                <div className="contact-detail-item" key={d.title}>
                  <span className="contact-detail-icon">{d.icon}</span>
                  <div>
                    <p className="contact-detail-title">{d.title}</p>
                    {d.href ? (
                      <a href={d.href} className="contact-detail-link">
                        {d.lines[0]}
                      </a>
                    ) : (
                      d.lines.map((l, i) => (
                        <p key={i} className="contact-detail-line">{l}</p>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* WhatsApp CTA */}
            <a
              href={`https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-wa-btn"
            >
              <span>💬</span> Chat on WhatsApp
            </a>
          </div>

          {/* Right: Form */}
          <div className="contact-form-col">
            {sent ? (
              <div className="contact-success">
                <span className="contact-success-icon">🎉</span>
                <h3>Thank You!</h3>
                <p>Your message has been sent. We'll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit} noValidate>
                <h2 className="contact-col-title serif">Send a Message</h2>

                <div className="contact-form-row">
                  <div className="auth-field">
                    <label htmlFor="contact-name">Full Name *</label>
                    <input
                      id="contact-name"
                      type="text"
                      placeholder="Priya Sharma"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <div className="auth-field">
                    <label htmlFor="contact-phone">Phone Number</label>
                    <input
                      id="contact-phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setField("phone", e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="contact-email">Email Address *</label>
                  <input
                    id="contact-email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="contact-message">Message *</label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    placeholder="Tell us how we can help you..."
                    value={form.message}
                    onChange={(e) => setField("message", e.target.value)}
                    disabled={submitting}
                    required
                    className="contact-textarea"
                  />
                </div>

                <button type="submit" className="auth-submit" disabled={submitting}>
                  {submitting ? (
                    <span className="auth-submit-loading">
                      <span className="auth-spinner" /> Sending…
                    </span>
                  ) : (
                    "Send Message →"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
