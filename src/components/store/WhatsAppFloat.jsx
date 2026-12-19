import { useStore } from "../../context/StoreContext";
import { STORE_CONTACT_DEFAULTS } from "../../utils/brandAssets";
import WhatsAppIcon from "../common/WhatsAppIcon";

/**
 * Floating WhatsApp button — always visible during shopping.
 * Pass `hidden={true}` to suppress it (e.g. during checkout / payment flow).
 */
function WhatsAppFloat({ hidden = false }) {
  const { settings } = useStore();

  if (hidden) return null;

  const shopWa =
    settings?.whatsapp_number || STORE_CONTACT_DEFAULTS.whatsapp_number;
  const defaultMsg =
    settings?.whatsapp_default_message ||
    STORE_CONTACT_DEFAULTS.whatsapp_default_message;

  const waUrl = `https://wa.me/${shopWa}?text=${encodeURIComponent(defaultMsg)}`;

  return (
    <a
      id="wa-float-btn"
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="wa-float !bottom-20 md:!bottom-[28px]"
      aria-label="Chat with us on WhatsApp"
      title="Chat with us on WhatsApp"
    >
      <WhatsAppIcon size={28} className="wa-float__icon" />
      <span className="wa-float__label">Chat with us</span>
      <span className="wa-float__ping" aria-hidden="true" />
    </a>
  );
}

export default WhatsAppFloat;
