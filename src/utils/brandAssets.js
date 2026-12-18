export const brandImages = {
  logo: new URL("../../assets/logo.png", import.meta.url).href,
  bhimLogo: new URL("../../assets/bhim_logo.png", import.meta.url).href,
  gpayLogo: new URL("../../assets/gpay_logo.jpg", import.meta.url).href,
  paytmLogo: new URL("../../assets/paytm_logo.jpg", import.meta.url).href,
  phonepeLogo: new URL("../../assets/phonepe_logo.jpg", import.meta.url).href,
};

export const STORE_CONTACT_DEFAULTS = {
  announcement_enabled: true,
  announcement_text:
    "Flat 75% OFF on Royal Rajputi Poshaks · Free Pan-India Delivery on ₹999+",
  announcement_link: "/#/",
  whatsapp_number: "919784842239",
  whatsapp_default_message:
    "Hi! I need help with my order on Karani Paridhan.",
  support_email: "karnicollection@gmail.com",
  support_phone: "+91 9784842239",
  store_address:
    "Shop No. 408, Shree Kuberji Textile World, Surat, Gujarat – 395010",
  instagram_url: "",
  facebook_url: "",
  youtube_url: "",
};

export const FOOTER_INFO_LINKS = [
  { label: "About Us", href: "/#/about" },
  { label: "Our Collections", href: "/#/" },
  { label: "Size Guide", href: "/#/size-guide" },
  { label: "Fabric Care Tips", href: "/#/faqs" },
  { label: "Contact Us", href: "/#/contact" },
];

export const FOOTER_SUPPORT_LINKS = [
  { label: "Returns & Exchange", href: "/#/shipping-returns" },
  { label: "Track Your Order", href: "/#/track-order" },
  { label: "FAQs", href: "/#/faqs" },
  { label: "Privacy Policy", href: "/#/privacy" },
  { label: "Terms of Service", href: "/#/terms" },
];

export const FOOTER_PAYMENT_LOGOS = [
  { src: brandImages.bhimLogo, alt: "BHIM UPI" },
  { src: brandImages.gpayLogo, alt: "Google Pay" },
  { src: brandImages.paytmLogo, alt: "Paytm" },
  { src: brandImages.phonepeLogo, alt: "PhonePe" },
];

export const FOOTER_TRUST_BADGES = [
  { iconKey: "truck", title: "Free Shipping", sub: "On orders ₹999+" },
  { iconKey: "return", title: "Easy Returns", sub: "7-day hassle-free" },
  { iconKey: "lock", title: "Secure Payments", sub: "100% encrypted" },
];

export const SIZE_GUIDE_DATA = {
  headers: ["Size", "Bust (in)", "Waist (in)", "Hip (in)", "Length (in)"],
  rows: [
    ["XS", "32", "26", "35", "42"],
    ["S", "34", "28", "37", "44"],
    ["M", "36", "30", "39", "46"],
    ["L", "38", "32", "41", "48"],
    ["XL", "40", "34", "43", "48"],
    ["XXL", "42", "36", "45", "48"],
    ["3XL", "44", "38", "47", "48"],
  ],
  modelInfo: { height: "5'7\"", size: "S", bust: "34\"", waist: "26\"", hip: "36\"" },
};
