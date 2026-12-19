import { useEffect, useRef } from "react";

export default function OtpInput({
  value = "",
  onChange,
  length = 6,
  disabled = false,
  error = false,
  autoFocus = true,
}) {
  const inputRefs = useRef([]);

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoFocus]);

  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  const updateDigit = (index, digit) => {
    const next = [...digits];
    next[index] = digit;
    onChange(next.join(""));
  };

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      updateDigit(index, "");
      return;
    }

    if (raw.length > 1) {
      const pasted = raw.slice(0, length).split("");
      const next = [...digits];
      for (let i = 0; i < pasted.length && index + i < length; i += 1) {
        next[index + i] = pasted[i];
      }
      onChange(next.join(""));
      const nextFocus = Math.min(index + pasted.length, length - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    updateDigit(index, raw);
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        e.preventDefault();
        updateDigit(index, "");
      } else if (index > 0) {
        e.preventDefault();
        updateDigit(index - 1, "");
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div
      className="flex w-full items-center justify-between gap-1.5 sm:gap-2.5"
      onPaste={handlePaste}
      role="group"
      aria-label={`${length}-digit verification code`}
    >
      {digits.map((digit, index) => {
        const isFilled = Boolean(digit);
        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            value={digit}
            disabled={disabled}
            aria-label={`OTP digit ${index + 1}`}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onFocus={(e) => e.target.select()}
            className={`h-12 min-w-0 flex-1 max-w-[3.2rem] rounded-xl border text-center text-lg font-bold tracking-wider shadow-xs transition-all duration-150 focus:outline-none focus:ring-4 sm:h-[3.35rem] ${
              error
                ? "border-red-400 bg-red-50/70 text-red-700 focus:border-red-500 focus:ring-red-100"
                : isFilled
                  ? "border-[#C49A3C] bg-[#FFFBF2] text-[#1F1418] focus:border-[#7A1C24] focus:ring-[#7A1C24]/12"
                  : "border-[#E2D6C8] bg-white text-[#1F1418] hover:border-[#C49A3C]/70 focus:border-[#7A1C24] focus:ring-[#7A1C24]/12"
            } disabled:cursor-not-allowed disabled:bg-stone-100 disabled:opacity-60`}
          />
        );
      })}
    </div>
  );
}
