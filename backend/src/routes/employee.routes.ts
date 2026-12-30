
import { Router } from "express";
import { prisma } from "../lib/prisma";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

// POST: Add New Employee
router.post(
  "/",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN", "ADMIN", "HR"),
  async (req, res) => {
    try {
      const {
        employeeCode,
        firstName,
        lastName,
        phone,
        email,
        designation,
        joiningDate,
        salaryModel,
        grossSalary,
        dailyRate,
        hourlyRate,
      } = req.body;

      // Validate required fields
      if (
        !employeeCode ||
        !firstName ||
        !email ||
        !joiningDate
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Employee code, first name, email and joining date are required.",
        });
      }

      // Validate joining date
      const parsedJoiningDate = new Date(joiningDate);

      if (Number.isNaN(parsedJoiningDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid joining date.",
        });
      }

      // Create employee
      const employee = await prisma.employee.create({
        data: {
          employeeCode: String(employeeCode).trim(),
          firstName: String(firstName).trim(),
          lastName: lastName ? String(lastName).trim() : null,
          phone: phone ? String(phone).trim() : null,
          email: String(email).trim().toLowerCase(),
          designation: designation
            ? String(designation).trim()
            : null,
          joiningDate: parsedJoiningDate,
          salaryModel: salaryModel || null,
          grossSalary: grossSalary == null ? null : String(grossSalary),
          dailyRate: dailyRate == null ? null : String(dailyRate),
          hourlyRate: hourlyRate == null ? null : String(hourlyRate),
        },
      });

      return res.status(201).json({
        success: true,
        message: "Employee created successfully.",
        employee,
      });
    } catch (error: any) {
      // Handle duplicate employee code or email
      if (error.code === "P2002") {
        return res.status(409).json({
          success: false,
          message: "Employee code or email already exists.",
        });
      }

      console.error("Add employee error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create employee.",
      });
    }
  }
);

export default router;
