import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const composeArgs = [
  "compose",
  "-f",
  "docker-compose.yml",
  "-f",
  "docker-compose.prod.yml",
];

const maxAttempts = 15;
const attemptDelayMs = 1_000;
const requiredHealthyStreak = 3;

const readComposeServices = () => {
  const output = execFileSync(
    "docker",
    [...composeArgs, "ps", "--format", "json"],
    { encoding: "utf8" },
  ).trim();

  if (!output) {
    return [];
  }

  return output
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
};

const readComposeLogs = (service) =>
  execFileSync("docker", [...composeArgs, "logs", "--tail=50", service], {
    encoding: "utf8",
  });

let healthyStreak = 0;

for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
  const services = readComposeServices();
  const worker = services.find((service) => service.Service === "checkout-worker");
  const temporal = services.find((service) => service.Service === "temporal");

  if (!worker) {
    throw new Error("Service checkout-worker tidak ditemukan pada docker compose ps.");
  }

  if (worker.State === "running" && temporal?.State === "running") {
    healthyStreak += 1;

    if (healthyStreak >= requiredHealthyStreak) {
      console.log(
        JSON.stringify({
          attempt,
          checkoutWorkerStatus: worker.Status,
          healthyStreak,
          status: "ok",
          temporalStatus: temporal.Status,
        }),
      );
      process.exit(0);
    }
  } else {
    healthyStreak = 0;
  }

  if (attempt < maxAttempts) {
    await delay(attemptDelayMs);
  }
}

const services = readComposeServices();
const worker = services.find((service) => service.Service === "checkout-worker");

console.error(
  JSON.stringify(
    {
      checkoutWorkerState: worker?.State ?? "missing",
      checkoutWorkerStatus: worker?.Status ?? "missing",
      logs: worker ? readComposeLogs("checkout-worker") : "",
      status: "error",
    },
    null,
    2,
  ),
);

process.exit(1);
