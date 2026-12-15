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
      inputRefs.current[0].focus();
    }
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
      className="flex items-center justify-between gap-2 sm:gap-2.5"
      onPaste={handlePaste}
    >
      {digits.map((digit, index) => (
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
          className={`h-12 w-11 sm:h-13 sm:w-12 rounded-xl border text-center text-lg font-semibold tracking-wider transition-all focus:outline-none focus:ring-2 ${
            error
              ? "border-red-500 bg-red-50/50 text-red-700 focus:border-red-600 focus:ring-red-200"
              : "border-[#c49a3c]/45 bg-[#fffaf6] text-[#1a1015] focus:border-[#7b1c3a] focus:ring-[#7b1c3a]/20"
          } disabled:cursor-not-allowed disabled:opacity-60`}
        />
      ))}
    </div>
  );
}
