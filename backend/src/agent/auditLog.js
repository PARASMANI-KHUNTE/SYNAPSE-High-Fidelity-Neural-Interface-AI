import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import logger from "../utils/logger.js";

export const writeAuditLog = async ({
  sessionId = "",
  userId = "",
  tool,
  action = "execute",
  input = null,
  output = null,
  policyDecision = "allowed",
  durationMs = 0,
  error = null
}) => {
  if (mongoose.connection.readyState !== 1) {
    logger.debug({ tool, action }, "Skipping audit log write because Mongo is not connected");
    return;
  }

  try {
    await AuditLog.create({
      sessionId,
      userId,
      tool,
      action,
      input,
      output,
      policyDecision,
      durationMs,
      error
    });
  } catch (err) {
    logger.warn({ err, tool, action }, "Failed to persist audit log");
  }
};

export const getUserAuditLogs = async ({
  userId,
  page = 1,
  limit = 20,
  tool = "",
  policyDecision = ""
} = {}) => {
  const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));

  if (mongoose.connection.readyState !== 1 || !userId) {
    return {
      logs: [],
      total: 0,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: 1
    };
  }

  const filter = { userId: String(userId) };
  if (tool && typeof tool === "string") {
    filter.tool = tool.trim();
  }
  if (policyDecision && ["allowed", "denied", "confirmed"].includes(policyDecision)) {
    filter.policyDecision = policyDecision;
  }

  const skip = (parsedPage - 1) * parsedLimit;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    AuditLog.countDocuments(filter)
  ]);

  return {
    logs,
    total,
    page: parsedPage,
    limit: parsedLimit,
    totalPages: Math.max(1, Math.ceil(total / parsedLimit))
  };
};

export default { writeAuditLog, getUserAuditLogs };
