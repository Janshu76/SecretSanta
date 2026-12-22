import React, { useMemo, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { HARD_NO_PRESETS, VIBE_TAGS } from "../constants/giftOptions";
import type { ParticipantSelfSummary, ProfileUpdateRequest } from "../types/api";

interface GiftCardFormProps {
  initial: ParticipantSelfSummary;
  onSave: (payload: ProfileUpdateRequest) => Promise<void>;
  saving: boolean;
  savedMessage: string | null;
}

const ALLERGY_PREFIX = "Allergy: ";

export const GiftCardForm: React.FC<GiftCardFormProps> = ({
  initial,
  onSave,
  saving,
  savedMessage,
}) => {
  const initialHardNoPresetSet = useMemo(() => new Set<string>(HARD_NO_PRESETS), []);

  const [vibeTags, setVibeTags] = useState<string[]>(initial.vibe_tags.slice(0, 3));
  const [selectedHardNos, setSelectedHardNos] = useState<string[]>(() =>
    initial.hard_nos.filter((item) => initialHardNoPresetSet.has(item))
  );
  const [allergyNote, setAllergyNote] = useState<string>(() => {
    const found = initial.hard_nos.find(
      (item) => !initialHardNoPresetSet.has(item)
    );
    if (!found) return "";
    return found.startsWith(ALLERGY_PREFIX) ? found.slice(ALLERGY_PREFIX.length) : found;
  });
  const [oneLiner, setOneLiner] = useState<string>(initial.one_liner ?? "");

  const toggleVibe = (tag: string) => {
    setVibeTags((prev) => {
      if (prev.includes(tag)) return prev.filter((t) => t !== tag);
      if (prev.length >= 3) return prev;
      return [...prev, tag];
    });
  };

  const toggleHardNo = (item: string) => {
    setSelectedHardNos((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hardNos = [...selectedHardNos];
    const cleanAllergy = allergyNote.trim();
    if (cleanAllergy) {
      hardNos.push(
        cleanAllergy.toLowerCase().startsWith("allergy")
          ? cleanAllergy
          : `${ALLERGY_PREFIX}${cleanAllergy}`
      );
    }

    await onSave({
      vibe_tags: vibeTags,
      hard_nos: hardNos,
      one_liner: oneLiner.trim() || null,
      gift_status: initial.gift_status,
    });
  };

  return (
    <form className="stack-lg" onSubmit={handleSubmit}>
      {/* 1. Vibe Tags */}
      <div className="field-group">
        <div className="field-label">
          <span>1. Pick up to 3 Vibe Tags</span>
          <span className="field-hint">{vibeTags.length} / 3 selected</span>
        </div>
        <div className="chip-grid">
          {VIBE_TAGS.map((tag) => {
            const active = vibeTags.includes(tag);
            const disabled = !active && vibeTags.length >= 3;
            return (
              <button
                key={tag}
                type="button"
                className={`chip ${active ? "chip--vibe-active" : ""}`}
                disabled={disabled}
                onClick={() => toggleVibe(tag)}
              >
                {active && <Check size={13} />}
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Hard No's */}
      <div className="field-group">
        <div className="field-label">
          <span>2. Hard No&apos;s (Anti-Wishlist)</span>
          <span className="field-hint">Save your Santa from bad gifts</span>
        </div>
        <div className="chip-grid">
          {HARD_NO_PRESETS.map((item) => {
            const active = selectedHardNos.includes(item);
            return (
              <button
                key={item}
                type="button"
                className={`chip ${active ? "chip--no-active" : ""}`}
                onClick={() => toggleHardNo(item)}
              >
                {active && <Check size={13} />}
                {item}
              </button>
            );
          })}
        </div>
        <input
          type="text"
          className="field-input"
          placeholder="Optional allergy or avoid note (e.g., peanuts, lavender)"
          maxLength={65}
          value={allergyNote}
          onChange={(e) => setAllergyNote(e.target.value)}
          style={{ marginTop: "0.35rem" }}
        />
      </div>

      {/* 3. One-Liner */}
      <div className="field-group">
        <div className="field-label">
          <label htmlFor="one-liner">3. One-Liner (Optional)</label>
          <span className="field-hint">{oneLiner.length} / 100</span>
        </div>
        <input
          id="one-liner"
          type="text"
          className="field-input"
          placeholder="One thing I've been wanting or obsessed with lately..."
          maxLength={100}
          value={oneLiner}
          onChange={(e) => setOneLiner(e.target.value)}
        />
      </div>

      {savedMessage && (
        <div className="alert alert--success" role="status">
          <Check size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{savedMessage}</span>
        </div>
      )}

      <button type="submit" className="btn btn-forest btn-block" disabled={saving}>
        {saving ? <span className="spinner" /> : <Sparkles size={16} />}
        <span>{saving ? "Saving gift card..." : "Save My 30s Gift Card"}</span>
      </button>
    </form>
  );
};
