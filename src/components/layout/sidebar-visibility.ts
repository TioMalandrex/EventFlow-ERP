const NO_SIDEBAR_PREFIXES = ["/login", "/register", "/supplier"]

export function shouldHideSidebar(pathname: string) {
  return pathname === "/" || NO_SIDEBAR_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}
