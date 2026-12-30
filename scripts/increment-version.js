const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const bump = process.argv[2];

if (!["major", "minor", "patch"].includes(bump) || process.argv.length !== 3) {
  console.error("Usage: npm run version:increment -- <major|minor|patch>");
  process.exit(1);
}

function runGit(args, allowFailure) {
  const result = spawnSync("git", args, {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
  });

  if (result.error) {
    throw new Error(`Could not run git: ${result.error.message}`);
  }

  if (result.status !== 0 && !allowFailure) {
    throw new Error((result.stderr || result.stdout || "Git command failed").trim());
  }

  return result;
}

function parseVersion(value, source) {
  if (typeof value !== "string" || !/^\d+\.\d+\.\d+$/.test(value)) {
    throw new Error(`${source} must contain a numeric MAJOR.MINOR.PATCH version`);
  }
  return value.split(".").map(Number);
}

function versionFromPackageJson(contents, source) {
  let parsed;
  try {
    parsed = JSON.parse(contents);
  } catch (error) {
    throw new Error(`${source} is not valid JSON: ${error.message}`);
  }
  parseVersion(parsed.version, source);
  return parsed.version;
}

function nextVersionOf(version) {
  const parts = parseVersion(version, "package.json");
  if (bump === "major") return `${parts[0] + 1}.0.0`;
  if (bump === "minor") return `${parts[0]}.${parts[1] + 1}.0`;
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

function headerName(line) {
  const match = /^### \[([^\]]+)\](?:\s+-\s+.*)?$/.exec(line);
  return match ? match[1] : null;
}

function updateChangelog(readme, previousVersion, nextVersion, date) {
  const changelogHeading = "## Changelog";
  const headingIndex = readme.indexOf(changelogHeading);
  if (headingIndex < 0) throw new Error("README.md has no ## Changelog section");

  const newline = readme.includes("\r\n") ? "\r\n" : "\n";
  const prefix = readme.slice(0, headingIndex + changelogHeading.length);
  const lines = readme.slice(headingIndex + changelogHeading.length)
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+$/, ""));
  const firstSection = lines.findIndex((line) => line.startsWith("### "));
  if (firstSection < 0) throw new Error("README.md changelog has no release sections");

  const intro = lines.slice(0, firstSection).join(newline).trim();
  const blocks = [];
  for (let index = firstSection; index < lines.length;) {
    if (!lines[index].startsWith("### ")) {
      throw new Error("Unexpected content between README.md changelog sections");
    }

    const start = index;
    index += 1;
    while (index < lines.length && !lines[index].startsWith("### ")) index += 1;
    blocks.push({
      name: headerName(lines[start]),
      heading: lines[start],
      body: lines.slice(start + 1, index).join(newline).trim(),
    });
  }

  const previous = blocks.filter((block) => block.name === previousVersion);
  if (previous.length !== 1) {
    throw new Error(`Expected exactly one README.md entry for ${previousVersion}`);
  }
  if (blocks.some((block) => block.name === nextVersion)) {
    throw new Error(`README.md already has an entry for ${nextVersion}; refusing to duplicate it`);
  }

  const unreleased = blocks.filter((block) => block.name === "Unreleased");
  const released = blocks.filter((block) => block.name === "Released");
  if (unreleased.length > 1 || released.length > 1) {
    throw new Error("README.md changelog has duplicate Unreleased or Released sections");
  }

  const previousBlock = previous[0];
  const withoutPrevious = blocks.filter((block) => block !== previousBlock);
  let unreleasedBlock = withoutPrevious.find((block) => block.name === "Unreleased");
  let releasedBlock = withoutPrevious.find((block) => block.name === "Released");
  const releasedIndex = releasedBlock ? withoutPrevious.indexOf(releasedBlock) : withoutPrevious.length;
  const otherBlocks = withoutPrevious.filter(
    (block) => block !== unreleasedBlock && block !== releasedBlock,
  );
  const beforeReleased = otherBlocks.filter(
    (block) => withoutPrevious.indexOf(block) < releasedIndex,
  );
  const afterReleased = otherBlocks.filter(
    (block) => withoutPrevious.indexOf(block) > releasedIndex,
  );

  if (!unreleasedBlock) unreleasedBlock = { name: "Unreleased", heading: "### [Unreleased]", body: "" };
  if (!releasedBlock) releasedBlock = { name: "Released", heading: "### [Released]", body: "" };

  const newRelease = {
    name: nextVersion,
    heading: `### [${nextVersion}] - ${date}`,
    body: "- TBD",
  };
  const orderedBlocks = [
    unreleasedBlock,
    newRelease,
    ...beforeReleased,
    releasedBlock,
    previousBlock,
    ...afterReleased,
  ];
  const rendered = orderedBlocks.map((block) =>
    block.body ? `${block.heading}${newline}${block.body}` : block.heading,
  ).join(`${newline}${newline}`);

  return `${prefix}${newline}${newline}${intro ? `${intro}${newline}${newline}` : ""}${rendered}${newline}`;
}

function findPreviousVersionCommit(version) {
  const headPackage = runGit(["show", "HEAD:package.json"], true);
  if (headPackage.status === 0 && versionFromPackageJson(headPackage.stdout, "HEAD:package.json") === version) {
    return runGit(["rev-parse", "HEAD"]).stdout.trim();
  }

  const commits = runGit(["log", "--format=%H", "--", "package.json"]).stdout
    .split(/\r?\n/)
    .filter(Boolean);
  for (const commit of commits) {
    const contents = runGit(["show", `${commit}:package.json`], true);
    if (contents.status !== 0) continue;
    if (versionFromPackageJson(contents.stdout, `${commit}:package.json`) === version) return commit;
  }
  throw new Error(`Could not find a commit on the current branch with package.json version ${version}`);
}

function localTagExists(tag) {
  return runGit(["show-ref", "--verify", "--quiet", `refs/tags/${tag}`], true).status === 0;
}

function main() {
  const dirtyTargets = runGit([
    "status",
    "--porcelain",
    "--",
    "package.json",
    "package-lock.json",
    "README.md",
  ]).stdout.trim();
  if (dirtyTargets) {
    throw new Error("package.json, package-lock.json, or README.md has local changes; commit or stash those files first");
  }

  const packagePath = path.join(root, "package.json");
  const lockPath = path.join(root, "package-lock.json");
  const readmePath = path.join(root, "README.md");
  const packageData = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  const previousVersion = packageData.version;
  parseVersion(previousVersion, "package.json");
  const nextVersion = nextVersionOf(previousVersion);
  const tag = `release-${previousVersion}`;

  const lockExists = fs.existsSync(lockPath);
  const lockData = lockExists ? JSON.parse(fs.readFileSync(lockPath, "utf8")) : null;
  if (lockExists && (!lockData.packages || !lockData.packages[""])) {
    throw new Error("package-lock.json is missing packages[\"\"]");
  }
  const readme = fs.readFileSync(readmePath, "utf8");
  const date = new Date();
  const localDate = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  const nextReadme = updateChangelog(readme, previousVersion, nextVersion, localDate);

  const remotes = runGit(["remote"]).stdout.split(/\r?\n/).filter(Boolean);
  const hasOrigin = remotes.includes("origin");
  let remoteTagExists = false;
  let targetCommit = null;
  if (hasOrigin) {
    const remoteCheck = runGit(["ls-remote", "--tags", "origin", `refs/tags/${tag}`], true);
    if (remoteCheck.status !== 0) {
      throw new Error(`Could not check whether ${tag} exists on origin: ${(remoteCheck.stderr || "").trim()}`);
    }
    remoteTagExists = Boolean(remoteCheck.stdout.trim());
  }
  const existingLocalTag = localTagExists(tag);
  if (!existingLocalTag && !remoteTagExists && hasOrigin) {
    targetCommit = findPreviousVersionCommit(previousVersion);
  }

  packageData.version = nextVersion;
  fs.writeFileSync(packagePath, `${JSON.stringify(packageData, null, 2)}\n`);
  if (lockExists) {
    lockData.version = nextVersion;
    lockData.packages[""].version = nextVersion;
    fs.writeFileSync(lockPath, `${JSON.stringify(lockData, null, 2)}\n`);
  }
  fs.writeFileSync(readmePath, nextReadme);

  const diffCheck = runGit(["diff", "--check", "--", "package.json", "package-lock.json", "README.md"], true);
  if (diffCheck.status !== 0) {
    throw new Error(`git diff --check failed:\n${(diffCheck.stderr || diffCheck.stdout).trim()}`);
  }

  console.log(`Updated package version ${previousVersion} -> ${nextVersion}.`);
  console.log(`Updated README.md changelog for ${nextVersion}.`);

  if (existingLocalTag || remoteTagExists) {
    console.log(`${tag} already exists ${existingLocalTag ? "locally" : "on origin"}; left it unchanged.`);
  } else if (!hasOrigin) {
    console.log(`Skipped ${tag}: no origin remote is configured.`);
  } else {
    runGit(["tag", "-a", tag, targetCommit, "-m", `Release ${previousVersion}`]);
    console.log(`Created ${tag} at ${targetCommit}.`);
    const push = runGit(["push", "origin", tag], true);
    if (push.status !== 0) {
      throw new Error(`Created local ${tag}, but pushing it failed:\n${(push.stderr || push.stdout).trim()}`);
    }
    console.log(`Pushed ${tag} to origin.`);
  }
}

try {
  main();
} catch (error) {
  console.error(`Version increment failed: ${error.message}`);
  process.exit(1);
}
