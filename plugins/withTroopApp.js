const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("@expo/config-plugins");

/**
 * After Expo writes the iOS project, install the troop icon set and make the
 * Run action a Release build so the phone gets a standalone app (no Metro).
 */
function withTroopApp(config) {
  return withDangerousMod(config, [
    "ios",
    (mod) => {
      const projectRoot = mod.modRequest.platformProjectRoot;
      const projectName = mod.modRequest.projectName;
      copyIconSet(mod.modRequest.projectRoot, projectRoot, projectName);
      useReleaseRunScheme(projectRoot, projectName);
      keepXcodeprojWorkspace(projectRoot);
      return mod;
    },
  ]);
}

function copyIconSet(repoRoot, iosRoot, projectName) {
  const source = path.join(repoRoot, "assets", "AppIcon.appiconset");
  const destinations = [
    path.join(iosRoot, projectName, "Images.xcassets", "AppIcon.appiconset"),
    path.join(iosRoot, "Images.xcassets", "AppIcon.appiconset"),
  ];
  if (!fs.existsSync(source)) {
    throw new Error(`Missing ${source}. Run python3 scripts/generate-app-icons.py first.`);
  }
  for (const destination of destinations) {
    const parent = path.dirname(destination);
    if (!fs.existsSync(parent)) {
      continue;
    }
    fs.rmSync(destination, { recursive: true, force: true });
    fs.cpSync(source, destination, { recursive: true });
  }
}

function keepXcodeprojWorkspace(iosRoot) {
  const gitignorePath = path.join(iosRoot, ".gitignore");
  if (!fs.existsSync(gitignorePath)) {
    return;
  }
  const text = fs.readFileSync(gitignorePath, "utf8");
  const updated = text
    .replace(/^project\.xcworkspace\n/m, "")
    .replace(/\n{3,}/g, "\n\n");
  if (updated !== text) {
    fs.writeFileSync(gitignorePath, updated);
  }
}

function useReleaseRunScheme(iosRoot, projectName) {
  const schemePath = path.join(
    iosRoot,
    `${projectName}.xcodeproj`,
    "xcshareddata",
    "xcschemes",
    `${projectName}.xcscheme`,
  );
  if (!fs.existsSync(schemePath)) {
    return;
  }
  const xml = fs.readFileSync(schemePath, "utf8");
  const updated = xml.replace(
    /(<LaunchAction\b[^>]*\bbuildConfiguration = ")Debug(")/,
    "$1Release$2",
  );
  if (updated === xml) {
    throw new Error(`Could not switch ${schemePath} Run action to Release.`);
  }
  fs.writeFileSync(schemePath, updated);
}

module.exports = withTroopApp;
