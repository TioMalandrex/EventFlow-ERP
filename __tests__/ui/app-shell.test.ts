import { shouldHideSidebar } from "@/components/layout/sidebar-visibility"

describe("app shell sidebar visibility", () => {
  it("hides sidebar on public landing and auth routes", () => {
    expect(shouldHideSidebar("/")).toBe(true)
    expect(shouldHideSidebar("/login")).toBe(true)
    expect(shouldHideSidebar("/register")).toBe(true)
    expect(shouldHideSidebar("/supplier/abc")).toBe(true)
  })

  it("keeps sidebar visible on authenticated app routes", () => {
    expect(shouldHideSidebar("/events")).toBe(false)
    expect(shouldHideSidebar("/events/evt-1/dashboard")).toBe(false)
    expect(shouldHideSidebar("/admin")).toBe(false)
  })
})
