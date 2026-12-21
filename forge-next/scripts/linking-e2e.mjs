import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";

const app = "http://127.0.0.1:3187";
const api = "http://127.0.0.1:54321";
const invite = "48261037";
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  NEXT_TELEMETRY_DISABLED: "1",
};
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { env, encoding: "utf8" }).trim();
// Do not allow Next to load local secrets or rewrite public variables from disk.
for (const file of [
  ".env",
  ".env.local",
  ".env.development",
  ".env.development.local",
]) {
  assert.ok(!existsSync(file), "Run QA in a clean checkout without " + file);
}
assert.equal(
  run("docker", "context", "inspect", "--format", "{{.Endpoints.docker.Host}}"),
  "unix:///var/run/docker.sock",
);

const dir = mkdtempSync(join(tmpdir(), "forge-qa-"));
// Keep the ID below the CLI truncation limit so Docker names match.
const project = "forge-qa-" + randomUUID().slice(0, 18);
const cli = (...args) => run("supabase", "--workdir", dir, ...args);
function startStack() {
  cpSync("../supabase/migrations", join(dir, "supabase/migrations"), {
    recursive: true,
  });
  const config = readFileSync("../supabase/config.toml", "utf8");
  assert.match(config, /^project_id = "[^"]+"$/m);
  writeFileSync(
    join(dir, "supabase/config.toml"),
    config.replace(/^project_id = "[^"]+"$/m, 'project_id = "' + project + '"'),
  );
  cli(
    "start",
    "-x",
    "studio,logflare,postgres-meta,vector,realtime,imgproxy,edge-runtime,mailpit,supavisor",
  );
  // Check that both loopback ports belong to this run before using admin auth.
  for (const [service, internal, external] of [
    ["kong", 8000, 54321],
    ["db", 5432, 54322],
  ]) {
    const bindings = run(
      "docker",
      "port",
      "supabase_" + service + "_" + project,
      String(internal),
    );
    assert.ok(
      bindings
        .split("\n")
        .some(
          (line) =>
            line === "0.0.0.0:" + external || line === "127.0.0.1:" + external,
        ),
    );
  }
  const status = JSON.parse(cli("status", "-o", "json"));
  assert.equal(status.API_URL, api);
  const db = new URL(status.DB_URL);
  assert.ok(
    db.protocol === "postgresql:" &&
      db.host === "127.0.0.1:54322" &&
      db.pathname === "/postgres",
  );
  assert.ok(status.ANON_KEY && status.SERVICE_ROLE_KEY);
  return status;
}

async function seed(key) {
  const client = createClient(api, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (url, init) => fetch(url, { ...init, redirect: "error" }),
    },
  });
  const password = randomUUID();
  for (const role of ["coach", "athlete"]) {
    const { data, error } = await client.auth.admin.createUser({
      email: role + "@example.com",
      password,
      email_confirm: true,
      user_metadata: { role, full_name: "QA " + role },
    });
    if (error) throw error;
    if (role === "coach") {
      await client
        .from("profiles")
        .update({ invite_code: invite })
        .eq("id", data.user.id)
        .select("id")
        .single()
        .throwOnError();
    }
  }
  return password;
}

// Capture the active browser page throughout the real test, without recording sign-in.
let recordingPage;
const frames = [];
let recording;
function record(page) {
  recordingPage = page;
  recording ??= (async () => {
    while (recordingPage) {
      const start = Date.now();
      try {
        const jpeg = await recordingPage.screenshot({ type: "jpeg", quality: 78, timeout: 1500 });
        frames.push(jpeg);
      } catch {
        // Navigation can interrupt a capture. Continue with the next frame.
      }
      await new Promise(resolve => setTimeout(resolve, Math.max(0, 125 - (Date.now() - start))));
    }
  })();
}
const hold = () => new Promise(resolve => setTimeout(resolve, 1250));

const button = (page, name) => page.getByRole("button", { name, exact: true });
async function exercise(browser, password) {
  async function login(role) {
    const context = await browser.newContext({
      baseURL: app,
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    await context.route("**/*", (route) =>
      [app, api].includes(new URL(route.request().url()).origin)
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Sign in/ }).click();
    await page
      .getByRole("textbox", { name: "Email" })
      .fill(role + "@example.com");
    await page.locator("input[type=password]:visible").fill(password);
    await button(page, "Continue").click();
    await page.waitForURL("/" + role);
    console.log("Signed in as", role);
    return page;
  }
  const coach = await login("coach");
  const athlete = await login("athlete");
  await coach.goto("/coach/settings");
  await coach.getByText("No profile fields yet.").waitFor();
  record(coach);
  await button(coach, "Add field").click();
  await coach.getByLabel("Field name").fill("Sport");
  await coach.getByLabel("Required").check();
  await hold();
  await button(coach, "Save field").click();
  await coach.getByText(/^Field saved/).waitFor();

  await hold();
  recordingPage = athlete;
  await hold();
  await athlete.getByLabel("Invite code").fill(invite);
  await button(athlete, "Continue").click();
  const sport = athlete.getByRole("textbox", { name: "Sport · Required" });
  await sport.fill("Rowing");
  await hold();
  await button(athlete, "Submit link request").click();
  await athlete.getByText("Your link request is pending.").waitFor();

  await hold();
  recordingPage = coach;
  await coach.goto("/coach/athletes/pending", { waitUntil: "networkidle" });
  await coach.getByText("QA athlete", { exact: true }).waitFor();
  await hold();
  await button(coach, "Accept").click();
  await coach.getByText("No pending invites").waitFor();
  await hold();
  recordingPage = athlete;
  await athlete.goto("/athlete/settings");
  await athlete.reload();
  await button(athlete, "Unlink coach").waitFor();
  assert.equal(await sport.inputValue(), "Rowing");
  await button(athlete, "Unlink coach").scrollIntoViewIfNeeded();
  await hold();
  await hold();
  await hold();
  recordingPage = undefined;
  await recording;
  execFileSync("ffmpeg", [
    "-loglevel", "error", "-f", "image2pipe", "-framerate", "8", "-i", "-",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", "linking-flow.mp4",
  ], { input: Buffer.concat(frames) });
  console.log("PASS: active coach link and saved Sport answer after reload");
}

let server, browser;
try {
  console.log("Starting disposable Supabase project", project);
  const status = startStack();
  server = spawn(
    "node",
    ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "3187"],
    {
      env: {
        ...env,
        NEXT_PUBLIC_SUPABASE_URL: api,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.once("exit", () => reject(new Error("Next exited before startup")));
    server.stdout.on("data", (chunk) => {
      process.stdout.write(chunk);
      if (chunk.toString().includes("Ready in")) resolve();
    });
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  await exercise(browser, await seed(status.SERVICE_ROLE_KEY));
} finally {
  recordingPage = undefined;
  server?.kill();
  await browser?.close();
  try {
    cli("stop", "--project-id", project, "--no-backup");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
