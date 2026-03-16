import { spawn } from "node:child_process";

const init = spawn(process.execPath, ["scripts/db-init.mjs"], {
  stdio: "inherit",
  env: process.env,
});

init.on("exit", (code) => {
  if (code !== 0) {
    process.exit(code ?? 1);
  }

  const nextBin = process.platform === "win32"
    ? "node_modules/next/dist/bin/next"
    : "node_modules/next/dist/bin/next";

  const app = spawn(process.execPath, [nextBin, "start"], {
    stdio: "inherit",
    env: process.env,
  });

  app.on("exit", (appCode) => {
    process.exit(appCode ?? 0);
  });
});
