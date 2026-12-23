import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const dexavyrRevision = "680dd74623a6a2d37d84bf2e0cb122f72ca24d4c";
const runtimePin = "979412e528b3d490f07af9b25300b5357739c1d4b6cff1566e55c65233ed30aa";
const dexboardRevision = "79b60f07320bb0e2545e2db92bbcb681721fcb89";
const launcherPin = "e7916dc33203c3d4aa6b25ca4157150efd86cfe312a60a0763834b54258b31ed";
const usage = "Usage: node scripts/bootstrap-tools.mjs [<dexavyr-git-dir> <dexboard-git-dir>] [--dry-run]";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

function requireValid(ok, message) {
  if (!ok) throw new Error(message);
}

function run(program, args, input) {
  const env = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
  return execFileSync(program, args, { input, env, stdio: "pipe", windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
}

function verifySource(path, name, revision) {
  const repo = resolve(path);
  const git = ["--no-replace-objects", "-C", repo];
  let origin;
  try {
    const [bare, prefix] = run("git", [...git, "rev-parse", "--is-bare-repository", "--show-prefix"])
      .toString().split(/\r?\n/);
    requireValid(bare === "true" || bare === "false" && !prefix, "Expected a Git repository root");
    origin = run("git", [...git, "config", "--local", "--get-all", "remote.origin.url"]).toString().trim();
  } catch {
    throw new Error(`Expected a Git source for ${name} at ${repo}. Supply the source path if it lives elsewhere.`);
  }
  const trusted = /^(?:https:\/\/github\.com\/|ssh:\/\/git@github\.com\/|git@github\.com:)sariold\/(dexavyr|dexboard)(?:\.git)?\/?$/i
    .exec(origin);
  requireValid(trusted?.[1].toLowerCase() === name,
    `Untrusted ${name} origin at ${repo}. Use the sariold/${name} checkout or a mirror of that origin.`);

  let type;
  try {
    type = run("git", [...git, "cat-file", "-t", revision]).toString().trim();
  } catch {
    type = "";
  }
  requireValid(type === "commit",
    `Missing pinned ${name} commit ${revision} at ${repo}. Obtain that exact commit from the trusted source.`);
  return git;
}

function requireIgnored(paths) {
  if (!paths.length) return;
  const names = paths.join("\0") + "\0";
  let ignored;
  try {
    ignored = run("git", ["check-ignore", "-z", "--stdin"], names).toString();
  } catch (error) {
    if (error.status !== 1) throw error;
    ignored = "";
  }
  const managed = new Set(ignored.split("\0"));
  const unexpected = paths.find(path => !managed.has(path));
  requireValid(!unexpected, "Tooling path is tracked or not ignored: " + unexpected);
}

function extract(git, revision, folder, paths) {
  mkdirSync(folder);
  const archive = run("git", [...git, "archive", "--format=tar", revision, "--", ...paths]);
  run("tar", ["-xf", "-", "-C", folder], archive);
}

function readLocal(path) {
  let current = ".";
  for (const part of path.split("/")) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (!stat) return null;
    requireValid(current === join(path) ? stat.isFile() : stat.isDirectory(), "Unsafe tooling path " + path);
  }
  return readFileSync(path);
}

function filesIn(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => relative(folder, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
}

async function bootstrap(folder, dexavyr, dexboard, dryRun) {
  const source = join(folder, "dexavyr");
  const launcher = join(folder, "dexboard");
  const staging = join(folder, "consumer");
  extract(dexavyr, dexavyrRevision, source, [
    "scripts", "templates", "docs/agile.md", ".codex/config.toml", ".codex/agents", ".agents/skills", "package.json",
  ]);
  extract(dexboard, dexboardRevision, launcher, [".dexboard", "Open DexBoard.cmd", ":!.dexboard/board.json"]);

  const { requireTaskBranch } = await import(pathToFileURL(join(source, "scripts/github-flow.js")));
  requireTaskBranch();
  requireValid(!readLocal(".dexboard/board.json") && !readLocal("docs/dexavyr/board.json"),
    "Existing standalone or shared board data. Preserve it and resolve the board mode before setup.");

  const release = filesIn(launcher).map(path => [path, readFileSync(join(launcher, path))]);
  const manifest = release.map(([path, bytes]) => digest(bytes) + "  " + path + "\n").join("");
  requireValid(digest(manifest) === launcherPin, "Unexpected DexBoard launcher manifest");

  const project = join(source, "scripts/project.js");
  run("git", ["init", "--quiet", "--initial-branch=chore/tool-bootstrap", staging]);
  run(process.execPath, [project, "init", staging]);
  writeFileSync(join(staging, ".dexavyr/project.json"),
    JSON.stringify({ version: 1, adapter: "codex", skills: [], agents: [] }, null, 2) + "\n");
  run(process.execPath, [project, "install", staging, "--pin=" + runtimePin]);
  run(process.execPath, [project, "doctor", staging, "--pin=" + runtimePin]);

  const ignoreBlock = readFileSync(join(staging, ".gitignore"), "utf8");
  const ignore = readFileSync(".gitignore", "utf8");
  const expectedBlock = ignore.includes("\r\n") ? ignoreBlock.replaceAll("\n", "\r\n") : ignoreBlock;
  requireValid(ignore.startsWith(expectedBlock),
    "Expected the runtime-only Dexavyr ignore block at the start of .gitignore");

  const paths = [
    "AGENTS.md", "docs/dexavyr/adapter.md", "docs/dexavyr/decisions.md", "docs/dexavyr/state.md",
    ...filesIn(join(staging, ".dexavyr")).map(path => ".dexavyr/" + path),
  ];
  const expected = [...paths.map(path => [path, readFileSync(join(staging, path))]), ...release];
  requireIgnored(expected.map(([path]) => path));
  const additions = expected.filter(([path, bytes]) => {
    const existing = readLocal(path);
    requireValid(!existing || existing.equals(bytes), "Conflicting tooling file " + path);
    return !existing;
  });

  console.log("Verified Dexavyr", dexavyrRevision, "and DexBoard", dexboardRevision);
  for (const [path] of additions) console.log("create", path);
  if (!additions.length) console.log("No changes");
  if (dryRun) return;
  for (const [path, bytes] of additions) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: "wx" });
  }
  run(process.execPath, [".dexavyr/runtime/scripts/project.js", "doctor", ".", "--pin=" + runtimePin]);
}

try {
  requireValid(process.versions.node.split(".")[0] === "26", "Use Node.js 26");
  const args = process.argv.slice(2);
  const paths = args.filter(arg => !arg.startsWith("-"));
  const dryRun = args.includes("--dry-run");
  requireValid((paths.length === 0 || paths.length === 2) && paths.length + Number(dryRun) === args.length, usage);
  const [toolRepo, boardRepo] = paths.length ? paths : ["../dexavyr", "../dexboard"];
  const dexavyr = verifySource(toolRepo, "dexavyr", dexavyrRevision);
  const dexboard = verifySource(boardRepo, "dexboard", dexboardRevision);
  const temp = mkdtempSync(join(tmpdir(), "portfolio-tooling-"));
  try {
    await bootstrap(temp, dexavyr, dexboard, dryRun);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
} catch (error) {
  console.error("Bootstrap stopped. " + error.message);
  process.exitCode = 1;
}
