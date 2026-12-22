const tokenKey = (roomCode: string) => `ss_token_${roomCode.toUpperCase()}`;
const adminKey = (roomCode: string) => `ss_admin_${roomCode.toUpperCase()}`;

export function getParticipantToken(roomCode: string): string | null {
  try {
    return localStorage.getItem(tokenKey(roomCode));
  } catch {
    return null;
  }
}

export function setParticipantToken(roomCode: string, token: string): void {
  try {
    localStorage.setItem(tokenKey(roomCode), token);
  } catch {
    // ignore storage errors
  }
}

export function clearParticipantToken(roomCode: string): void {
  try {
    localStorage.removeItem(tokenKey(roomCode));
  } catch {
    // ignore storage errors
  }
}

export function getAdminToken(roomCode: string): string | null {
  try {
    return sessionStorage.getItem(adminKey(roomCode));
  } catch {
    return null;
  }
}

export function setAdminToken(roomCode: string, token: string): void {
  try {
    sessionStorage.setItem(adminKey(roomCode), token);
  } catch {
    // ignore storage errors
  }
}
