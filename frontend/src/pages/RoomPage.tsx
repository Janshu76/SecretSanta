import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Gift,
  Lock,
  LogOut,
  Sparkles,
  UserCheck,
  Wallet,
} from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { GiftCardForm } from "../components/GiftCardForm";
import { PinPadInput } from "../components/PinPadInput";
import { formatCurrency, formatExchangeDate } from "../constants/giftOptions";
import { WinterStreetScene } from "../scenes/WinterStreetScene";
import { api, ApiError } from "../services/api";
import {
  clearParticipantToken,
  getParticipantToken,
  setParticipantToken,
} from "../services/storage";
import type {
  ParticipantPublic,
  ParticipantSelfSummary,
  ProfileUpdateRequest,
  RoomPublicResponse,
} from "../types/api";

export const RoomPage: React.FC = () => {
  const { roomCode = "" } = useParams();
  const normalizedCode = roomCode.trim().toUpperCase();

  const [room, setRoom] = useState<RoomPublicResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selected, setSelected] = useState<ParticipantPublic | null>(null);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [token, setToken] = useState<string | null>(() => getParticipantToken(normalizedCode));
  const [profile, setProfile] = useState<ParticipantSelfSummary | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const fetchRoomAndSession = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const publicRoom = await api.getRoomPublic(normalizedCode);
      setRoom(publicRoom);

      const savedToken = getParticipantToken(normalizedCode);
      if (savedToken) {
        try {
          const me = await api.getMyProfile(normalizedCode, savedToken);
          setToken(savedToken);
          setProfile(me);
        } catch {
          clearParticipantToken(normalizedCode);
          setToken(null);
          setProfile(null);
        }
      }
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Could not load this room.");
    } finally {
      setLoading(false);
    }
  }, [normalizedCode]);

  useEffect(() => {
    void fetchRoomAndSession();
  }, [fetchRoomAndSession]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (pin.length !== 4) {
      setAuthError("Please enter a 4-digit PIN.");
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    try {
      const payload = { participant_id: selected.id, pin };
      const auth = selected.is_claimed
        ? await api.loginParticipant(normalizedCode, payload)
        : await api.claimParticipant(normalizedCode, payload);

      setParticipantToken(normalizedCode, auth.access_token);
      setToken(auth.access_token);
      setProfile(auth.participant);
      setSelected(null);
      setPin("");

      // Update local claimed badge
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              participants: prev.participants.map((p) =>
                p.id === auth.participant.id ? { ...p, is_claimed: true } : p
              ),
            }
          : prev
      );
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (payload: ProfileUpdateRequest) => {
    if (!token) return;
    setSavingProfile(true);
    setSavedMessage(null);
    try {
      const updated = await api.updateMyProfile(normalizedCode, token, payload);
      setProfile(updated);
      setSavedMessage("Your 30-second gift card is saved! Only your Secret Santa will see it.");
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSwitchUser = () => {
    clearParticipantToken(normalizedCode);
    setToken(null);
    setProfile(null);
    setSelected(null);
    setPin("");
    setSavedMessage(null);
    setAuthError(null);
  };

  const formattedDate = room ? formatExchangeDate(room.exchange_date) : null;

  return (
    <div className="scene-page">
      <WinterStreetScene />
      <AppHeader
        variant="night"
        right={
          profile && (
            <button
              type="button"
              className="header-pill header-pill--night"
              onClick={handleSwitchUser}
            >
              <LogOut size={13} /> Switch Name
            </button>
          )
        }
      />

      <main className="page-content page-content--narrow">
        {loading ? (
          <section className="storybook-card storybook-card--glass" style={{ textAlign: "center", padding: "3rem 2rem" }}>
            <div className="flex-row" style={{ justifyContent: "center" }}>
              <span className="spinner" />
              <span>Walking down the winter street...</span>
            </div>
          </section>
        ) : loadError || !room ? (
          <section className="storybook-card storybook-card--glass stack-md">
            <div className="alert alert--error" role="alert">
              <AlertCircle size={18} />
              <span>{loadError ?? "Room not found."}</span>
            </div>
            <Link to="/" className="btn btn-primary btn-block">
              Create a New Room
            </Link>
          </section>
        ) : (
          <>
            <div className="hero-heading" style={{ color: "#faf1e0" }}>
              <span className="eyebrow" style={{ color: "#f6cc7e" }}>
                Room {room.room_code}
              </span>
              <h1 className="display-title">{room.name}</h1>
              <div className="flex-row" style={{ justifyContent: "center", marginTop: "0.75rem" }}>
                <span className="badge" style={{ background: "rgba(18, 30, 52, 0.72)", color: "#ffe3a8", border: "1px solid rgba(255, 224, 165, 0.3)" }}>
                  <Wallet size={13} /> Budget: {formatCurrency(room.budget_cap, room.currency)}
                </span>
                {formattedDate && (
                  <span className="badge" style={{ background: "rgba(18, 30, 52, 0.72)", color: "#e5ecf8", border: "1px solid rgba(215, 228, 250, 0.25)" }}>
                    <Calendar size={13} /> {formattedDate}
                  </span>
                )}
              </div>
            </div>

            {profile ? (
              <section className="storybook-card storybook-card--glass stack-lg">
                <div className="flex-between">
                  <div>
                    <span className="badge badge--forest">
                      <UserCheck size={13} /> Signed in as {profile.name}
                    </span>
                    <h2 className="display-title" style={{ fontSize: "1.9rem", marginTop: "0.45rem" }}>
                      Your 30-Second Gift Card
                    </h2>
                  </div>

                  {room.is_drawn ? (
                    <Link to={`/r/${room.room_code}/reveal`} className="btn btn-primary">
                      <Gift size={16} /> Reveal My Match
                    </Link>
                  ) : (
                    <span className="badge badge--amber">
                      <Sparkles size={13} /> Waiting for draw
                    </span>
                  )}
                </div>

                {room.is_drawn && (
                  <div className="alert alert--info">
                    <Sparkles size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                    <span>
                      The Secret Santa draw is live! Tap <strong>Reveal My Match</strong> above to
                      meet the person you&apos;re gifting to.
                    </span>
                  </div>
                )}

                <GiftCardForm
                  initial={profile}
                  onSave={handleSaveProfile}
                  saving={savingProfile}
                  savedMessage={savedMessage}
                />
              </section>
            ) : selected ? (
              <section className="storybook-card storybook-card--glass stack-md">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ alignSelf: "flex-start" }}
                  onClick={() => {
                    setSelected(null);
                    setPin("");
                    setAuthError(null);
                  }}
                >
                  <ArrowLeft size={14} /> Back to names
                </button>

                <div style={{ textAlign: "center" }}>
                  <span className={`badge ${selected.is_claimed ? "badge--forest" : "badge--amber"}`}>
                    <Lock size={12} /> {selected.is_claimed ? "Welcome Back" : "Claim Your Spot"}
                  </span>
                  <h2 className="display-title" style={{ fontSize: "2.1rem", marginTop: "0.4rem" }}>
                    {selected.name}
                  </h2>
                  <p className="field-hint" style={{ fontSize: "0.88rem", marginTop: "0.25rem" }}>
                    {selected.is_claimed
                      ? "Enter your 4-digit PIN to open your gift card or view your match."
                      : "Set a personal 4-digit PIN to lock your spot. No email or account needed."}
                  </p>
                </div>

                <form className="stack-md" onSubmit={handleAuthSubmit}>
                  <PinPadInput value={pin} onChange={setPin} disabled={authBusy} />

                  {authError && (
                    <div className="alert alert--error" role="alert">
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                      <span>{authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={authBusy || pin.length !== 4}
                  >
                    {authBusy ? <span className="spinner" /> : <Lock size={16} />}
                    <span>
                      {selected.is_claimed ? "Unlock My Card" : "Set PIN & Claim My Name"}
                    </span>
                  </button>
                </form>
              </section>
            ) : (
              <section className="storybook-card storybook-card--glass stack-md">
                <div className="flex-between">
                  <div>
                    <h2 className="display-title" style={{ fontSize: "1.85rem" }}>
                      Tap Your Name
                    </h2>
                    <p className="field-hint" style={{ margin: "0.2rem 0 0" }}>
                      Claim your spot with a 4-digit PIN to fill your gift card
                      {room.is_drawn ? " and reveal your Secret Santa match." : "."}
                    </p>
                  </div>
                  {room.is_drawn && (
                    <span className="badge badge--forest">
                      <Gift size={13} /> Draw Complete
                    </span>
                  )}
                </div>

                <div className="name-grid">
                  {room.participants.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`name-tile ${p.is_claimed ? "name-tile--claimed" : ""}`}
                      onClick={() => {
                        setSelected(p);
                        setPin("");
                        setAuthError(null);
                      }}
                    >
                      <span className="name-tile__name">{p.name}</span>
                      <span
                        className="name-tile__status"
                        style={{ color: p.is_claimed ? "#203d2e" : "#7f2326" }}
                      >
                        {p.is_claimed ? (
                          <>
                            <Lock size={12} /> Claimed • Enter PIN
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} /> Tap to claim
                          </>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
