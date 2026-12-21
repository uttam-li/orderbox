/**
 * Every IPC channel name lives here so Main, Preload and Renderer cannot
 * drift. Business features add their channels and API types here as they land.
 */
export const IPC = {} as const

// No feature APIs yet. The empty bridge keeps `window.api` typed and stable
// for the first business feature that needs it.
export type Api = Record<string, never>
