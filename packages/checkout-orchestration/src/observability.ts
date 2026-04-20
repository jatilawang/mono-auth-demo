const emitCheckoutWorkerLog = (
  event: string,
  level: "error" | "info" = "info",
  context: Record<string, unknown> = {},
) => {
  const output = JSON.stringify({
    event,
    level,
    service: "checkout-worker",
    timestamp: new Date().toISOString(),
    ...context,
  });

  if (level === "error") {
    console.error(output);
    return;
  }

  console.log(output);
};

export const logCheckoutWorkerEvent = emitCheckoutWorkerLog;
