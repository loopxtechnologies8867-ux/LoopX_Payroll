import { Router } from "express";
import { Prisma } from "../../generated/prisma";
import { prisma } from "../lib/prisma";
import { authenticateToken, authorizeRoles } from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/runs",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN", "ADMIN", "FINANCE"),
  async (_req, res) => {
    const runs = await prisma.payrollRun.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { items: true } } },
    });
    return res.json({ success: true, runs });
  }
);

router.get(
  "/runs/:id",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN", "ADMIN", "FINANCE"),
  async (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const run = await prisma.payrollRun.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            employee: {
              select: { employeeCode: true, firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });

    if (!run) {
      return res.status(404).json({ success: false, message: "Payroll run not found." });
    }
    return res.json({ success: true, run });
  }
);

router.post(
  "/calculate",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN", "ADMIN", "FINANCE"),
  async (req, res) => {
    const { period, workingDays, runId } = req.body;
    const parsedWorkingDays = Number(workingDays);

    if (
      typeof period !== "string" ||
      !/^\d{4}-\d{2}$/.test(period) ||
      !Number.isInteger(parsedWorkingDays) ||
      parsedWorkingDays < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Period (YYYY-MM) and a valid workingDays value are required.",
      });
    }

    const [year, month] = period.split("-").map(Number);
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    const employees = await prisma.employee.findMany({
      where: { status: "ACTIVE" },
      include: {
        attendance: {
          where: { attendanceDate: { gte: start, lt: end } },
          select: { status: true },
        },
      },
    });

    const items = employees.flatMap((employee) => {
      if (!employee.salaryModel) return [];
      const attendanceDays = employee.attendance.filter(
        (entry) => entry.status === "PRESENT" || entry.status === "HALF_DAY"
      ).length;
      const payableDays =
        employee.attendance.find((entry) => entry.status === "HALF_DAY") ? attendanceDays - 0.5 : attendanceDays;
      const gross =
        employee.salaryModel === "MONTHLY"
          ? Number(employee.grossSalary || 0) * payableDays / parsedWorkingDays
          : employee.salaryModel === "DAILY"
            ? Number(employee.dailyRate || 0) * payableDays
            : employee.salaryModel === "HOURLY"
              ? Number(employee.hourlyRate || 0) * payableDays * 8
              : Number(employee.grossSalary || 0);

      return [{
        employeeId: employee.id,
        salaryModel: employee.salaryModel,
        attendanceDays,
        grossPay: new Prisma.Decimal(gross.toFixed(2)),
      }];
    });

    const totalGross = items.reduce((sum, item) => sum.add(item.grossPay), new Prisma.Decimal(0));
    const run = await prisma.payrollRun.upsert({
      where: { runId: runId || `${period}-${Date.now()}` },
      update: {
        period,
        workingDays: parsedWorkingDays,
        status: "DRAFT",
        totalGross,
        finalizedAt: null,
        items: {
          deleteMany: {},
          create: items,
        },
      },
      create: {
        runId: runId || `${period}-${Date.now()}`,
        period,
        workingDays: parsedWorkingDays,
        totalGross,
        items: { create: items },
      },
    });

    return res.status(201).json({ success: true, run });
  }
);

router.post(
  "/runs/:id/finalize",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN", "ADMIN", "FINANCE"),
  async (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const run = await prisma.payrollRun.update({
      where: { id },
      data: { status: "FINALIZED", finalizedAt: new Date() },
    });
    return res.json({ success: true, run });
  }
);

export default router;
