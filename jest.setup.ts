import { TextDecoder, TextEncoder } from 'util'

// Polyfill Node.js globals that Next.js/web APIs rely on
if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder as typeof global.TextEncoder
}
if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder as typeof global.TextDecoder
}
