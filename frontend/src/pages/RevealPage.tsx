import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Check,
  Gift,
  Sparkles,
  Wallet,
} from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { formatCurrency, GIFT_STATUS_OPTIONS } from "../constants/giftOptions";
import { TwilightSquareScene } from "../scenes/TwilightSquareScene";
import { api, ApiError } from "../services/api";
import { getParticipantToken } from "../services/storage";
import type {
  GiftStatus,
  MatchResponse,
  ParticipantSelfSummary,
} from "../types/api";

export const RevealPage: React.FC = () => {
  const { roomCode = "" } = useParams();
  const normalizedCode = roomCode.trim().toUpperCase();

  const [match, setMatch] = useState<MatchResponse | null>(null);
  const [profile, setProfile] = useState<ParticipantSelfSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusSaved, setStatusSaved] = useState(false);

  const token = getParticipantToken(normalizedCode);

  useEffect(() => {
    const load = async () => {
      if (!token) {
        setError("Please sign in with your name and 4-digit PIN first to view your private match.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const [matchData, selfData] = await Promise.all([
          api.getMyMatch(normalizedCode, token),
          api.getMyProfile(normalizedCode, token),
        ]);
        setMatch(matchData);
        setProfile(selfData);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not load your match right now."
        );
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [normalizedCode, token]);

  const handleStatusChange = async (nextStatus: GiftStatus) => {
    if (!token || !profile || nextStatus === profile.gift_status) return;
    setStatusSaving(true);
    setStatusSaved(false);
    try {
      const updated = await api.updateMyProfile(normalizedCode, token, {
        vibe_tags: profile.vibe_tags,
        hard_nos: profile.hard_nos,
        one_liner: profile.one_liner,
        gift_status: nextStatus,
      });
      setProfile(updated);
      setStatusSaved(true);
      window.setTimeout(() => setStatusSaved(false), 1800);
    } catch {
      // keep previous state cleanly
    } finally {
      setStatusSaving(false);
    }
  };

  return (
    <div className="scene-page">
      <TwilightSquareScene />
      <AppHeader
        variant="twilight"
        right={
          <Link to={`/r/${normalizedCode}`} className="header-pill header-pill--night">
            <ArrowLeft size={13} /> My Gift Card
          </Link>
        }
      />

      <main className="page-content page-content--narrow">
        <div className="hero-heading" style={{ color: "#fbf4ea" }}>
          <span className="eyebrow" style={{ color: "#ffe1a6" }}>
            <Sparkles size={14} /> Private Reveal • {normalizedCode}
          </span>
          <h1 className="display-title">Your Secret Santa Match</h1>
        </div>

        {loading ? (
          <section className="storybook-card storybook-card--reveal" style={{ textAlign: "center", padding: "3rem 2rem" }}>
            <div className="flex-row" style={{ justifyContent: "center" }}>
              <span className="spinner" />
              <span>Unwrapping your assignment...</span>
            </div>
          </section>
        ) : error || !match ? (
          <section className="storybook-card storybook-card--reveal stack-md">
            <div className="alert alert--info" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{error ?? "Match unavailable."}</span>
            </div>
            <Link to={`/r/${normalizedCode}`} className="btn btn-primary btn-block">
              <ArrowLeft size={16} /> Back to Room
            </Link>
          </section>
        ) : (
          <section className="storybook-card storybook-card--reveal stack-lg">
            {/* Recipient Banner */}
            <div className="reveal-recipient">
              <span className="eyebrow" style={{ color: "#7f2326", marginBottom: "0.35rem" }}>
                <Gift size={14} /> You are gifting to
              </span>
              <h2 className="display-title" style={{ fontSize: "clamp(2.3rem, 6vw, 3.2rem)", color: "#2b1f1a" }}>
                {match.name}
              </h2>
              <div style={{ marginTop: "0.75rem" }}>
                <span className="badge badge--amber">
                  <Wallet size={13} /> Budget Cap: {formatCurrency(match.budget_cap, match.currency)}
                </span>
              </div>
            </div>

            {/* Vibe Tags */}
            <div className="reveal-section">
              <span className="field-label">Vibe Tags</span>
              {match.vibe_tags.length > 0 ? (
                <div className="chip-grid">
                  {match.vibe_tags.map((tag) => (
                    <span key={tag} className="badge badge--forest" style={{ fontSize: "0.85rem", padding: "0.42rem 0.9rem" }}>
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="field-hint" style={{ margin: 0 }}>
                  They haven&apos;t picked vibe tags yet — check back soon!
                </p>
              )}
            </div>

            {/* Hard No's */}
            <div className="reveal-section">
              <span className="field-label" style={{ color: "#6e171a" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <Ban size={15} /> Hard No&apos;s (Please Avoid)
                </span>
              </span>
              {match.hard_nos.length > 0 ? (
                <div className="chip-grid">
                  {match.hard_nos.map((item) => (
                    <span key={item} className="badge badge--burgundy" style={{ fontSize: "0.85rem", padding: "0.42rem 0.9rem" }}>
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="field-hint" style={{ margin: 0 }}>
                  No hard exclusions listed.
                </p>
              )}
            </div>

            {/* One-Liner */}
            <div className="reveal-section">
              <span className="field-label">Their One-Liner</span>
              {match.one_liner ? (
                <blockquote className="reveal-quote">&ldquo;{match.one_liner}&rdquo;</blockquote>
              ) : (
                <p className="field-hint" style={{ margin: 0 }}>
                  No one-liner added yet.
                </p>
              )}
            </div>

            <hr className="ticket-divider" style={{ margin: 0 }} />

            {/* Lightweight Gift Status Tracker */}
            {profile && (
              <div className="stack-sm">
                <div className="field-label">
                  <span>Your Gift Progress</span>
                  {statusSaved && (
                    <span className="badge badge--forest">
                      <Check size={12} /> Saved
                    </span>
                  )}
                </div>
                <div className="status-grid">
                  {GIFT_STATUS_OPTIONS.map((opt) => {
                    const active = profile.gift_status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={statusSaving}
                        className={`status-btn ${active ? "status-btn--active" : ""}`}
                        onClick={() => handleStatusChange(opt.value)}
                      >
                        <span className="status-btn__label">{opt.label}</span>
                        <span className="status-btn__caption">{opt.caption}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="field-hint" style={{ margin: "0.2rem 0 0" }}>
                  Private note for you &amp; the organizer dashboard — {match.name} cannot see this.
                </p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
