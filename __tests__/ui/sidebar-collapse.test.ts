import { SIDEBAR_COLLAPSE_STORAGE_KEY } from "@/components/layout/sidebar-collapse"

describe("sidebar collapse behavior", () => {
  it("keeps a stable localStorage key for collapse preference", () => {
    expect(SIDEBAR_COLLAPSE_STORAGE_KEY).toBe("eventflow.sidebar.collapsed")
  })
})
