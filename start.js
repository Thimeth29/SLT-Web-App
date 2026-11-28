import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const apiPort = process.env.PORT || "8080";
const services = [];

const children = [];
let stopping = false;

async function checkService(url, validate) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return await validate(response);
  } catch (error) {
    const expectedUnavailable =
      error.name === "TimeoutError" ||
      error.cause?.code === "ECONNREFUSED" ||
      error.cause?.code === "ECONNRESET";
    if (!expectedUnavailable) {
      console.warn(`Could not check ${url}: ${error.message}`);
    }
    return false;
  }
}

async function apiIsRunning() {
  const healthEndpoint = await checkService(
    `http://localhost:${apiPort}/api/health`,
    async (response) => {
      if (!response.ok) return false;
      const health = await response.json();
      return health.service === "customer-portal-api" && health.status === "ok";
    }
  );
  if (healthEndpoint) return true;

  return checkService(`http://localhost:${apiPort}/api/customers`, async (response) => {
    return response.status === 401;
  });
}

async function frontendIsRunning() {
  return checkService("http://localhost:5173/", async (response) => {
    if (!response.ok) return false;
    const html = await response.text();
    return html.includes("<title>SLTMobitel Data Center");
  });
}

function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null) child.kill("SIGTERM");
  }
}

async function start() {
  if (await apiIsRunning()) {
    console.log(`Backend API already running on port ${apiPort}; reusing it.`);
  } else {
    services.push({
      name: "Backend API",
      directory: "backend",
      args: ["src/index.js"],
    });
  }

  if (await frontendIsRunning()) {
    console.log("Frontend already running on port 5173; reusing it.");
  } else {
    services.push({
      name: "Frontend",
      directory: "frontend",
      args: ["node_modules/vite/bin/vite.js"],
    });
  }

  if (!services.length) {
    console.log("Both app services are already running.");
    return;
  }

  for (const service of services) {
    console.log(`Starting ${service.name}...`);
    const child = spawn(process.execPath, service.args, {
      cwd: path.join(root, service.directory),
      stdio: "inherit",
    });
    children.push(child);
    child.on("error", (error) => {
      console.error(`Could not start ${service.name}: ${error.message}`);
      stop(1);
    });
    child.on("exit", (code, signal) => {
      if (stopping) return;
      console.error(`${service.name} stopped${signal ? ` after ${signal}` : ` with exit code ${code}`}.`);
      stop(code ?? 1);
    });
  }
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

start().catch((error) => {
  console.error(`Could not start the app: ${error.message}`);
  stop(1);
});
