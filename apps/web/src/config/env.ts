/** Public runtime config. NEXT_PUBLIC_* values are inlined at build time, so reference them literally. */
export const env = {
  /** Socket.IO connects straight to the API server; REST goes through the Next /api rewrite. */
  socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4100',
} as const;
