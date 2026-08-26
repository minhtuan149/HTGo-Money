import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  assertAuthConfigured,
  createSessionCookie,
  isAuthConfigurationError,
} from "@/lib/auth";
import { query } from "@/lib/db";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const GOOGLE_OAUTH_STATE_COOKIE = "htgo_google_oauth_state";

type GoogleTokenResponse = {
  access_token?: string;
  error?: string;
};

type GoogleUserInfo = {
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

function getRedirectUri(request: NextRequest) {
  return process.env.GOOGLE_REDIRECT_URI || new URL("/api/auth/google/callback", request.url).toString();
}

function redirectToLogin(request: NextRequest, error: string) {
  return NextResponse.redirect(new URL(`/dang-nhap?google_error=${error}`, request.url));
}

async function exchangeCodeForToken(request: NextRequest, code: string): Promise<string | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return null;
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getRedirectUri(request),
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    return null;
  }

  const token = (await response.json()) as GoogleTokenResponse;
  return token.access_token || null;
}

async function getGoogleUser(accessToken: string): Promise<GoogleUserInfo | null> {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as GoogleUserInfo;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return redirectToLogin(request, "invalid_state");
  }

  try {
    assertAuthConfigured();
  } catch (error) {
    if (isAuthConfigurationError(error)) {
      console.error("Authentication configuration error:", error);
      return redirectToLogin(request, "missing_auth_secret");
    }

    throw error;
  }

  const accessToken = await exchangeCodeForToken(request, code);
  if (!accessToken) {
    return redirectToLogin(request, "token_exchange_failed");
  }

  const googleUser = await getGoogleUser(accessToken);
  if (!googleUser?.email || googleUser.email_verified === false) {
    return redirectToLogin(request, "unverified_email");
  }

  const userRes = await query("SELECT id FROM users WHERE lower(email) = lower($1)", [googleUser.email]);
  let userId = userRes.rows[0]?.id as string | undefined;

  if (!userId) {
    const name = googleUser.name || googleUser.email.split("@")[0];
    const avatar = googleUser.picture || "/icons/icon-192x192.png";
    userId = `user-google-${randomUUID()}`;

    await query(
      "INSERT INTO users (id, name, email, avatar, password_hash) VALUES ($1, $2, $3, $4, NULL)",
      [userId, name, googleUser.email.toLowerCase(), avatar]
    );
  }

  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(createSessionCookie(userId, true));
  response.cookies.set({
    name: GOOGLE_OAUTH_STATE_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
