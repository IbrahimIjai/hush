/**
 * Shared QoreSeal wrappers and utilities live here.
 * Add `@qorechain/qoreseal` to this package when the integration begins.
 */
export const sealPackageStatus = "ready" as const

export type SealPackageStatus = typeof sealPackageStatus
