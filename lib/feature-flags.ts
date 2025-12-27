/**
 * Feature flags for enabling/disabling features in development
 */

export const featureFlags = {
  /**
   * Edit Folder feature - allows users to configure a destination folder
   * for edited/processed tracks
   */
  editFolder: false,
} as const;

export type FeatureFlag = keyof typeof featureFlags;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return featureFlags[flag];
}
