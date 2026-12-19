import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gem,
  Gift,
  Medal,
  ShoppingBag,
  Star,
  Tag,
  Truck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { useSaleCountdown } from "../../hooks/useSaleCountdown";
import { resolveImageUrl } from "../../services/storeService";
import { sanitizeSafeHref } from "../../utils/errors";

const ICON_MAP = {
  tag: <Tag size={13} />,
  diamond: <Gem size={13} />,
  truck: <Truck size={13} />,
  star: <Star size={12} />,
  clock: <Clock size={12} />,
  gift: <Gift size={15} />,
  award: <Award size={12} />,
  medal: <Medal size={12} />,
  bag: <ShoppingBag size={15} />,
};

const FALLBACK_TICKER_ITEMS = [
  { iconKey: "tag", text: "Flat 75% OFF on Royal Collection" },
  { iconKey: "truck", text: "Free Delivery on orders above ₹999" },
  { iconKey: "diamond", text: "Authentic Rajputi Poshaks & Ethnic Wear" },
  { iconKey: "award", text: "Easy Returns · 100% Authentic" },
];

const FALLBACK_GRADIENTS = [
  "linear-gradient(145deg, #5c1a0f 0%, #8b2e14 30%, #c04e20 65%, #e07840 100%)",
  "linear-gradient(145deg, #4a1028 0%, #7a2042 30%, #b05070 60%, #d48090 100%)",
  "linear-gradient(145deg, #3d2000 0%, #6b3800 30%, #a05c00 60%, #c88020 100%)",
];

const FALLBACK_SLIDE = {
  id: "default-royal-collection",
  eyebrowIconKey: "tag",
  eyebrow: "Karani Paridhan",
  headline: "Royal Rajasthani Heritage",
  sub: "Handcrafted Rajputi Poshaks, Anarkalis & Festive Ethnic Wear",
  badge: "NEW",
  badgeLabel: "DROP",
  accent: FALLBACK_GRADIENTS[0],
  orbColor1: "rgba(240,160,80,0.28)",
  orbColor2: "rgba(220,120,60,0.20)",
  tagIconKey: "medal",
  tag: "Most Popular",
  ctaIconKey: "bag",
  cta: "Shop Royal Collection",
  ctaLink: "#products",
  imageUrl: "",
};

export default function OfferBannerSection({
  banners: bannersProp,
  settings: settingsProp,
}) {
  const navigate = useNavigate();
  const { banners: ctxBanners, settings: ctxSettings } = useStore();
  const liveBanners = bannersProp ?? ctxBanners;
  const liveSettings = settingsProp ?? ctxSettings;

  const { days, hours, minutes, seconds } = useSaleCountdown();
  const [current, setCurrent] = useState(0);
  const [animDir, setAnimDir] = useState("in");
  const [transitioning, setTransitioning] = useState(false);
  const intervalRef = useRef(null);

  const slides = useMemo(() => {
    const active = Array.isArray(liveBanners)
      ? liveBanners
          .filter((b) => b && b.is_active !== false)
          .sort((a, b) => {
            const posA = String(a.position || "HERO").toUpperCase() === "HERO" ? 0 : 1;
            const posB = String(b.position || "HERO").toUpperCase() === "HERO" ? 0 : 1;
            if (posA !== posB) return posA - posB;
            return (a.display_order ?? 0) - (b.display_order ?? 0);
          })
      : [];

    if (active.length === 0) {
      return [FALLBACK_SLIDE];
    }

    return active.map((b, idx) => {
      const resolvedBg = b.image_url ? resolveImageUrl(b.image_url) : "";
      const posUpper = String(b.position || "HERO").toUpperCase();
      return {
        id: b.id || `banner-${idx}`,
        eyebrowIconKey: posUpper === "PROMO" ? "diamond" : "tag",
        eyebrow: posUpper === "PROMO" ? "Special Offer" : "Featured Collection",
        headline: b.title || "Karani Paridhan",
        sub: b.subtitle || "Authentic Indian Ethnic & Rajputi Wear",
        badge: posUpper === "PROMO" ? "DEAL" : "ROYAL",
        badgeLabel: posUpper === "PROMO" ? "OFFER" : "EDIT",
        accent: FALLBACK_GRADIENTS[idx % FALLBACK_GRADIENTS.length],
        orbColor1: "rgba(240,160,80,0.28)",
        orbColor2: "rgba(220,120,60,0.20)",
        tagIconKey: "medal",
        tag: posUpper === "PROMO" ? "Limited Offer" : "New Collection",
        ctaIconKey: "bag",
        cta: b.cta_text || "Shop Collection",
        ctaLink: b.cta_link || "#products",
        imageUrl: resolvedBg,
      };
    });
  }, [liveBanners]);

  useEffect(() => {
    if (current >= slides.length) {
      setCurrent(0);
    }
  }, [slides.length, current]);

  const tickerItems = useMemo(() => {
    const text = String(liveSettings?.announcement_text || "").trim();
    if (!text) return FALLBACK_TICKER_ITEMS;
    const parts = text
      .split(/[·|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const icons = ["tag", "truck", "diamond", "star", "award", "medal"];
    return (parts.length > 0 ? parts : [text]).map((part, idx) => ({
      iconKey: icons[idx % icons.length],
      text: part,
    }));
  }, [liveSettings?.announcement_text]);

  const goTo = useCallback(
    (nextIndex, dir = "left") => {
      if (transitioning || slides.length <= 1) return;
      setTransitioning(true);
      setAnimDir(dir === "left" ? "out-left" : "out-right");

      setTimeout(() => {
        setCurrent(nextIndex);
        setAnimDir("in");
        setTimeout(() => setTransitioning(false), 700);
      }, 500);
    },
    [transitioning, slides.length]
  );

  const next = useCallback(() => {
    if (slides.length <= 1) return;
    goTo((current + 1) % slides.length, "left");
  }, [current, goTo, slides.length]);

  const prev = useCallback(() => {
    if (slides.length <= 1) return;
    goTo((current - 1 + slides.length) % slides.length, "right");
  }, [current, goTo, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    intervalRef.current = setInterval(next, 7000);
    return () => clearInterval(intervalRef.current);
  }, [next, slides.length]);

  const pause = () => clearInterval(intervalRef.current);
  const resume = () => {
    if (slides.length <= 1) return;
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(next, 7000);
  };

  function handleBannerCta(ctaLink) {
    const target = String(ctaLink || "").trim();
    if (!target || target === "#products" || target === "/#products") {
      document
        .getElementById("products")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (target.startsWith("http://") || target.startsWith("https://")) {
      window.open(target, "_blank", "noopener,noreferrer");
      return;
    }
    if (target.startsWith("/#")) {
      navigate(target.slice(2) || "/");
      return;
    }
    if (target.startsWith("/")) {
      navigate(target);
      return;
    }
    document
      .getElementById("products")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const slide = slides[current] || slides[0];
  const showAnnouncement = liveSettings?.announcement_enabled !== false;
  const doubled = [...tickerItems, ...tickerItems, ...tickerItems];

  const safeSlideImg = sanitizeSafeHref(slide.imageUrl, { allowHash: false });
  const encodedBgUrl = safeSlideImg ? encodeURI(safeSlideImg).replace(/"/g, "%22") : "";
  const slideBackgroundStyle = encodedBgUrl
    ? {
        backgroundImage: `linear-gradient(110deg, rgba(60, 12, 24, 0.86) 0%, rgba(122, 28, 36, 0.72) 55%, rgba(45, 10, 18, 0.62) 100%), url("${encodedBgUrl}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : { background: slide.accent };

  return (
    <section
      className="obs-root"
      onMouseEnter={pause}
      onMouseLeave={resume}
      aria-label="Current Offers"
    >
      {showAnnouncement && (
        <div
          className="obs-ticker"
          aria-hidden={!liveSettings?.announcement_link}
          onClick={() => {
            if (liveSettings?.announcement_link) {
              handleBannerCta(liveSettings.announcement_link);
            }
          }}
          style={liveSettings?.announcement_link ? { cursor: "pointer" } : undefined}
        >
          <div className="obs-ticker__track">
            {doubled.map((item, i) => (
              <span key={i} className="obs-ticker__item">
                <span className="obs-ticker__icon">{ICON_MAP[item.iconKey]}</span>
                {item.text}
              </span>
            ))}
          </div>
        </div>
      )}

      <div
        className={`obs-slide obs-slide--${animDir}`}
        style={slideBackgroundStyle}
        key={slide.id}
      >
        <div className="obs-orb obs-orb-1" style={{ background: slide.orbColor1 }} />
        <div className="obs-orb obs-orb-2" style={{ background: slide.orbColor2 }} />
        <div className="obs-shimmer" aria-hidden="true" />
        {[...Array(6)].map((_, i) => (
          <span key={i} className={`obs-particle obs-particle--${i + 1}`} />
        ))}

        <div className="obs-slide__inner">
          <div className="obs-content">
            <div className="obs-tag">
              <span className="obs-tag__icon">{ICON_MAP[slide.tagIconKey]}</span>
              {slide.tag}
            </div>

            <p className="obs-eyebrow">
              <span className="obs-eyebrow__icon">
                {ICON_MAP[slide.eyebrowIconKey]}
              </span>
              {slide.eyebrow}
            </p>

            <h2 className="obs-headline serif">{slide.headline}</h2>
            <p className="obs-sub">{slide.sub}</p>

            <button
              type="button"
              className="obs-cta"
              onClick={() => handleBannerCta(slide.ctaLink)}
            >
              <span className="obs-cta__icon">{ICON_MAP[slide.ctaIconKey]}</span>
              {slide.cta}
            </button>
          </div>

          <div className="obs-badge-wrap">
            <div className="obs-badge">
              <span className="obs-badge__pct">{slide.badge}</span>
              <span className="obs-badge__off">{slide.badgeLabel}</span>
              <div className="obs-badge__ring obs-badge__ring-1" />
              <div className="obs-badge__ring obs-badge__ring-2" />
            </div>
          </div>

          <div className="obs-timer-wrap">
            <p className="obs-timer-label">
              <Clock
                size={12}
                style={{ marginRight: "5px", verticalAlign: "middle" }}
              />
              Sale Ends In
            </p>
            <div className="obs-timer">
              <div className="obs-timer-unit">
                <span className="obs-timer-num">{days}</span>
                <span className="obs-timer-sub">Days</span>
              </div>
              <span className="obs-timer-sep">:</span>
              <div className="obs-timer-unit">
                <span className="obs-timer-num">{hours}</span>
                <span className="obs-timer-sub">Hrs</span>
              </div>
              <span className="obs-timer-sep">:</span>
              <div className="obs-timer-unit">
                <span className="obs-timer-num">{minutes}</span>
                <span className="obs-timer-sub">Min</span>
              </div>
              <span className="obs-timer-sep">:</span>
              <div className="obs-timer-unit">
                <span className="obs-timer-num">{seconds}</span>
                <span className="obs-timer-sub">Sec</span>
              </div>
            </div>
            <p className="obs-timer-note">
              <Truck
                size={11}
                style={{ marginRight: "4px", verticalAlign: "middle" }}
              />
              Free delivery · Easy returns
            </p>
          </div>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              className="obs-arrow obs-arrow--prev"
              onClick={prev}
              aria-label="Previous offer"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="obs-arrow obs-arrow--next"
              onClick={next}
              aria-label="Next offer"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {slides.length > 1 && (
        <div className="obs-dots" role="tablist" aria-label="Offer slides">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === current}
              className={`obs-dot ${i === current ? "obs-dot--active" : ""}`}
              onClick={() => goTo(i, i > current ? "left" : "right")}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
