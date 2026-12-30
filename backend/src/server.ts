import employeeRoutes from "./routes/employee.routes";
import superAdminRoutes from "./routes/super-admin.routes";
import {
  authenticateToken,
  authorizeRoles,
} from "./middleware/auth.middleware";
import authRoutes from "./routes/auth.routes";
import payrollRoutes from "./routes/payroll.routes";
import "dotenv/config";
import express from "express";
import cors from "cors";
import { prisma } from "./lib/prisma";
import path from "path";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/employees", employeeRoutes);

// Protected API - Login required
app.get(
  "/api/protected",
  authenticateToken,
  (req, res) => {
    res.json({
      success: true,
      message: "You are authenticated successfully!",
    });
  }
);
if (process.env.NODE_ENV !== "production") {
  app.get("/", (_req, res) => {
    res.json({
      success: true,
      message: "Welcome to LoopX Payroll API",
    });
  });
}

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      server: "running",
      database: "connected",
    });
  } catch {
    res.status(500).json({
      success: false,
      database: "disconnected",
    });
  }
});

if (process.env.NODE_ENV === "production") {
  const frontendDist = path.resolve(__dirname, "../../dist");
  app.use(express.static(frontendDist));
  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(
    `LoopX Payroll API running at http://localhost:${PORT}`
  );
});
