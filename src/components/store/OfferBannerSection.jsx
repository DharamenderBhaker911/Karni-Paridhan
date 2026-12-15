import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiAward,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiGift,
  FiStar,
  FiTag,
  FiTruck,
} from "react-icons/fi";
import { MdDiamond } from "react-icons/md";
import { RiMedalLine, RiShoppingBag3Line } from "react-icons/ri";
import { OFFER_SLIDES, OFFER_TICKER_ITEMS } from "../../data/mockStoreData";
import { useSaleCountdown } from "../../hooks/useSaleCountdown";

const ICON_MAP = {
  tag: <FiTag size={13} />,
  diamond: <MdDiamond size={13} />,
  truck: <FiTruck size={13} />,
  star: <FiStar size={12} />,
  clock: <FiClock size={12} />,
  gift: <FiGift size={15} />,
  award: <FiAward size={12} />,
  medal: <RiMedalLine size={12} />,
  bag: <RiShoppingBag3Line size={15} />,
};

export default function OfferBannerSection() {
  const { days, hours, minutes, seconds, isExpired } = useSaleCountdown();
  const [current, setCurrent] = useState(0);
  const [animDir, setAnimDir] = useState("in");
  const [transitioning, setTransitioning] = useState(false);
  const intervalRef = useRef(null);

  const goTo = useCallback(
    (nextIndex, dir = "left") => {
      if (transitioning) return;
      setTransitioning(true);
      setAnimDir(dir === "left" ? "out-left" : "out-right");

      setTimeout(() => {
        setCurrent(nextIndex);
        setAnimDir("in");
        setTimeout(() => setTransitioning(false), 700);
      }, 500);
    },
    [transitioning]
  );

  const next = useCallback(() => {
    goTo((current + 1) % OFFER_SLIDES.length, "left");
  }, [current, goTo]);

  const prev = useCallback(() => {
    goTo((current - 1 + OFFER_SLIDES.length) % OFFER_SLIDES.length, "right");
  }, [current, goTo]);

  useEffect(() => {
    intervalRef.current = setInterval(next, 7000);
    return () => clearInterval(intervalRef.current);
  }, [next]);

  const pause = () => clearInterval(intervalRef.current);
  const resume = () => {
    intervalRef.current = setInterval(next, 7000);
  };

  if (isExpired) return null;

  const slide = OFFER_SLIDES[current];
  const doubled = [...OFFER_TICKER_ITEMS, ...OFFER_TICKER_ITEMS];

  return (
    <section
      className="obs-root"
      onMouseEnter={pause}
      onMouseLeave={resume}
      aria-label="Current Offers"
    >
      <div className="obs-ticker" aria-hidden="true">
        <div className="obs-ticker__track">
          {doubled.map((item, i) => (
            <span key={i} className="obs-ticker__item">
              <span className="obs-ticker__icon">{ICON_MAP[item.iconKey]}</span>
              {item.text}
            </span>
          ))}
        </div>
      </div>

      <div
        className={`obs-slide obs-slide--${animDir}`}
        style={{ background: slide.accent }}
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
              onClick={() => {
                document
                  .getElementById("products")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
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
              <FiClock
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
              <FiTruck
                size={11}
                style={{ marginRight: "4px", verticalAlign: "middle" }}
              />
              Free delivery · Easy returns
            </p>
          </div>
        </div>

        <button
          type="button"
          className="obs-arrow obs-arrow--prev"
          onClick={prev}
          aria-label="Previous offer"
        >
          <FiChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="obs-arrow obs-arrow--next"
          onClick={next}
          aria-label="Next offer"
        >
          <FiChevronRight size={20} />
        </button>
      </div>

      <div className="obs-dots" role="tablist" aria-label="Offer slides">
        {OFFER_SLIDES.map((s, i) => (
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
    </section>
  );
}
