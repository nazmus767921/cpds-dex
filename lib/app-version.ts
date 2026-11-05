import packageJson from "../package.json";

/**
 * Single source of truth for the application version.
 * Reads the root `package.json` so the sidebar always shows the real
 * version bumped for a release.
 */
export const APP_VERSION: string = packageJson.version;
