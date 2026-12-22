import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { formatCurrency, formatExchangeDate } from "../constants/giftOptions";
import { WorkshopStudyScene } from "../scenes/WorkshopStudyScene";
import { api, ApiError } from "../services/api";
import { getAdminToken, setAdminToken } from "../services/storage";
import type { RoomAdminResponse } from "../types/api";

export const AdminPage: React.FC = () => {
  const { roomCode = "" } = useParams();
  const [searchParams] = useSearchParams();
  const normalizedCode = roomCode.trim().toUpperCase();

  const urlToken = searchParams.get("token");
  const [adminToken, setTokenState] = useState<string>(
    () => urlToken || getAdminToken(normalizedCode) || ""
  );
  const [manualToken, setManualToken] = useState(adminToken);

  const [data, setData] = useState<RoomAdminResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(adminToken));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [giverId, setGiverId] = useState("");
  const [receiverId, setReceiverId] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);

  const loadAdmin = useCallback(
    async (tokenToUse: string) => {
      if (!tokenToUse) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const overview = await api.getRoomAdmin(normalizedCode, tokenToUse);
        setAdminToken(normalizedCode, tokenToUse);
        setTokenState(tokenToUse);
        setData(overview);
        if (overview.participants.length >= 2) {
          setGiverId((prev) => prev || overview.participants[0].id);
          setReceiverId((prev) => prev || overview.participants[1].id);
        }
      } catch (err) {
        setData(null);
        setError(err instanceof ApiError ? err.message : "Could not load organizer dashboard.");
      } finally {
        setLoading(false);
      }
    },
    [normalizedCode]
  );

  useEffect(() => {
    if (urlToken) {
      void loadAdmin(urlToken);
    } else if (adminToken) {
      void loadAdmin(adminToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedCode, urlToken]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !giverId || !receiverId) return;
    setError(null);
    setActionBusy(true);
    try {
      await api.manageExclusion(normalizedCode, adminToken, {
        giver_id: giverId,
        receiver_id: receiverId,
        action: "add",
      });
      await loadAdmin(adminToken);
      showNotice("Exclusion rule added.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add exclusion.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveExclusion = async (gId: string, rId: string) => {
    if (!adminToken) return;
    setError(null);
    setActionBusy(true);
    try {
      await api.manageExclusion(normalizedCode, adminToken, {
        giver_id: gId,
        receiver_id: rId,
        action: "remove",
      });
      await loadAdmin(adminToken);
      showNotice("Exclusion rule removed.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove exclusion.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetPin = async (participantId: string, name: string) => {
    if (!adminToken) return;
    setError(null);
    setActionBusy(true);
    try {
      await api.resetParticipantPin(normalizedCode, adminToken, participantId);
      await loadAdmin(adminToken);
      showNotice(`${name}'s PIN was reset. They can re-claim their spot now.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reset PIN.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRunDraw = async () => {
    if (!adminToken) return;
    setError(null);
    setActionBusy(true);
    try {
      await api.runDraw(normalizedCode, adminToken);
      await loadAdmin(adminToken);
      showNotice("Draw complete! Participants can now reveal their match.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not run draw.");
    } finally {
      setActionBusy(false);
    }
  };

  const copyRoomLink = async () => {
    const url = `${window.location.origin}/r/${normalizedCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedRoom(true);
      window.setTimeout(() => setCopiedRoom(false), 1800);
    } catch {
      // ignore
    }
  };

  const claimedCount = data ? data.participants.filter((p) => p.is_claimed).length : 0;
  const profileCount = data ? data.participants.filter((p) => p.has_profile).length : 0;

  return (
    <div className="scene-page">
      <WorkshopStudyScene />
      <AppHeader
        variant="night"
        right={
          <Link to={`/r/${normalizedCode}`} className="header-pill header-pill--night">
            Shared Room <ArrowRight size={13} />
          </Link>
        }
      />

      <main className="page-content">
        <div className="hero-heading" style={{ color: "#f6eddb" }}>
          <span className="eyebrow" style={{ color: "#f3c570" }}>
            <Shield size={14} /> Organizer Study • {normalizedCode}
          </span>
          <h1 className="display-title">{data ? data.name : "Admin Dashboard"}</h1>
          {data && (
            <p style={{ color: "rgba(246, 237, 219, 0.84)" }}>
              {formatCurrency(data.budget_cap, data.currency)} budget
              {data.exchange_date ? ` • ${formatExchangeDate(data.exchange_date)}` : ""} •{" "}
              {claimedCount}/{data.participants.length} claimed • {profileCount}/{data.participants.length} gift cards ready
            </p>
          )}
        </div>

        {loading ? (
          <section className="storybook-card" style={{ textAlign: "center", padding: "3rem 2rem" }}>
            <div className="flex-row" style={{ justifyContent: "center" }}>
              <span className="spinner" />
              <span>Unlocking organizer ledger...</span>
            </div>
          </section>
        ) : !data ? (
          <section className="storybook-card stack-md" style={{ maxWidth: "520px", margin: "0 auto", width: "100%" }}>
            <div style={{ textAlign: "center" }}>
              <span className="badge badge--burgundy">
                <KeyRound size={12} /> Organizer Access
              </span>
              <h2 className="display-title" style={{ fontSize: "1.9rem", marginTop: "0.4rem" }}>
                Enter Admin Token
              </h2>
            </div>

            {error && (
              <div className="alert alert--error" role="alert">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{error}</span>
              </div>
            )}

            <form
              className="stack-md"
              onSubmit={(e) => {
                e.preventDefault();
                void loadAdmin(manualToken.trim());
              }}
            >
              <input
                type="password"
                className="field-input"
                placeholder="Paste your secret admin_token"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-block">
                <Lock size={15} /> Open Dashboard
              </button>
            </form>
          </section>
        ) : (
          <div className="stack-lg">
            {/* Top Actions Bar */}
            <section className="storybook-card flex-between">
              <div className="flex-row">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={copyRoomLink}
                >
                  {copiedRoom ? <Check size={14} /> : <Copy size={14} />}
                  {copiedRoom ? "Room Link Copied" : "Copy Shared Room Link"}
                </button>
                <span className={`badge ${data.is_drawn ? "badge--forest" : "badge--amber"}`}>
                  {data.is_drawn ? "Draw Complete & Locked" : "Draw Not Run Yet"}
                </span>
              </div>

              {!data.is_drawn && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={actionBusy}
                  onClick={handleRunDraw}
                >
                  {actionBusy ? <span className="spinner" /> : <Sparkles size={16} />}
                  <span>Run Secret Santa Draw</span>
                </button>
              )}
            </section>

            {error && (
              <div className="alert alert--error" role="alert" style={{ background: "rgba(255, 240, 238, 0.96)" }}>
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="alert alert--success" role="status" style={{ background: "rgba(235, 247, 239, 0.96)" }}>
                <Check size={17} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>{notice}</span>
              </div>
            )}

            {/* Master Pairings (only after draw) */}
            {data.is_drawn && data.pairings && (
              <section className="storybook-card stack-md">
                <div className="flex-between">
                  <h2 className="display-title" style={{ fontSize: "1.85rem" }}>
                    Master Pairings Map
                  </h2>
                  <span className="badge badge--burgundy">
                    <Lock size={12} /> Organizer Eyes Only
                  </span>
                </div>
                <div className="admin-list">
                  {data.pairings.map((pair) => (
                    <div key={pair.giver_id} className="admin-row">
                      <div className="flex-row">
                        <strong>{pair.giver_name}</strong>
                        <ArrowRight size={14} style={{ color: "#7f2326" }} />
                        <strong>{pair.receiver_name}</strong>
                      </div>
                      <span className="badge badge--neutral" style={{ textTransform: "capitalize" }}>
                        {pair.gift_status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Participants & Exclusions Grid */}
            <div className="admin-grid">
              <section className="storybook-card stack-md">
                <h2 className="display-title" style={{ fontSize: "1.75rem" }}>
                  Participants
                </h2>
                <div className="admin-list">
                  {data.participants.map((p) => (
                    <div key={p.id} className="admin-row">
                      <div>
                        <div style={{ fontWeight: 700 }}>{p.name}</div>
                        <div className="flex-row" style={{ gap: "0.35rem", marginTop: "0.25rem" }}>
                          <span className={`badge ${p.is_claimed ? "badge--forest" : "badge--neutral"}`}>
                            {p.is_claimed ? "Claimed" : "Unclaimed"}
                          </span>
                          <span className={`badge ${p.has_profile ? "badge--amber" : "badge--neutral"}`}>
                            {p.has_profile ? "Card Filled" : "No Card Yet"}
                          </span>
                        </div>
                      </div>
                      {p.is_claimed && (
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          disabled={actionBusy}
                          onClick={() => handleResetPin(p.id, p.name)}
                          title={`Reset PIN for ${p.name}`}
                        >
                          <RotateCcw size={13} /> Reset PIN
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section className="storybook-card stack-md">
                <h2 className="display-title" style={{ fontSize: "1.75rem" }}>
                  Exclusion Rules
                </h2>
                <p className="field-hint" style={{ margin: 0 }}>
                  Prevent specific pairs from matching (e.g., partners or roommates). Self-matches
                  are always blocked automatically.
                </p>

                {!data.is_drawn && data.participants.length >= 2 && (
                  <form className="stack-sm" onSubmit={handleAddExclusion}>
                    <div className="field-row">
                      <select
                        aria-label="Giver"
                        className="field-select"
                        value={giverId}
                        onChange={(e) => setGiverId(e.target.value)}
                      >
                        {data.participants.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (gives)
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Receiver"
                        className="field-select"
                        value={receiverId}
                        onChange={(e) => setReceiverId(e.target.value)}
                      >
                        {data.participants.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (receives)
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="btn btn-forest btn-sm"
                      disabled={actionBusy || giverId === receiverId}
                    >
                      <Plus size={14} /> Add Exclusion
                    </button>
                  </form>
                )}

                {data.exclusions.length > 0 ? (
                  <div className="admin-list">
                    {data.exclusions.map((exc) => (
                      <div key={exc.id} className="admin-row">
                        <span style={{ fontSize: "0.9rem" }}>
                          <strong>{exc.giver_name}</strong> cannot gift{" "}
                          <strong>{exc.receiver_name}</strong>
                        </span>
                        {!data.is_drawn && (
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            disabled={actionBusy}
                            onClick={() => handleRemoveExclusion(exc.giver_id, exc.receiver_id)}
                            aria-label={`Remove exclusion ${exc.giver_name} to ${exc.receiver_name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="field-hint" style={{ margin: 0 }}>
                    No exclusions set yet.
                  </p>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
