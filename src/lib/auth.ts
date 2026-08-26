import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { User } from "@/types";

const AUTH_COOKIE_NAME = "htgo_session";
const ONE_DAY = 60 * 60 * 24;
const THIRTY_DAYS = ONE_DAY * 30;
const AUTH_CONFIGURATION_ERROR_CODE = "AUTH_SECRET_MISSING";

export class AuthConfigurationError extends Error {
  readonly code = AUTH_CONFIGURATION_ERROR_CODE;

  constructor() {
    super("AUTH_SECRET or NEXTAUTH_SECRET is required in production");
    this.name = "AuthConfigurationError";
  }
}

export function isAuthConfigurationError(error: unknown): error is AuthConfigurationError {
  return error instanceof Error && (error as Error & { code?: unknown }).code === AUTH_CONFIGURATION_ERROR_CODE;
}

type SessionPayload = {
  userId: string;
  expiresAt: number;
  nonce: string;
};

function getSessionSecret() {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

  if (!secret && process.env.NODE_ENV === "production") {
    throw new AuthConfigurationError();
  }

  return secret || "htgo-money-local-session-secret";
}

export function assertAuthConfigured() {
  getSessionSecret();
}

function signPayload(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function encodeSession(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${signPayload(body)}`;
}

function decodeSession(value?: string): SessionPayload | null {
  if (!value) return null;

  const [body, signature] = value.split(".");
  if (!body || !signature) return null;

  const expectedSignature = signPayload(body);
  const given = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);

  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (payload.expiresAt < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(userId: string, rememberMe: boolean) {
  const maxAge = rememberMe ? THIRTY_DAYS : ONE_DAY;
  const cookieStore = await cookies();

  cookieStore.set(createSessionCookie(userId, rememberMe, maxAge));
}

export function createSessionCookie(userId: string, rememberMe: boolean, maxAge = rememberMe ? THIRTY_DAYS : ONE_DAY) {
  const expiresAt = Date.now() + maxAge * 1000;

  return {
    name: AUTH_COOKIE_NAME,
    value: encodeSession({
      userId,
      expiresAt,
      nonce: randomBytes(16).toString("base64url"),
    }),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  } as const;
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const session = decodeSession(cookieStore.get(AUTH_COOKIE_NAME)?.value);

  if (!session) {
    return null;
  }

  const res = await query("SELECT id, name, email, avatar, tier, role FROM users WHERE id = $1", [session.userId]);
  return res.rows[0] || null;
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const session = decodeSession(cookieStore.get(AUTH_COOKIE_NAME)?.value);

  if (!session) return null;

  const res = await query("SELECT id FROM users WHERE id = $1", [session.userId]);
  return res.rows[0]?.id || null;
}

export async function authenticateUser(email: string, password: string): Promise<(User & { id: string }) | null> {
  const res = await query(
    "SELECT id, name, email, avatar, password_hash, tier, role FROM users WHERE lower(email) = lower($1)",
    [email]
  );

  const user = res.rows[0];
  if (!user?.password_hash || !verifyPassword(password, user.password_hash)) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    tier: user.tier as "regular" | "pro",
    role: user.role as "user" | "admin",
  };
}

export async function isAuthenticated() {
  return Boolean(await getSessionUser());
}
