import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getUserAuditLogs } from "../agent/auditLog.js";

const router = express.Router();

router.get("/audit", requireAuth, async (req, res) => {
  try {
    const { page, limit, tool, policyDecision } = req.query;
    const result = await getUserAuditLogs({
      userId: req.auth.userId,
      page,
      limit,
      tool: typeof tool === "string" ? tool : "",
      policyDecision: typeof policyDecision === "string" ? policyDecision : ""
    });
    return res.json(result);
  } catch (err) {
    console.error("Agent audit route error:", err.message);
    return res.status(500).json({ error: "Failed to load audit logs" });
  }
});

export default router;
