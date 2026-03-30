import { BLOCKED_BY_ADMIN_ERROR, isBlockedByAdminResponse } from "@/components/layout/access-guard"

describe("access guard", () => {
  it("detects blocked-by-admin payload", () => {
    expect(isBlockedByAdminResponse(403, { error: BLOCKED_BY_ADMIN_ERROR })).toBe(true)
  })

  it("ignores other responses", () => {
    expect(isBlockedByAdminResponse(401, { error: BLOCKED_BY_ADMIN_ERROR })).toBe(false)
    expect(isBlockedByAdminResponse(403, { error: "Outro erro" })).toBe(false)
    expect(isBlockedByAdminResponse(403, null)).toBe(false)
  })
})
