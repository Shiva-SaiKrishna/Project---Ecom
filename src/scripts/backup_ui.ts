// src/scripts/backup_ui.ts
// ---------------------------------------------------------------
// Copies current UI files into src/backup_original before any changes.
// Run with `node src/scripts/backup_ui.ts`.
// ---------------------------------------------------------------
import fs from "fs";
import path from "path";

import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../..");
const backupRoot = path.join(projectRoot, "src", "backup_original");

// Ensure backup dir exists
fs.mkdirSync(backupRoot, { recursive: true });

// Files and folders to back up (relative to src/)
const items = [
  "app/globals.css",
  "app/layout.tsx",
  "app/page.tsx",
  "components/home",
  "components/common", // adjust if you have other component groups
];

function copyRecursive(src: string, dest: string) {
  if (fs.statSync(src).isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    // Ensure parent directory exists before copying file
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

for (const rel of items) {
  const srcPath = path.join(projectRoot, "src", rel);
  const destPath = path.join(backupRoot, rel);
  if (fs.existsSync(srcPath)) {
    copyRecursive(srcPath, destPath);
    console.log(`✅ Backed up ${rel}`);
  } else {
    console.warn(`⚠️ Path not found, skipped: ${rel}`);
  }
}

console.log("🔒 UI backup completed.");
