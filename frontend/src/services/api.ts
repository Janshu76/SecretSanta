import type {
  AuthTokenResponse,
  ClaimRequest,
  DrawResponse,
  ExclusionActionResponse,
  ExclusionRequest,
  LoginRequest,
  MatchResponse,
  ParticipantSelfSummary,
  ProfileUpdateRequest,
  ResetPinResponse,
  RoomAdminResponse,
  RoomCreateRequest,
  RoomCreateResponse,
  RoomPublicResponse,
} from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(
      "Could not reach the Secret Santa server. Check that the backend is running.",
      0
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // non-JSON response
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (data && typeof data === "object" && "detail" in data) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === "string") {
        message = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { msg?: string; loc?: (string | number)[] };
        const field = first.loc ? String(first.loc[first.loc.length - 1]) : "";
        message = field ? `${field}: ${first.msg ?? "Invalid value"}` : first.msg ?? message;
      }
    }
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const api = {
  health(): Promise<{ status: string }> {
    return request("/api/health");
  },

  createRoom(payload: RoomCreateRequest): Promise<RoomCreateResponse> {
    return request("/api/rooms", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getRoomPublic(roomCode: string): Promise<RoomPublicResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}`);
  },

  claimParticipant(roomCode: string, payload: ClaimRequest): Promise<AuthTokenResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/claim`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  loginParticipant(roomCode: string, payload: LoginRequest): Promise<AuthTokenResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/login`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getMyProfile(roomCode: string, token: string): Promise<ParticipantSelfSummary> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/me/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  updateMyProfile(
    roomCode: string,
    token: string,
    payload: ProfileUpdateRequest
  ): Promise<ParticipantSelfSummary> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/me/profile`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  getMyMatch(roomCode: string, token: string): Promise<MatchResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/me/match`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  getRoomAdmin(roomCode: string, adminToken: string): Promise<RoomAdminResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/admin`, {
      headers: { "X-Admin-Token": adminToken },
    });
  },

  manageExclusion(
    roomCode: string,
    adminToken: string,
    payload: ExclusionRequest
  ): Promise<ExclusionActionResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/exclusions`, {
      method: "POST",
      headers: { "X-Admin-Token": adminToken },
      body: JSON.stringify(payload),
    });
  },

  resetParticipantPin(
    roomCode: string,
    adminToken: string,
    participantId: string
  ): Promise<ResetPinResponse> {
    return request(
      `/api/rooms/${encodeURIComponent(roomCode)}/participants/${encodeURIComponent(participantId)}/reset-pin`,
      {
        method: "POST",
        headers: { "X-Admin-Token": adminToken },
      }
    );
  },

  runDraw(roomCode: string, adminToken: string): Promise<DrawResponse> {
    return request(`/api/rooms/${encodeURIComponent(roomCode)}/draw`, {
      method: "POST",
      headers: { "X-Admin-Token": adminToken },
    });
  },
};
