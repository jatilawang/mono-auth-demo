import type { MerchantOpsServiceConfig } from "./config.ts";

const logLevelPriority = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
} as const;

type LogLevel = keyof typeof logLevelPriority;

type LogContext = Record<string, unknown>;

export type Logger = {
  debug: (message: string, context?: LogContext) => void;
  error: (message: string, context?: LogContext) => void;
  info: (message: string, context?: LogContext) => void;
  warn: (message: string, context?: LogContext) => void;
};

const writeLog = (
  configuredLevel: LogLevel,
  level: LogLevel,
  serviceName: string,
  message: string,
  context?: LogContext,
) => {
  if (logLevelPriority[level] < logLevelPriority[configuredLevel]) {
    return;
  }

  const payload = {
    context,
    level,
    message,
    service: serviceName,
    timestamp: new Date().toISOString(),
  };

  const serialized = JSON.stringify(payload);

  if (level === "error") {
    console.error(serialized);
    return;
  }

  console.log(serialized);
};

export const createLogger = (config: MerchantOpsServiceConfig): Logger => ({
  debug: (message, context) =>
    writeLog(config.logLevel, "debug", config.serviceName, message, context),
  error: (message, context) =>
    writeLog(config.logLevel, "error", config.serviceName, message, context),
  info: (message, context) =>
    writeLog(config.logLevel, "info", config.serviceName, message, context),
  warn: (message, context) =>
    writeLog(config.logLevel, "warn", config.serviceName, message, context),
});
