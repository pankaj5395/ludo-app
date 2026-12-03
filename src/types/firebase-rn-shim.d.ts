// The "@firebase/auth" package's public type declaration (auth-public.d.ts) is
// shared across every platform condition, so getReactNativePersistence —
// which only exists in the package's react-native build
// (dist/rn/index.rn.d.ts) — is invisible to TypeScript even though Metro
// correctly resolves it at runtime via the package's "react-native" export
// condition. This augments the module so the import type-checks.
export {};

declare module "@firebase/auth" {
  export function getReactNativePersistence(storage: unknown): import("@firebase/auth").Persistence;
}
