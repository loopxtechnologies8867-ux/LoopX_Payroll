
import { Router } from "express";
import { prisma } from "../lib/prisma";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/dashboard",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  async (_req, res) => {
    try {
      const [
        totalEmployees,
        activeEmployees,
        totalClients,
        totalAllocations,
        totalAttendance,
        totalUsers,
      ] = await Promise.all([
        prisma.employee.count(),
        prisma.employee.count({
          where: { status: "ACTIVE" },
        }),
        prisma.client.count(),
        prisma.allocation.count(),
        prisma.attendance.count(),
        prisma.user.count(),
      ]);

      return res.json({
        success: true,
        message: "Super Admin dashboard data retrieved",
        dashboard: {
          totalEmployees,
          activeEmployees,
          totalClients,
          totalAllocations,
          totalAttendance,
          totalUsers,
        },
      });
    } catch (error) {
      console.error("Dashboard error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load dashboard data",
      });
    }
  }
);

export default router;
