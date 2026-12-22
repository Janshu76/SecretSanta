import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Share2,
  Sparkles,
  Ticket,
} from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { CURRENCIES, formatCurrency } from "../constants/giftOptions";
import { VintageScrapbookScene } from "../scenes/VintageScrapbookScene";
import { api, ApiError } from "../services/api";
import { setAdminToken } from "../services/storage";
import type { RoomCreateResponse } from "../types/api";

export const CreateRoomPage: React.FC = () => {
  const [name, setName] = useState("");
  const [budgetCap, setBudgetCap] = useState("500");
  const [currency, setCurrency] = useState("INR");
  const [exchangeDate, setExchangeDate] = useState("");
  const [namesText, setNamesText] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<RoomCreateResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<"room" | "admin" | null>(null);

  const parsedNames = namesText
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please give your Secret Santa room a name.");
      return;
    }

    const numericBudget = Number(budgetCap);
    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
      setError("Please enter a valid positive budget cap.");
      return;
    }

    if (parsedNames.length < 2) {
      setError("Please enter at least 2 participant names (one per line or comma-separated).");
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.createRoom({
        name: name.trim(),
        budget_cap: numericBudget,
        currency,
        exchange_date: exchangeDate || null,
        participant_names: parsedNames,
      });
      setAdminToken(result.room_code, result.admin_token);
      setCreated(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create room.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = async (text: string, key: "room" | "admin") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback not strictly needed; user can still select text
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const roomUrl = created ? `${origin}/r/${created.room_code}` : "";
  const adminUrl = created
    ? `${origin}/r/${created.room_code}/admin?token=${encodeURIComponent(created.admin_token)}`
    : "";

  return (
    <div className="scene-page">
      <VintageScrapbookScene />
      <AppHeader variant="warm" />

      <main className="page-content page-content--narrow">
        <div className="hero-heading" style={{ color: "#fbf2df" }}>
          <span className="eyebrow" style={{ color: "#f3cb7a" }}>
            <Ticket size={14} /> Anti-Bad-Gift Edition
          </span>
          <h1 className="display-title">A Thoughtful Secret Santa</h1>
          <p style={{ color: "rgba(251, 242, 223, 0.88)" }}>
            No sign-ups, no emails, no generic mugs. Create a private room in under two minutes
            and let everyone claim their spot with a 4-digit PIN.
          </p>
        </div>

        {!created ? (
          <section className="storybook-card storybook-card--ticket">
            <form className="stack-md" onSubmit={handleSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="room-name">
                  Room Name
                </label>
                <input
                  id="room-name"
                  type="text"
                  className="field-input"
                  placeholder="e.g., Design Team Winter Swap"
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field-row">
                <div className="field-group">
                  <label className="field-label" htmlFor="budget-cap">
                    Budget Cap
                  </label>
                  <div className="field-row--budget">
                    <input
                      id="budget-cap"
                      type="number"
                      min="1"
                      step="any"
                      className="field-input"
                      placeholder="500"
                      value={budgetCap}
                      onChange={(e) => setBudgetCap(e.target.value)}
                      required
                    />
                    <select
                      aria-label="Currency"
                      className="field-select"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="exchange-date">
                    Exchange Date <span className="field-hint">Optional</span>
                  </label>
                  <input
                    id="exchange-date"
                    type="date"
                    className="field-input"
                    value={exchangeDate}
                    onChange={(e) => setExchangeDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <div className="field-label">
                  <label htmlFor="participants">Participants</label>
                  <span className="field-hint">
                    {parsedNames.length} {parsedNames.length === 1 ? "person" : "people"}
                  </span>
                </div>
                <textarea
                  id="participants"
                  className="field-textarea"
                  placeholder={"Enter one name per line (or comma-separated)\nAarav\nMeera\nKabir\nDiya"}
                  value={namesText}
                  onChange={(e) => setNamesText(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="alert alert--error" role="alert">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? <span className="spinner" /> : <Sparkles size={17} />}
                <span>{submitting ? "Creating your room..." : "Create Secret Santa Room"}</span>
              </button>
            </form>
          </section>
        ) : (
          <section className="storybook-card storybook-card--ticket stack-lg">
            <div style={{ textAlign: "center" }}>
              <span className="badge badge--forest" style={{ marginBottom: "0.7rem" }}>
                <Check size={13} /> Room Ready • Code {created.room_code}
              </span>
              <h2 className="display-title" style={{ fontSize: "2.2rem" }}>
                {created.name}
              </h2>
              <p className="field-hint" style={{ fontSize: "0.9rem", marginTop: "0.35rem" }}>
                {created.participant_count} participants • Budget{" "}
                {formatCurrency(created.budget_cap, created.currency)}
              </p>
            </div>

            <hr className="ticket-divider" style={{ margin: 0 }} />

            <div className="stack-sm">
              <div className="field-label">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <Share2 size={15} /> Shared Room Link (send to everyone)
                </span>
              </div>
              <div className="copy-box">
                <span className="copy-box__text">{roomUrl}</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => copyText(roomUrl, "room")}
                >
                  {copiedKey === "room" ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === "room" ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="stack-sm">
              <div className="field-label">
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", color: "#6e171a" }}>
                  <KeyRound size={15} /> Secret Organizer Link (keep private!)
                </span>
              </div>
              <div className="copy-box" style={{ borderColor: "rgba(127, 35, 38, 0.35)" }}>
                <span className="copy-box__text">{adminUrl}</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => copyText(adminUrl, "admin")}
                >
                  {copiedKey === "admin" ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === "admin" ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="field-hint" style={{ margin: 0 }}>
                Bookmark your organizer link now — only this secret link can manage exclusions,
                reset PINs, trigger the draw, and view all pairings.
              </p>
            </div>

            <div className="field-row">
              <Link to={`/r/${created.room_code}/admin?token=${encodeURIComponent(created.admin_token)}`} className="btn btn-primary btn-block">
                Open Admin Dashboard <ArrowRight size={16} />
              </Link>
              <Link to={`/r/${created.room_code}`} className="btn btn-forest btn-block">
                Visit Shared Room <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
