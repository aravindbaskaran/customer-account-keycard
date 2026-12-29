import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function validateReleaseMetadata({ pkg, lock, readme, changelog, nvmrc }) {
  const versions = {
    "package.json": pkg.version,
    "package-lock.json": lock.version,
    "package-lock.json root package": lock.packages?.[""]?.version,
  };
  for (const [source, version] of Object.entries(versions)) {
    if (version !== pkg.version) {
      throw new Error(`${source} version ${JSON.stringify(version)} does not match package.json version ${pkg.version}`);
    }
  }

  const readmeVersion = readme.match(/^## Latest: v([0-9]+\.[0-9]+\.[0-9]+)$/m)?.[1];
  if (readmeVersion !== pkg.version) {
    throw new Error(`README Latest version ${JSON.stringify(readmeVersion)} does not match package.json version ${pkg.version}`);
  }

  const changelogVersion = changelog.match(/^## \[([0-9]+\.[0-9]+\.[0-9]+)\] - \d{4}-\d{2}-\d{2}$/m)?.[1];
  if (changelogVersion !== pkg.version) {
    throw new Error(`CHANGELOG latest version ${JSON.stringify(changelogVersion)} does not match package.json version ${pkg.version}`);
  }

  const engine = lock.packages?.[""]?.engines?.node;
  if (engine !== pkg.engines?.node) {
    throw new Error(`package-lock.json Node engine ${JSON.stringify(engine)} does not match package.json engine ${JSON.stringify(pkg.engines?.node)}`);
  }

  const nodeFloors = [...pkg.engines.node.matchAll(/\^(\d+\.\d+\.\d+)/g)].map((match) => match[1]);
  if (nodeFloors.length === 0) throw new Error("package.json does not declare a secure Node patch floor");
  const missingReadmeFloors = nodeFloors.filter((version) => !readme.includes(version));
  if (missingReadmeFloors.length) {
    throw new Error(`README does not document Node floors: ${missingReadmeFloors.join(", ")}`);
  }

  const localNode = nvmrc.trim();
  if (localNode !== nodeFloors.at(-1)) {
    throw new Error(`.nvmrc ${JSON.stringify(localNode)} does not match the newest Node floor ${nodeFloors.at(-1)}`);
  }
}

function readReleaseMetadata(root) {
  return {
    pkg: JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")),
    lock: JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8")),
    readme: readFileSync(resolve(root, "README.md"), "utf8"),
    changelog: readFileSync(resolve(root, "CHANGELOG.md"), "utf8"),
    nvmrc: readFileSync(resolve(root, ".nvmrc"), "utf8"),
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const metadata = readReleaseMetadata(process.cwd());
  validateReleaseMetadata(metadata);
  console.log(`release metadata is consistent for v${metadata.pkg.version}`);
}
