import { execFileSync, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const nativeDir = process.env.FORGE_QA_NATIVE_DIR;
const state = resolve(nativeDir ?? ".visual-qa");
const localHost = "127.0.0.1";
const appPort = 3187;
const api = "http://127.0.0.1:54321";
const inviteCode = "48261037";
// The same checkout can resume its data, and another checkout gets a different stack.
const project = "forge-qa-" + createHash("sha256").update(state).digest("hex").slice(0, 12);
const socket = process.env.FORGE_QA_DOCKER_SOCKET ?? "/var/run/docker.sock";
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  TMPDIR: process.env.TMPDIR,
  DOCKER_HOST: "unix://" + socket,
  SUPABASE_HOME: join(state, nativeDir ? "cache" : "cli"),
  SUPABASE_EXPERIMENTAL_STACK: nativeDir ? "1" : "0",
  SUPABASE_USE_SLIM_IMAGES: "1",
  NEXT_TELEMETRY_DISABLED: "1",
};
const docker = (...args) => execFileSync("docker", args, { env, encoding: "utf8" }).trim();
const cli = (...args) =>
  execFileSync("supabase", ["--workdir", state, ...args], { env, encoding: "utf8" }).trim();

function expectPublishedPort(service, internal, port) {
  const bindings = docker("port", `supabase_${service}_${project}`, String(internal));
  if (!bindings.split("\n").some(line => line === `127.0.0.1:${port}` || line === `0.0.0.0:${port}`)) {
    throw new Error(`Expected the QA ${service} container to own port ${port}`);
  }
}

function startDatabase() {
  const source = resolve("../supabase");
  const config = readFileSync(join(source, "config.toml"), "utf8");
  if (!/^project_id = "[^"]+"$/m.test(config)) {
    throw new Error("Cannot isolate Supabase without a project_id in the repository config");
  }
  const qaConfig = join(state, "supabase");
  mkdirSync(qaConfig, { recursive: true, mode: 0o700 });
  let localConfig = config.replace(/^project_id = "[^"]+"$/m, `project_id = "${project}"`);
  if (nativeDir) localConfig = localConfig.replace(/^\[inbucket\]$/m, "[local_smtp]");
  writeFileSync(join(qaConfig, "config.toml"), localConfig);
  const migrations = join(qaConfig, "migrations");
  if (!existsSync(migrations)) symlinkSync(join(source, "migrations"), migrations, "dir");

  console.log("Starting local Supabase project " + project);
  if (nativeDir) {
    const result = JSON.parse(cli("stack", "start", "--runtime", "native", "--eager",
      "-x", "realtime,functions,studio,mail,analytics,pooler", "--output-format", "json"));
    if (result.runtime !== "native") throw new Error("Expected a native Supabase stack");
    const status = verifyEndpoints(result.env);
    // Native stack start initializes Supabase services without applying app migrations.
    cli("migration", "up", "--local");
    return status;
  }

  cli("start", "-x", "studio,logflare,postgres-meta,vector,realtime,imgproxy,edge-runtime,mailpit,supavisor");
  expectPublishedPort("kong", 8000, 54321);
  expectPublishedPort("db", 5432, 54322);
  return verifyEndpoints(JSON.parse(cli("status", "-o", "json")));
}

function verifyEndpoints(status) {
  const db = new URL(status.DB_URL);
  if (status.API_URL !== api || db.protocol !== "postgresql:" ||
      db.host !== "127.0.0.1:54322" || db.pathname !== "/postgres" ||
      !status.ANON_KEY || !status.SERVICE_ROLE_KEY) {
    throw new Error("Supabase did not return the expected local endpoints and keys");
  }
  return status;
}

async function seed(serviceKey, anonKey) {
  const options = {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error" }) },
  };
  const admin = createClient(api, serviceKey, options);
  const auth = createClient(api, anonKey, options);
  const accounts = join(state, "accounts.json");
  if (!existsSync(accounts)) {
    writeFileSync(accounts, JSON.stringify({
      coach: { email: "qa-coach@example.com", password: randomUUID() },
      athlete: { email: "qa-athlete@example.com", password: randomUUID() },
    }, null, 2) + "\n", { mode: 0o600 });
  }

  for (const [role, credentials] of Object.entries(JSON.parse(readFileSync(accounts, "utf8")))) {
    const signedIn = await auth.auth.signInWithPassword(credentials);
    const { data, error } = signedIn.error
      ? await admin.auth.admin.createUser({
          ...credentials,
          email_confirm: true,
          user_metadata: { role, full_name: `QA ${role}` },
        })
      : signedIn;
    if (error) throw new Error(`Could not seed the QA ${role}. To restore the fixtures, run pnpm qa:reset.`, { cause: error });
    if (role === "coach") {
      await admin.from("profiles").update({ invite_code: inviteCode })
        .eq("id", data.user.id).select("id").single().throwOnError();
    }
  }
}

async function main() {
  if (!nativeDir && (!socket.startsWith("/") || !existsSync(socket))) {
    throw new Error("Set FORGE_QA_DOCKER_SOCKET to an existing local Unix Docker socket");
  }

  const action = process.argv[2];
  if (action === "stop" || action === "reset") {
    if (!existsSync(join(state, "supabase", "config.toml"))) return;
    if (nativeDir) {
      if (action === "reset") cli("stack", "destroy", "--yes");
      else cli("stack", "stop");
    } else {
      const args = ["stop", "--project-id", project];
      if (action === "reset") args.push("--no-backup");
      cli(...args);
    }
    console.log(action === "reset" ? "QA database reset. Run pnpm qa to seed again." : "QA database stopped.");
    return;
  }
  if (action) throw new Error("Expected start (the default), stop, or reset");
  for (const file of [".env", ".env.local", ".env.development", ".env.development.local"]) {
    if (existsSync(file)) throw new Error(`Use a clean worktree for browser QA. Next would load ${file}.`);
  }

  const status = startDatabase();
  await seed(status.SERVICE_ROLE_KEY, status.ANON_KEY);
  console.log(`Open http://${localHost}:${appPort} in Chrome or Chromium.`);
  console.log(`Synthetic logins are in ${join(state, "accounts.json")}. Coach invite code is ${inviteCode}.`);

  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", localHost, "-p", String(appPort)], {
    env: {
      ...env,
      NEXT_PUBLIC_SUPABASE_URL: api,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
    },
    stdio: "inherit",
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => child.kill(signal));
  }
  child.once("error", error => { console.error(error.message); process.exitCode = 1; });
  child.once("exit", code => { process.exitCode = code ?? 0; });
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
