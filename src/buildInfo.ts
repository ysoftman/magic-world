// The commit the bundle was built from, for the version tag (config.ts
// VERSION_TAG), and when it was built (UTC ISO), for the title's build stamp.
// scripts/buildInfoPlugin.ts replaces this file in the dev server's and
// `bun run build`'s bundles; these "" are what a bundle gets without it, or
// GIT_HASH without git: the tag is then the bare version, with no time.
export const GIT_HASH: string = "";
export const BUILT_AT: string = "";
