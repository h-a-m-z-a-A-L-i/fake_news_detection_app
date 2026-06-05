/**
 * Patches expo-modules-autolinking Gradle plugin for reliable Kotlin plugin resolution.
 * Safe to run on every Android build (idempotent).
 */
const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(__dirname, "..");
const gradlePluginRoot = path.join(
  projectRoot,
  "node_modules",
  "expo-modules-autolinking",
  "android",
  "expo-gradle-plugin",
);

function patchFile(relativePath, transform) {
  const filePath = path.join(gradlePluginRoot, relativePath);
  if (!fs.existsSync(filePath)) {
    console.warn(`[patch-expo-gradle] Skip missing: ${relativePath}`);
    return false;
  }

  const before = fs.readFileSync(filePath, "utf8");
  const after = transform(before);
  if (after !== before) {
    fs.writeFileSync(filePath, after, "utf8");
    console.log(`[patch-expo-gradle] Patched ${relativePath}`);
    return true;
  }
  return false;
}

function main() {
  if (!fs.existsSync(gradlePluginRoot)) {
    console.warn("[patch-expo-gradle] expo-gradle-plugin not found (run npm install)");
    return;
  }

  patchFile("expo-autolinking-plugin-shared/build.gradle.kts", (content) =>
    content.replace(
      /kotlin\("plugin\.serialization"\)\s*version\s*"[^"]+"/,
      'kotlin("plugin.serialization") version "2.1.20"',
    ),
  );

  patchFile("settings.gradle.kts", (content) => {
    if (content.includes('gradlePluginPortal()') && content.includes("plugins.gradle.org/m2")) {
      return content;
    }
    return content.replace(
      /pluginManagement\s*\{\s*repositories\s*\{[\s\S]*?\}\s*\}/,
      `pluginManagement {
  repositories {
    gradlePluginPortal()
    maven { url = uri("https://plugins.gradle.org/m2") }
    mavenCentral()
    google()
  }
}`,
    );
  });
}

main();
