import { store } from "@/store";

export async function apiFetch(input: string, init: RequestInit = {}) {
  const token = store.getState().auth.accessToken;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");

  return fetch(input, {
    ...init,
    credentials: "include",
    headers,
  });
}
