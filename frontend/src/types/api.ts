export type GiftStatus = "pending" | "browsing" | "ordered" | "wrapped";

export interface RoomCreateRequest {
  name: string;
  budget_cap: number;
  currency: string;
  exchange_date: string | null;
  participant_names: string[];
}

export interface RoomCreateResponse {
  id: string;
  room_code: string;
  name: string;
  budget_cap: number;
  currency: string;
  exchange_date: string | null;
  is_drawn: boolean;
  admin_token: string;
  participant_count: number;
  created_at: string;
}

export interface ParticipantPublic {
  id: string;
  name: string;
  is_claimed: boolean;
}

export interface RoomPublicResponse {
  room_code: string;
  name: string;
  budget_cap: number;
  currency: string;
  exchange_date: string | null;
  is_drawn: boolean;
  participants: ParticipantPublic[];
}

export interface ClaimRequest {
  participant_id: string;
  pin: string;
}

export interface LoginRequest {
  participant_id: string;
  pin: string;
}

export interface ParticipantSelfSummary {
  id: string;
  name: string;
  is_claimed: boolean;
  vibe_tags: string[];
  hard_nos: string[];
  one_liner: string | null;
  gift_status: GiftStatus;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  participant: ParticipantSelfSummary;
}

export interface ProfileUpdateRequest {
  vibe_tags: string[];
  hard_nos: string[];
  one_liner: string | null;
  gift_status?: GiftStatus | null;
}

export interface MatchResponse {
  name: string;
  vibe_tags: string[];
  hard_nos: string[];
  one_liner: string | null;
  budget_cap: number;
  currency: string;
}

export interface ParticipantAdminView {
  id: string;
  name: string;
  is_claimed: boolean;
  has_profile: boolean;
  gift_status: GiftStatus;
}

export interface ExclusionRequest {
  giver_id: string;
  receiver_id: string;
  action: "add" | "remove";
}

export interface ExclusionView {
  id: string;
  giver_id: string;
  giver_name: string;
  receiver_id: string;
  receiver_name: string;
}

export interface ExclusionActionResponse {
  status: "added" | "removed";
  exclusion: ExclusionView | null;
}

export interface PairingView {
  giver_id: string;
  giver_name: string;
  receiver_id: string;
  receiver_name: string;
  gift_status: GiftStatus;
}

export interface RoomAdminResponse {
  id: string;
  room_code: string;
  name: string;
  budget_cap: number;
  currency: string;
  exchange_date: string | null;
  is_drawn: boolean;
  created_at: string;
  participants: ParticipantAdminView[];
  exclusions: ExclusionView[];
  pairings: PairingView[] | null;
}

export interface DrawResponse {
  is_drawn: boolean;
  pairings: PairingView[];
}

export interface ResetPinResponse {
  participant_id: string;
  name: string;
  is_claimed: boolean;
}
