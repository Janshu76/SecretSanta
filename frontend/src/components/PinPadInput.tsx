import React, { useRef } from "react";

interface PinPadInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  label?: string;
}

export const PinPadInput: React.FC<PinPadInputProps> = ({
  value,
  onChange,
  disabled = false,
  label = "4-digit PIN",
}) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = [0, 1, 2, 3].map((i) => value[i] ?? "");

  const updateDigit = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = digits.slice();
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    // Handle paste of multiple digits
    if (clean.length > 1) {
      const pasted = clean.slice(0, 4);
      onChange(pasted);
      const focusIdx = Math.min(3, pasted.length - 1);
      refs.current[focusIdx]?.focus();
      return;
    }

    const next = digits.slice();
    next[index] = clean;
    onChange(next.join(""));
    if (index < 3) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="pin-boxes" role="group" aria-label={label}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          className="pin-box"
          value={digit}
          disabled={disabled}
          aria-label={`PIN digit ${i + 1}`}
          onChange={(e) => updateDigit(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.currentTarget.select()}
        />
      ))}
    </div>
  );
};
