// Bakes the commit's short hash and the bundle's build time into
// src/buildInfo.ts for the title's build stamp. A Bun plugin, so the dev
// server (bunfig.toml [serve.static]) and scripts/build.ts get the same
// constants: bunfig's `env = "BUN_PUBLIC_*"`
// only inlines variables the process was started with (not ones dev.ts would
// set), and leaves `process.env.X` in the bundle when one is missing, which
// the browser has no `process` for. Without git, or in a copy that isn't the
// repository (an archive, maybe unpacked inside some other repo), the hash
// stays "" and the tag shows the bare version.
import type { BunPlugin } from "bun";

const ROOT = `${import.meta.dir}/..`;

function gitHash(): string {
  try {
    // --show-prefix prints "" only at the top of a work tree, so a copy
    // unpacked inside some other repository doesn't take that one's HEAD
    const out = Bun.spawnSync(["git", "rev-parse", "--show-prefix", "--short", "HEAD"], { cwd: ROOT, stderr: "ignore" });
    const [prefix, hash = ""] = out.stdout.toString().split("\n");
    return out.success && prefix === "" && /^[0-9a-f]+$/.test(hash) ? hash : "";
  } catch {
    // no git on the PATH
    return "";
  }
}

export default {
  name: "build-info",
  setup(build) {
    // read when the file is loaded: once per build, and once per dev server
    // (its hot reloads of other files keep it; a commit alone reloads
    // nothing), so the time is the deploy's build in CI and the dev server's
    // first bundle locally
    build.onLoad({ filter: /[\\/]src[\\/]buildInfo\.ts$/ }, () => ({
      contents: [
        `export const GIT_HASH: string = ${JSON.stringify(gitHash())};`,
        `export const BUILT_AT: string = ${JSON.stringify(new Date().toISOString())};`,
      ].join("\n"),
      loader: "ts",
    }));
  },
} satisfies BunPlugin;
