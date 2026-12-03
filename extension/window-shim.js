// window-shim.js: a tiny helper for the background script.
// Cloudflare's test engine was written for web pages and reads "window.location".
// A background script has no window, so we point "window" at the background's own
// global object, which has a location too. This file must be imported first.
if (typeof window === 'undefined') globalThis.window = globalThis
