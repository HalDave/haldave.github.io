export interface DiaryNode {
  type: string;
  text?: string;
  content?: DiaryNode[];
  marks?: Array<{ type: string }>;
  attrs?: { start?: number };
}

export interface DiaryEntry {
  date: string;
  document: DiaryNode;
  version: string;
}

export interface DiaryHistory {
  entries: Array<Pick<DiaryEntry, "date" | "document">>;
  continuationToken: string | null;
}

export class DiaryApiError extends Error {
  constructor(public status: number, public code?: string) {
    super("Diary request failed");
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = sessionStorage.getItem("dashboard_token");
  const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/diary${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!response.ok) {
    let code: string | undefined;
    if (response.status === 409) {
      try { code = (await response.json()).error; } catch { /* use generic conflict */ }
    }
    throw new DiaryApiError(response.status, code);
  }
  return response.json();
}

export function getToday(timeZone: string): Promise<{ date: string; entry: DiaryEntry | null }> {
  return request(`/today?timeZone=${encodeURIComponent(timeZone)}`);
}

export function saveToday(timeZone: string, date: string, document: DiaryNode, version: string | null): Promise<DiaryEntry> {
  return request("/today", {
    method: "PUT",
    body: JSON.stringify({ timeZone, date, document, version }),
  });
}

export function getHistory(timeZone: string, cursor?: string): Promise<DiaryHistory> {
  const params = new URLSearchParams({ timeZone });
  if (cursor) params.set("cursor", cursor);
  return request(`/history?${params}`);
}
