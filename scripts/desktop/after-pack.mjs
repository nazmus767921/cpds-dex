/**
 * electron-builder excludes top-level `node_modules` inside `extraResources`
 * directories that contain a `package.json`. This hook copies the flattened
 * `.next/standalone/node_modules` and `.next/standalone/.next/node_modules`
 * into `<appOutDir>/resources/standalone/` before the NSIS/portable `.exe` is built.
 */
import fs from "node:fs";
import path from "node:path";

export default async function afterPack(context) {
  const standaloneSrc = path.join(
    context.packager.projectDir,
    ".next",
    "standalone"
  );
  const standaloneDest = path.join(
    context.appOutDir,
    "resources",
    "standalone"
  );

  const srcNodeModules = path.join(standaloneSrc, "node_modules");
  const destNodeModules = path.join(standaloneDest, "node_modules");
  if (fs.existsSync(srcNodeModules)) {
    fs.rmSync(destNodeModules, { recursive: true, force: true });
    fs.cpSync(srcNodeModules, destNodeModules, {
      recursive: true,
      force: true,
      dereference: true,
    });
  }

  const srcNextNodeModules = path.join(standaloneSrc, ".next", "node_modules");
  const destNextNodeModules = path.join(
    standaloneDest,
    ".next",
    "node_modules"
  );
  if (fs.existsSync(srcNextNodeModules)) {
    fs.rmSync(destNextNodeModules, { recursive: true, force: true });
    fs.cpSync(srcNextNodeModules, destNextNodeModules, {
      recursive: true,
      force: true,
      dereference: true,
    });
  }

  // Ensure no dev storage folder is packaged
  fs.rmSync(path.join(standaloneDest, "storage"), {
    recursive: true,
    force: true,
  });
}
