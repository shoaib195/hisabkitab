import { store } from "@/store";

export async function apiFetch(input: string, init: RequestInit = {}) {
  const state = store.getState();
  const token = state.auth.accessToken;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (state.books.activeBookId) headers.set("X-Book-Id", state.books.activeBookId);
  headers.set("Accept", "application/json");

  return fetch(input, {
    ...init,
    credentials: "include",
    headers,
  });
}
