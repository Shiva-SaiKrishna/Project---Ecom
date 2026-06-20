// src/scripts/revert_ui.ts
// ---------------------------------------------------------------
// This script restores the original UI/UX files that were backed up
// in `src/backup_original` before any premium redesign was applied.
// Run it with `node src/scripts/revert_ui.ts` to instantly revert.
// ---------------------------------------------------------------

import fs from "fs";
import path from "path";

// Root of the project (relative to this script)
const projectRoot = path.resolve(__dirname, "../..");
const backupRoot = path.join(projectRoot, "src", "backup_original");

// Helper that copies a file from backup to its original location.
function restoreFile(relativePath: string) {
  const src = path.join(backupRoot, relativePath);
  const dest = path.join(projectRoot, "src", relativePath);
  if (!fs.existsSync(src)) {
    console.warn(`⚠️ Backup missing for ${relativePath}, skipping.`);
    return;
  }
  // Ensure the destination directory exists
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  console.log(`✅ Restored ${relativePath}`);
}

// Helper that restores an entire folder recursively.
function restoreFolder(relativeFolder: string) {
  const srcFolder = path.join(backupRoot, relativeFolder);
  const destFolder = path.join(projectRoot, "src", relativeFolder);
  if (!fs.existsSync(srcFolder)) {
    console.warn(`⚠️ Backup folder missing for ${relativeFolder}, skipping.`);
    return;
  }
  // Remove the current folder (if it exists) then copy the backup.
  if (fs.existsSync(destFolder)) {
    fs.rmSync(destFolder, { recursive: true, force: true });
  }
  fs.cpSync(srcFolder, destFolder, { recursive: true });
  console.log(`✅ Restored folder ${relativeFolder}`);
}

// -----------------------------------------------------------------
// List of individual files to restore (relative to src/)
// -----------------------------------------------------------------
const filesToRestore = [
  "app/globals.css",
  "app/layout.tsx",
  "app/page.tsx",
];

filesToRestore.forEach(restoreFile);

// -----------------------------------------------------------------
// Restore component folders (you can extend this list if needed)
// -----------------------------------------------------------------
const foldersToRestore = [
  "components/home",
  "components/common", // example – add any other component folders you modified
];

foldersToRestore.forEach(restoreFolder);

console.log("🔄 UI revert completed. Restart the dev server to see the original UI.");
