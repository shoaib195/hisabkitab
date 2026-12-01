import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { requestForceLogout } from "@/lib/force-logout";
import { setCredentials, clearCredentials } from "@/store/slices/auth-slice";
import type { RootState, AppDispatch } from "@/store";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: "/api",
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as RootState;
    const token = state.auth.accessToken;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (state.books.activeBookId) {
      headers.set("X-Book-Id", state.books.activeBookId);
    }
    headers.set("Accept", "application/json");
    return headers;
  },
});

async function refreshAccessToken(dispatch: AppDispatch, api: unknown) {
  const result = await fetch("/api/auth/token", {
    credentials: "include",
  });

  if (!result.ok) {
    dispatch(clearCredentials());
    if (result.status === 401) requestForceLogout();
    return null;
  }

  const json = (await result.json()) as {
    accessToken: string;
    expiresIn: number;
    user: { id: string; name: string; email: string; image?: string | null };
  };

  dispatch(
    setCredentials({
      accessToken: json.accessToken,
      expiresIn: json.expiresIn,
      user: json.user,
    })
  );

  return json.accessToken;
}

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const token = await refreshAccessToken(api.dispatch as AppDispatch, api);
    if (token) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};
