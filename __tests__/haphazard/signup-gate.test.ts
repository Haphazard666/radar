/**
 * Haphazard fork: ALLOW_SIGNUP=false closes sign-up after the first account.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

const txMocks = vi.hoisted(() => ({ executeRaw: vi.fn(async () => 1) }))

vi.mock("@/lib/db", () => {
  const user = {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(async () => 0),
  }
  const $executeRaw = txMocks.executeRaw
  return {
    db: {
      user,
      $transaction: vi.fn(async (arg: unknown) =>
        typeof arg === "function" ? await (arg as (tx: unknown) => unknown)({ user, $executeRaw }) : arg
      ),
    },
  }
})

vi.mock("bcryptjs", () => ({
  default: { hash: vi.fn().mockResolvedValue("$2a$10$hash"), compare: vi.fn() },
}))

import { db } from "@/lib/db"
import { POST } from "@/app/api/auth/signup/route"
import { findOrCreateOAuthUser } from "@/lib/oauth-user"
import { isSignupClosed, SignupClosedError } from "@/lib/haphazard/signup-gate"

function signup(email: string, ip: string) {
  return POST(new Request("http://localhost/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ email, password: "password123" }),
  }))
}

describe("isSignupClosed", () => {
  it("keeps upstream behaviour when ALLOW_SIGNUP is unset", () => {
    expect(isSignupClosed(5, {})).toBe(false)
  })
  it("ignores values other than false", () => {
    expect(isSignupClosed(5, { ALLOW_SIGNUP: "true" })).toBe(false)
    expect(isSignupClosed(5, { ALLOW_SIGNUP: "0" })).toBe(false)
  })
  it("lets the first account through when closed", () => {
    expect(isSignupClosed(0, { ALLOW_SIGNUP: "false" })).toBe(false)
  })
  it("closes once an account exists, case and whitespace insensitive", () => {
    expect(isSignupClosed(1, { ALLOW_SIGNUP: "false" })).toBe(true)
    expect(isSignupClosed(1, { ALLOW_SIGNUP: " FALSE " })).toBe(true)
  })
})

describe("signup route with ALLOW_SIGNUP=false", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv("ALLOW_SIGNUP", "false")
    vi.mocked(db.user.findUnique).mockResolvedValue(null)
    vi.mocked(db.user.create).mockResolvedValue({ id: "u1" } as never)
  })
  afterEach(() => vi.unstubAllEnvs())

  it("creates the first account", async () => {
    vi.mocked(db.user.count).mockResolvedValue(0)
    const res = await signup("first@example.com", "192.0.2.1")
    expect(res.status).toBe(200)
    expect(db.user.create).toHaveBeenCalledTimes(1)
  })

  it("refuses a second account with 403 and creates nothing", async () => {
    vi.mocked(db.user.count).mockResolvedValue(1)
    const res = await signup("second@example.com", "192.0.2.2")
    expect(res.status).toBe(403)
    expect((await res.json()).error).toBe("Sign-up is closed")
    expect(db.user.create).not.toHaveBeenCalled()
  })

  it("still lets an existing account sign in", async () => {
    const bcrypt = (await import("bcryptjs")).default
    vi.mocked(db.user.count).mockResolvedValue(1)
    vi.mocked(db.user.findUnique).mockResolvedValue({ id: "u1", passwordHash: "$2a$10$hash" } as never)
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)
    const res = await signup("first@example.com", "192.0.2.3")
    expect(res.status).toBe(200)
    expect((await res.json()).action).toBe("signin")
  })
})

describe("OAuth with ALLOW_SIGNUP=false", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv("ALLOW_SIGNUP", "false")
    vi.mocked(db.user.findFirst).mockResolvedValue(null)
  })
  afterEach(() => vi.unstubAllEnvs())

  it("refuses a new OAuth account once one exists", async () => {
    vi.mocked(db.user.count).mockResolvedValue(1)
    await expect(findOrCreateOAuthUser({ email: "new@example.com" })).rejects.toBeInstanceOf(SignupClosedError)
    expect(db.user.create).not.toHaveBeenCalled()
  })
})
