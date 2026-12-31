/**
 * Copies static assets, public assets, Drizzle migrations, and PGlite runtime
 * files into `.next/standalone` after `next build` and flattens all pnpm
 * packages into `.next/standalone/node_modules` and `.next/standalone/.next/node_modules`
 * with zero symlinks/junctions.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

if (!fs.existsSync(path.join(standalone, "server.js"))) {
  throw new Error(
    "`.next/standalone/server.js` not found. Run `bun run build` first."
  );
}

function copyDirClean(src, dest) {
  if (!fs.existsSync(src)) return;
  const realSrc = fs.realpathSync(src);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(realSrc, dest, {
    recursive: true,
    force: true,
    dereference: true,
  });
}

function shouldSkipPackage(pkgName) {
  return (
    pkgName === "playwright" ||
    pkgName === "playwright-core" ||
    pkgName === "electron" ||
    pkgName === "electron-builder" ||
    pkgName === "electron-updater" ||
    pkgName.startsWith("playwright-")
  );
}

// 1. Copy all Turbopack externalized modules from root `.next/node_modules`
// into both `.next/standalone/.next/node_modules` and `.next/standalone/node_modules`
const rootNextModules = path.join(root, ".next", "node_modules");
const nextInternalModules = path.join(standalone, ".next", "node_modules");
const flatNextInternal = `${nextInternalModules}-flat`;
fs.rmSync(flatNextInternal, { recursive: true, force: true });
fs.mkdirSync(flatNextInternal, { recursive: true });

if (fs.existsSync(rootNextModules)) {
  for (const item of fs.readdirSync(rootNextModules)) {
    if (item.startsWith(".")) continue;
    const itemPath = path.join(rootNextModules, item);
    if (item.startsWith("@")) {
      for (const scopedPkg of fs.readdirSync(itemPath)) {
        const fullName = `${item}/${scopedPkg}`;
        if (shouldSkipPackage(fullName)) continue;
        const srcPkg = path.join(itemPath, scopedPkg);
        const destPkg = path.join(flatNextInternal, item, scopedPkg);
        if (fs.existsSync(srcPkg)) {
          copyDirClean(srcPkg, destPkg);
        }
      }
    } else {
      if (shouldSkipPackage(item)) continue;
      if (fs.existsSync(itemPath)) {
        copyDirClean(itemPath, path.join(flatNextInternal, item));
      }
    }
  }
}

fs.rmSync(nextInternalModules, { recursive: true, force: true });
fs.renameSync(flatNextInternal, nextInternalModules);

// 2. Flatten .next/standalone/node_modules/.pnpm/*/node_modules/* into top-level node_modules
const standaloneModules = path.join(standalone, "node_modules");
const flatModules = `${standaloneModules}-flat`;
fs.rmSync(flatModules, { recursive: true, force: true });
fs.mkdirSync(flatModules, { recursive: true });

if (fs.existsSync(standaloneModules)) {
  const pnpmDir = path.join(standaloneModules, ".pnpm");
  if (fs.existsSync(pnpmDir)) {
    for (const entry of fs.readdirSync(pnpmDir)) {
      const innerNodeModules = path.join(pnpmDir, entry, "node_modules");
      if (!fs.existsSync(innerNodeModules)) continue;

      for (const item of fs.readdirSync(innerNodeModules)) {
        if (item.startsWith(".")) continue;
        const itemPath = path.join(innerNodeModules, item);

        if (item.startsWith("@")) {
          for (const scopedPkg of fs.readdirSync(itemPath)) {
            const fullName = `${item}/${scopedPkg}`;
            if (shouldSkipPackage(fullName)) continue;
            const srcPkg = path.join(itemPath, scopedPkg);
            const destPkg = path.join(flatModules, item, scopedPkg);
            if (!fs.existsSync(destPkg)) {
              copyDirClean(srcPkg, destPkg);
            }
          }
        } else {
          if (shouldSkipPackage(item)) continue;
          const destPkg = path.join(flatModules, item);
          if (!fs.existsSync(destPkg)) {
            copyDirClean(itemPath, destPkg);
          }
        }
      }
    }
  }

  for (const item of fs.readdirSync(standaloneModules)) {
    if (item.startsWith(".")) continue;
    const itemPath = path.join(standaloneModules, item);
    if (item.startsWith("@")) {
      for (const scopedPkg of fs.readdirSync(itemPath)) {
        const fullName = `${item}/${scopedPkg}`;
        if (shouldSkipPackage(fullName)) continue;
        const srcPkg = path.join(itemPath, scopedPkg);
        const destPkg = path.join(flatModules, item, scopedPkg);
        if (!fs.existsSync(destPkg)) {
          copyDirClean(srcPkg, destPkg);
        }
      }
    } else {
      if (shouldSkipPackage(item)) continue;
      const destPkg = path.join(flatModules, item);
      if (!fs.existsSync(destPkg)) {
        copyDirClean(itemPath, destPkg);
      }
    }
  }

  fs.rmSync(standaloneModules, { recursive: true, force: true });
}

fs.renameSync(flatModules, standaloneModules);

// Ensure @electric-sql/pglite is present in standalone/node_modules
const rootPglite = path.join(root, "node_modules", "@electric-sql", "pglite");
copyDirClean(
  rootPglite,
  path.join(standalone, "node_modules", "@electric-sql", "pglite")
);

// Scan server chunks for any Turbopack hashed @electric-sql/pglite-<hash> external names
// so prepare-standalone.mjs is 100% idempotent even if run multiple times
const serverChunksDir = path.join(standalone, ".next", "server", "chunks");
const pgliteHashes = new Set();
if (fs.existsSync(serverChunksDir)) {
  for (const file of fs.readdirSync(serverChunksDir)) {
    if (!file.endsWith(".js")) continue;
    const content = fs.readFileSync(path.join(serverChunksDir, file), "utf8");
    for (const match of content.matchAll(
      /@electric-sql\/(pglite-[0-9a-f]+)/g
    )) {
      pgliteHashes.add(match[1]);
    }
  }
}

for (const hashedPkg of pgliteHashes) {
  copyDirClean(
    rootPglite,
    path.join(nextInternalModules, "@electric-sql", hashedPkg)
  );
  copyDirClean(
    rootPglite,
    path.join(standalone, "node_modules", "@electric-sql", hashedPkg)
  );
}

// Also mirror all Turbopack hashed externals into standalone/node_modules
if (fs.existsSync(nextInternalModules)) {
  for (const item of fs.readdirSync(nextInternalModules)) {
    if (item.startsWith(".")) continue;
    const itemPath = path.join(nextInternalModules, item);
    if (item.startsWith("@")) {
      for (const pkg of fs.readdirSync(itemPath)) {
        copyDirClean(
          path.join(itemPath, pkg),
          path.join(standalone, "node_modules", item, pkg)
        );
      }
    } else {
      copyDirClean(itemPath, path.join(standalone, "node_modules", item));
    }
  }
}

// Ensure no local dev storage is bundled into standalone
fs.rmSync(path.join(standalone, "storage"), { recursive: true, force: true });

copyDirClean(path.join(root, "public"), path.join(standalone, "public"));
copyDirClean(
  path.join(root, ".next", "static"),
  path.join(standalone, ".next", "static")
);
copyDirClean(
  path.join(root, "drizzle", "migrations"),
  path.join(standalone, "drizzle", "migrations")
);

console.log("Standalone directory prepared and flattened for Electron packaging.");
