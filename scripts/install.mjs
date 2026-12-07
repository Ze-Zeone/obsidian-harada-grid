import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectDir = fileURLToPath(new URL("../", import.meta.url));
const vaultDir = process.env.VAULT_PATH
  ? path.resolve(process.env.VAULT_PATH)
  : path.resolve(projectDir, "../../..");
const pluginDir = path.join(vaultDir, ".obsidian", "plugins", "harada-grid");

await mkdir(pluginDir, { recursive: true });
for (const file of ["main.js", "manifest.json", "styles.css"]) {
  await copyFile(path.join(projectDir, file), path.join(pluginDir, file));
}

console.log(`Harada Grid installed into ${pluginDir}`);
