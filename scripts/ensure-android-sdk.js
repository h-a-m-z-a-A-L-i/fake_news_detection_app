/**
 * Creates or repairs android/local.properties with a valid sdk.dir,
 * detects JDK (Android Studio JBR or JAVA_HOME), and optionally runs expo run:android.
 */
const fs = require("fs");
const https = require("https");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const projectRoot = path.resolve(__dirname, "..");

function loadEnvFile() {
  const envPath = path.join(projectRoot, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
const localPropertiesPath = path.join(projectRoot, "android", "local.properties");
const GRADLE_VERSION = "8.14.3";
const GRADLE_ZIP_NAME = `gradle-${GRADLE_VERSION}-bin.zip`;
const GRADLE_DOWNLOAD_URL = `https://services.gradle.org/distributions/${GRADLE_ZIP_NAME}`;
const MIN_GRADLE_ZIP_BYTES = 50 * 1024 * 1024;

function pathExists(dir) {
  try {
    return fs.existsSync(dir) && fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

function readExistingSdkDir() {
  if (!fs.existsSync(localPropertiesPath)) return null;
  const content = fs.readFileSync(localPropertiesPath, "utf8");
  const match = content.match(/^\s*sdk\.dir\s*=\s*(.+)\s*$/m);
  if (!match) return null;
  return match[1].trim().replace(/\\/g, path.sep);
}

function detectAndroidSdk() {
  const fromEnv = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (fromEnv && pathExists(fromEnv)) return fromEnv;

  const home = os.homedir();
  const candidates = [];
  if (process.platform === "win32") {
    candidates.push(path.join(home, "AppData", "Local", "Android", "Sdk"));
    if (process.env.LOCALAPPDATA) {
      candidates.push(path.join(process.env.LOCALAPPDATA, "Android", "Sdk"));
    }
  } else if (process.platform === "darwin") {
    candidates.push(path.join(home, "Library", "Android", "sdk"));
  } else {
    candidates.push(path.join(home, "Android", "Sdk"));
  }
  return candidates.find((candidate) => candidate && pathExists(candidate)) || null;
}

function clearStaleAndroidBuildCache() {
  const autolinkingPath = path.join(
    projectRoot,
    "android",
    "build",
    "generated",
    "autolinking",
    "autolinking.json",
  );
  if (!fs.existsSync(autolinkingPath)) return;

  try {
    const autolinking = JSON.parse(fs.readFileSync(autolinkingPath, "utf8"));
    const cachedRoot = autolinking.root?.replace(/\\/g, "/");
    const currentRoot = projectRoot.replace(/\\/g, "/");
    if (cachedRoot && cachedRoot !== currentRoot) {
      fs.rmSync(path.join(projectRoot, "android", "build"), { recursive: true, force: true });
      console.log(`[ensure-android-sdk] Cleared stale android/build (was built at ${cachedRoot})`);
    }
  } catch {
    // Ignore parse errors; Gradle regenerates this data.
  }
}

function javaHomeHasBin(javaHome) {
  const javaBin =
    process.platform === "win32"
      ? path.join(javaHome, "bin", "java.exe")
      : path.join(javaHome, "bin", "java");
  return pathExists(javaHome) && fs.existsSync(javaBin);
}

function detectJavaHome() {
  const fromEnv = process.env.JAVA_HOME;
  if (fromEnv && javaHomeHasBin(fromEnv)) return fromEnv;

  const candidates = [];
  if (process.platform === "win32") {
    candidates.push("C:\\Program Files\\Android\\Android Studio\\jbr");
    candidates.push("C:\\Program Files\\Android\\Android Studio1\\jbr");
    if (process.env.LOCALAPPDATA) {
      candidates.push(
        path.join(process.env.LOCALAPPDATA, "Programs", "Android", "Android Studio", "jbr"),
      );
    }
    const programFiles = process.env["ProgramFiles"] || "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    for (const root of [programFiles, programFilesX86]) {
      const javaRoot = path.join(root, "Java");
      if (pathExists(javaRoot)) {
        try {
          for (const entry of fs.readdirSync(javaRoot)) {
            if (entry.toLowerCase().startsWith("jdk")) {
              candidates.push(path.join(javaRoot, entry));
            }
          }
        } catch {
          // ignore
        }
      }
      const adoptiumRoot = path.join(root, "Eclipse Adoptium");
      if (pathExists(adoptiumRoot)) {
        try {
          for (const entry of fs.readdirSync(adoptiumRoot)) {
            candidates.push(path.join(adoptiumRoot, entry));
          }
        } catch {
          // ignore
        }
      }
    }
  } else if (process.platform === "darwin") {
    candidates.push("/Applications/Android Studio.app/Contents/jbr/Contents/Home");
    candidates.push("/Library/Java/JavaVirtualMachines");
  } else {
    candidates.push("/usr/lib/jvm/default-java");
  }

  return candidates.find((candidate) => candidate && javaHomeHasBin(candidate)) || null;
}

function writeLocalProperties(sdkDir) {
  const normalized = sdkDir.replace(/\\/g, "/");
  const content = `## Auto-generated by scripts/ensure-android-sdk.js - do not commit this file\nsdk.dir=${normalized}\n`;
  fs.mkdirSync(path.dirname(localPropertiesPath), { recursive: true });
  fs.writeFileSync(localPropertiesPath, content, "utf8");
  console.log(`[ensure-android-sdk] sdk.dir=${normalized}`);
}

function ensureSdk() {
  const existing = readExistingSdkDir();
  if (existing && pathExists(existing)) {
    console.log(`[ensure-android-sdk] Using existing sdk.dir=${existing}`);
    return existing;
  }

  const sdkDir = detectAndroidSdk();
  if (!sdkDir) {
    console.error(
      "[ensure-android-sdk] Android SDK not found.\n" +
        "Install Android Studio and set ANDROID_HOME (Windows default is C:/Users/<you>/AppData/Local/Android/Sdk).",
    );
    process.exit(1);
  }
  writeLocalProperties(sdkDir);
  return sdkDir;
}

function defaultGradleDistDir() {
  if (process.env.GRADLE_DIST_DIR) return process.env.GRADLE_DIST_DIR;
  if (process.platform === "win32") return "C:\\Gradle";
  return path.join(os.homedir(), "Gradle");
}

function gradleZipPath() {
  return path.join(defaultGradleDistDir(), GRADLE_ZIP_NAME);
}

function toGradleDistributionUrl(zipPath) {
  const normalized = zipPath.replace(/\\/g, "/");
  if (/^[A-Za-z]:\//.test(normalized)) {
    return `file\\:///${normalized}`;
  }
  return `file://${normalized}`;
}

function findCachedGradleZip() {
  const gradleHome = process.env.GRADLE_USER_HOME || path.join(os.homedir(), ".gradle");
  const distsRoot = path.join(gradleHome, "wrapper", "dists");
  if (!pathExists(distsRoot)) return null;

  function walk(dir, depth) {
    if (depth > 6) return null;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return null;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && entry.name === GRADLE_ZIP_NAME) {
        try {
          if (fs.statSync(full).size >= MIN_GRADLE_ZIP_BYTES) return full;
        } catch {
          // continue
        }
      }
      if (entry.isDirectory()) {
        const found = walk(full, depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  return walk(distsRoot, 0);
}

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function downloadGradleZip(dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const request = (url) => {
      https
        .get(url, (response) => {
          if (
            response.statusCode &&
            response.statusCode >= 300 &&
            response.statusCode < 400 &&
            response.headers.location
          ) {
            request(response.headers.location);
            return;
          }
          if (response.statusCode !== 200) {
            reject(new Error(`Gradle download failed: HTTP ${response.statusCode}`));
            return;
          }
          response.pipe(file);
          file.on("finish", () => {
            file.close(() => resolve());
          });
        })
        .on("error", (err) => {
          fs.unlink(dest, () => reject(err));
        });
    };
    request(GRADLE_DOWNLOAD_URL);
  });
}

async function ensureGradleDist() {
  const zipPath = gradleZipPath();
  const distDir = path.dirname(zipPath);

  if (fs.existsSync(zipPath)) {
    try {
      if (fs.statSync(zipPath).size >= MIN_GRADLE_ZIP_BYTES) {
        console.log(`[ensure-android-sdk] Using local Gradle: ${zipPath}`);
        return zipPath;
      }
    } catch {
      // re-download below
    }
  }

  const cached = findCachedGradleZip();
  if (cached) {
    console.log(`[ensure-android-sdk] Copying Gradle from cache: ${cached}`);
    copyFile(cached, zipPath);
    console.log(`[ensure-android-sdk] Gradle saved to ${zipPath}`);
    return zipPath;
  }

  console.log(
    `[ensure-android-sdk] Downloading Gradle ${GRADLE_VERSION} once to ${zipPath} ...`,
  );
  fs.mkdirSync(distDir, { recursive: true });
  const tempPath = `${zipPath}.download`;
  try {
    await downloadGradleZip(tempPath);
    fs.renameSync(tempPath, zipPath);
    console.log(`[ensure-android-sdk] Gradle saved to ${zipPath}`);
    return zipPath;
  } catch (err) {
    try {
      fs.unlinkSync(tempPath);
    } catch {
      // ignore
    }
    console.error(
      `[ensure-android-sdk] Could not download Gradle.\n` +
        `Download manually from ${GRADLE_DOWNLOAD_URL}\n` +
        `and save as: ${zipPath}`,
    );
    throw err;
  }
}

function syncGradleWrapperUrl(zipPath) {
  const wrapperPath = path.join(
    projectRoot,
    "android",
    "gradle",
    "wrapper",
    "gradle-wrapper.properties",
  );
  if (!fs.existsSync(wrapperPath)) return;

  const fileUrl = toGradleDistributionUrl(zipPath);
  let content = fs.readFileSync(wrapperPath, "utf8");
  const line = `distributionUrl=${fileUrl}`;
  if (/^distributionUrl=.*$/m.test(content)) {
    content = content.replace(/^distributionUrl=.*$/m, line);
  } else {
    content += `\n${line}\n`;
  }
  if (!/^validateDistributionUrl=false$/m.test(content)) {
    content = content.replace(/^validateDistributionUrl=.*$/m, "validateDistributionUrl=false");
    if (!content.includes("validateDistributionUrl=false")) {
      content += "\nvalidateDistributionUrl=false\n";
    }
  }
  fs.writeFileSync(wrapperPath, content, "utf8");
}

const REQUIRED_NDK_VERSION = "27.1.12297006";
const MIN_NINJA_VERSION = [1, 12, 0];
const NINJA_WIN_URL =
  "https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip";

function parseNinjaVersion(output) {
  const match = String(output).match(/(\d+)\.(\d+)\.(\d+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function ninjaVersionAtLeast(version) {
  if (!version) return false;
  for (let i = 0; i < MIN_NINJA_VERSION.length; i += 1) {
    if (version[i] > MIN_NINJA_VERSION[i]) return true;
    if (version[i] < MIN_NINJA_VERSION[i]) return false;
  }
  return true;
}

function findNinjaExecutables(sdkDir) {
  const cmakeRoot = path.join(sdkDir, "cmake");
  if (!pathExists(cmakeRoot)) return [];

  const ninjas = [];
  let entries;
  try {
    entries = fs.readdirSync(cmakeRoot, { withFileTypes: true });
  } catch {
    return [];
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const ninjaExe = path.join(cmakeRoot, entry.name, "bin", "ninja.exe");
    if (fs.existsSync(ninjaExe)) ninjas.push(ninjaExe);
  }
  return ninjas;
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const request = (currentUrl) => {
      https
        .get(currentUrl, (response) => {
          if (
            response.statusCode &&
            response.statusCode >= 300 &&
            response.statusCode < 400 &&
            response.headers.location
          ) {
            request(response.headers.location);
            return;
          }
          if (response.statusCode !== 200) {
            reject(new Error(`Download failed: HTTP ${response.statusCode}`));
            return;
          }
          response.pipe(file);
          file.on("finish", () => {
            file.close(() => resolve());
          });
        })
        .on("error", (err) => {
          fs.unlink(dest, () => reject(err));
        });
    };
    request(url);
  });
}

async function ensureNinjaForWindows(sdkDir) {
  if (process.platform !== "win32") return;

  const ninjas = findNinjaExecutables(sdkDir);
  if (ninjas.length === 0) {
    console.warn(
      "[ensure-android-sdk] No SDK CMake ninja.exe found (install CMake from SDK Manager).",
    );
    return;
  }

  const probe = spawnSync(ninjas[0], ["--version"], { encoding: "utf8" });
  const version = parseNinjaVersion(probe.stdout || probe.stderr || "");
  if (ninjaVersionAtLeast(version)) {
    console.log(
      `[ensure-android-sdk] Ninja ${version ? version.join(".") : "unknown"} OK (${ninjas[0]})`,
    );
    return;
  }

  const tempDir = path.join(os.tmpdir(), "rn-ninja-win");
  const zipPath = path.join(tempDir, "ninja-win.zip");
  const extracted = path.join(tempDir, "ninja.exe");

  try {
    fs.mkdirSync(tempDir, { recursive: true });
    console.log("[ensure-android-sdk] Upgrading SDK ninja.exe to 1.12.1 for Windows long paths...");
    await downloadFile(NINJA_WIN_URL, zipPath);

    const unzip = spawnSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${tempDir.replace(/'/g, "''")}' -Force`,
      ],
      { encoding: "utf8" },
    );
    if (unzip.status !== 0 || !fs.existsSync(extracted)) {
      throw new Error(unzip.stderr || unzip.stdout || "Failed to extract ninja-win.zip");
    }

    for (const ninjaPath of ninjas) {
      fs.copyFileSync(extracted, ninjaPath);
      console.log(`[ensure-android-sdk] Updated ${ninjaPath}`);
    }
  } catch (err) {
    console.warn(
      `[ensure-android-sdk] Could not upgrade ninja.exe: ${err.message}\n` +
        "Enable Windows long paths and/or move the project to a shorter path (e.g. C:\\dev\\detector).",
    );
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

function ndkIsValid(ndkDir) {
  const props = path.join(ndkDir, "source.properties");
  if (!fs.existsSync(props)) return false;
  try {
    return fs.statSync(ndkDir).isDirectory() && fs.statSync(props).size > 0;
  } catch {
    return false;
  }
}

function ensureNdk(sdkDir) {
  const ndkRoot = path.join(sdkDir, "ndk");
  if (!pathExists(ndkRoot)) {
    console.warn(
      `[ensure-android-sdk] NDK not installed.\n` +
        `In Android Studio: Tools → SDK Manager → SDK Tools → check "NDK (Side by side)" ` +
        `→ apply (version ${REQUIRED_NDK_VERSION} or latest).`,
    );
    return;
  }

  let entries;
  try {
    entries = fs.readdirSync(ndkRoot, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const ndkDir = path.join(ndkRoot, entry.name);
    if (!ndkIsValid(ndkDir)) {
      try {
        fs.rmSync(ndkDir, { recursive: true, force: true });
        console.log(`[ensure-android-sdk] Removed incomplete NDK folder: ${entry.name}`);
      } catch {
        console.warn(`[ensure-android-sdk] Could not remove broken NDK folder: ${entry.name}`);
      }
    }
  }

  const requiredDir = path.join(ndkRoot, REQUIRED_NDK_VERSION);
  if (!ndkIsValid(requiredDir)) {
    console.warn(
      `[ensure-android-sdk] NDK ${REQUIRED_NDK_VERSION} is required but not installed.\n` +
        `Android Studio → SDK Manager → SDK Tools → "NDK (Side by side)" → Apply.\n` +
        `Then sync/build again (File → Sync Project with Gradle Files).`,
    );
  } else {
    console.log(`[ensure-android-sdk] NDK ${REQUIRED_NDK_VERSION} OK`);
  }
}

function ensureJava() {
  const javaHome = detectJavaHome();
  if (!javaHome) {
    console.error(
      "[ensure-android-sdk] Java (JDK) not found.\n" +
        "Install Android Studio (includes JBR) or JDK 17, then set JAVA_HOME.\n" +
        "Windows example (Android Studio default):\n" +
        '  setx JAVA_HOME "C:\\Program Files\\Android\\Android Studio\\jbr"',
    );
    process.exit(1);
  }
  console.log(`[ensure-android-sdk] JAVA_HOME=${javaHome}`);
  return javaHome;
}

function runAndroid(javaHome) {
  const javaBin = path.join(javaHome, "bin");
  const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    PATH: `${javaBin}${path.delimiter}${process.env.PATH || ""}`,
  };
  const args = ["expo", "run:android", ...process.argv.slice(2).filter((a) => a !== "--run-android")];
  const result = spawnSync("npx", args, {
    cwd: projectRoot,
    env,
    stdio: "inherit",
    shell: true,
  });
  process.exit(result.status ?? 1);
}

async function main() {
  loadEnvFile();
  require("./patch-expo-gradle.js");
  clearStaleAndroidBuildCache();
  const sdkDir = ensureSdk();
  await ensureNinjaForWindows(sdkDir);
  ensureNdk(sdkDir);
  const javaHome = ensureJava();

  try {
    const zipPath = await ensureGradleDist();
    syncGradleWrapperUrl(zipPath);
  } catch {
    process.exit(1);
  }

  if (process.argv.includes("--run-android")) {
    runAndroid(javaHome);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
