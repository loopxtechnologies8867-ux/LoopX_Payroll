import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_STATE } from '../data/seedData';
import type {
  EmployeeRecord,
  LeaveRequest,
  LoopXState,
  PortalRole,
  SalaryModel,
} from '../types';
import { calculateHours, formatINR } from '../utils/format';

const STORAGE_KEY = 'loopx_payroll_state_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'warning' | 'info';
}

interface NewEmployeeInput {
  name: string;
  roleTitle: string;
  email: string;
  location: string;
  department: string;
  salaryModel: SalaryModel;
  rate: number;
  client: string | null;
  project: string | null;
}

interface LoopXContextValue {
  state: LoopXState;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  approveAttendanceLog: (id: string) => void;
  rejectAttendanceLog: (id: string, remark: string) => void;
  approveAllPendingClientLogs: () => void;
  hrApproveSubmittedLog: (id: string) => void;
  sendT11Reminder: () => void;
  submitEmployeeAttendance: (workDate: string, checkIn: string, checkOut: string) => void;
  applyLeave: (input: Omit<LeaveRequest, 'id' | 'empCode' | 'employeeName' | 'status' | 'submittedAt'>) => void;
  addEmployee: (input: NewEmployeeInput) => void;
  resolveExceptionForEmployee: (empCode: string) => void;
  finalizePayroll: () => void;
  recordBankTransfer: (reference: string, releaseDate: string) => void;
  generateT11Invoice: () => void;
  recordInvoicePayment: (invoiceId: string, amount: number) => void;
  updateSettings: (updates: Partial<LoopXState['settings']>) => void;
  markNotificationsRead: (portal: PortalRole) => void;
  resetDemoData: () => void;
}

const LoopXContext = createContext<LoopXContextValue | null>(null);

function loadState(): LoopXState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as LoopXState;
    if (!parsed?.employees?.length || !parsed?.settings) return INITIAL_STATE;
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

export function LoopXProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LoopXState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const addNotification = (
    prev: LoopXState,
    portal: PortalRole | 'all',
    title: string,
    description: string
  ) => [
    {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      portal,
      title,
      description,
      timestamp: 'Just now',
      read: false,
    },
    ...prev.notifications,
  ];

  const approveAttendanceLog = (id: string) => {
    setState((prev) => {
      const target = prev.attendanceLogs.find((l) => l.id === id);
      if (!target || target.status !== 'hr_approved') return prev;

      const updatedLogs = prev.attendanceLogs.map((l) =>
        l.id === id ? { ...l, status: 'client_approved' as const } : l
      );

      const hasOtherPending = updatedLogs.some(
        (l) => l.empCode === target.empCode && l.status === 'hr_approved'
      );

      const updatedEmployees = prev.employees.map((e) =>
        e.empCode === target.empCode && !hasOtherPending && e.t11Status === 'pending'
          ? { ...e, t11Status: 'approved' as const }
          : e
      );

      const dayDelta = target.shiftType === 'Half Day' ? 0.5 : 1;
      const updatedProjectDays = {
        ...prev.projectVerifiedDays,
        [target.project]: (prev.projectVerifiedDays[target.project] ?? 0) + dayDelta,
      };

      return {
        ...prev,
        attendanceLogs: updatedLogs,
        employees: updatedEmployees,
        projectVerifiedDays: updatedProjectDays,
        notifications: addNotification(
          prev,
          'admin',
          'T11 Verified Attendance',
          `${target.employeeName} (${target.workDate}) approved by T11 Learning Hub.`
        ),
      };
    });
    pushToast('Attendance entry verified and approved by T11.', 'success');
  };

  const rejectAttendanceLog = (id: string, remark: string) => {
    const cleanRemark = remark.trim() || 'Returned by T11 for shift log clarification.';
    setState((prev) => {
      const target = prev.attendanceLogs.find((l) => l.id === id);
      if (!target) return prev;

      const updatedLogs = prev.attendanceLogs.map((l) =>
        l.id === id
          ? { ...l, status: 'revision_required' as const, remark: cleanRemark }
          : l
      );

      const updatedEmployees = prev.employees.map((e) =>
        e.empCode === target.empCode ? { ...e, t11Status: 'revision' as const } : e
      );

      return {
        ...prev,
        attendanceLogs: updatedLogs,
        employees: updatedEmployees,
        revisionRemarks: [
          {
            id: `rem-${Date.now()}`,
            empCode: target.empCode,
            employeeName: target.employeeName,
            date: target.workDate,
            message: cleanRemark,
          },
          ...prev.revisionRemarks,
        ],
        notifications: addNotification(
          prev,
          'admin',
          'Attendance Returned for Revision',
          `${target.employeeName} (${target.workDate}): ${cleanRemark}`
        ),
      };
    });
    pushToast('Log returned to LoopX HR with revision remarks.', 'warning');
  };

  const approveAllPendingClientLogs = () => {
    let count = 0;
    setState((prev) => {
      const pending = prev.attendanceLogs.filter((l) => l.status === 'hr_approved');
      count = pending.length;
      if (count === 0) return prev;

      const pendingEmpCodes = new Set(pending.map((p) => p.empCode));
      const updatedProjectDays = { ...prev.projectVerifiedDays };
      pending.forEach((log) => {
        const delta = log.shiftType === 'Half Day' ? 0.5 : 1;
        updatedProjectDays[log.project] = (updatedProjectDays[log.project] ?? 0) + delta;
      });

      return {
        ...prev,
        attendanceLogs: prev.attendanceLogs.map((l) =>
          l.status === 'hr_approved' ? { ...l, status: 'client_approved' as const } : l
        ),
        employees: prev.employees.map((e) =>
          pendingEmpCodes.has(e.empCode) && e.t11Status === 'pending'
            ? { ...e, t11Status: 'approved' as const }
            : e
        ),
        projectVerifiedDays: updatedProjectDays,
        notifications: addNotification(
          prev,
          'finance',
          'T11 Batch Verification Complete',
          `${count} attendance logs verified and cleared for March 2027 payroll.`
        ),
      };
    });
    if (count > 0) {
      pushToast(`Approved all ${count} pending T11 attendance entries.`, 'success');
    } else {
      pushToast('No pending logs remain in the verification queue.', 'info');
    }
  };

  const hrApproveSubmittedLog = (id: string) => {
    setState((prev) => {
      const target = prev.attendanceLogs.find((l) => l.id === id);
      if (!target) return prev;
      return {
        ...prev,
        attendanceLogs: prev.attendanceLogs.map((l) =>
          l.id === id ? { ...l, status: 'hr_approved' as const, remark: undefined } : l
        ),
        employees: prev.employees.map((e) =>
          e.empCode === target.empCode && e.t11Status === 'revision'
            ? { ...e, t11Status: 'pending' as const }
            : e
        ),
        notifications: addNotification(
          prev,
          'client',
          'New Log Ready for T11 Review',
          `${target.employeeName} (${target.workDate}) cleared by LoopX HR.`
        ),
      };
    });
    pushToast('Approved by LoopX HR and forwarded to T11 verification.', 'success');
  };

  const sendT11Reminder = () => {
    setState((prev) => {
      const pendingCount = prev.attendanceLogs.filter((l) => l.status === 'hr_approved').length;
      return {
        ...prev,
        notifications: addNotification(
          prev,
          'client',
          'Cutoff Reminder from LoopX Admin',
          `Please verify ${pendingCount} remaining HR-approved logs before ${prev.settings.cutoffDate}.`
        ),
      };
    });
    pushToast('Verification reminder sent to Vikram Desai (T11 Learning Hub).', 'info');
  };

  const submitEmployeeAttendance = (workDate: string, checkIn: string, checkOut: string) => {
    const hours = calculateHours(checkIn, checkOut);
    if (hours <= 0) {
      pushToast('Check-out time must be later than check-in time.', 'warning');
      return;
    }
    const shiftType = hours < 6 ? 'Half Day' : 'Present';
    setState((prev) => ({
      ...prev,
      attendanceLogs: [
        {
          id: `att-${Date.now()}`,
          empCode: 'LX-EMP-001',
          employeeName: 'Rajkumar Nair',
          client: 'T11 Learning Hub',
          project: 'T11 Assessment API',
          workDate,
          checkIn,
          checkOut,
          shiftType,
          hours,
          status: 'submitted',
        },
        ...prev.attendanceLogs,
      ],
      notifications: addNotification(
        prev,
        'admin',
        'Employee Attendance Submitted',
        `Rajkumar Nair submitted ${workDate} (${hours.toFixed(1)} hrs) for HR review.`
      ),
    }));
    pushToast(`Logged ${hours.toFixed(1)} hrs for ${workDate}. Sent to LoopX HR.`, 'success');
  };

  const applyLeave: LoopXContextValue['applyLeave'] = (input) => {
    setState((prev) => {
      const newBalance = Math.max(0, prev.employeeLeaveBalance - input.days);
      return {
        ...prev,
        employeeLeaveBalance: newBalance,
        leaveRequests: [
          {
            id: `lv-${Date.now()}`,
            empCode: 'LX-EMP-001',
            employeeName: 'Rajkumar Nair',
            status: 'Pending HR',
            submittedAt: '2027-03-25',
            ...input,
          },
          ...prev.leaveRequests,
        ],
        notifications: addNotification(
          prev,
          'admin',
          'Leave Request Submitted',
          `Rajkumar Nair requested ${input.days} day(s) of ${input.type}.`
        ),
      };
    });
    pushToast(`Leave request for ${input.days} day(s) submitted to LoopX HR.`, 'success');
  };

  const addEmployee = (input: NewEmployeeInput) => {
    const nextNum = state.employees.length + 31;
    const empCode = `LX-EMP-0${nextNum}`;
    const gross =
      input.salaryModel === 'Daily'
        ? input.rate * 22
        : input.salaryModel === 'Hourly'
          ? input.rate * 160
          : input.rate;
    const deductions = Math.round(gross * 0.06);
    const billable = input.client ? Math.round(gross * 1.38) : 0;

    const newEmp: EmployeeRecord = {
      id: `emp-${Date.now()}`,
      empCode,
      name: input.name,
      roleTitle: input.roleTitle,
      email: input.email,
      location: input.location,
      department: input.department,
      client: input.client,
      project: input.project,
      salaryModel: input.salaryModel,
      salaryBasisLabel:
        input.salaryModel === 'Monthly'
          ? `Monthly · ${formatINR(input.rate, false)}`
          : input.salaryModel === 'Daily'
            ? `Daily · ${formatINR(input.rate, false)}/day`
            : input.salaryModel === 'Hourly'
              ? `Hourly · ${formatINR(input.rate, false)}/hr`
              : `Project · Milestone`,
      payableUnitsLabel:
        input.salaryModel === 'Hourly' ? '160 payable hours' : '22 / 22 payable days',
      baseMonthlyGross: gross,
      payableGross: gross,
      deductions,
      netPay: gross - deductions,
      billableAmount: billable,
      billableBasisLabel: input.client ? 'Contracted rate' : 'Internal staff',
      t11Status: input.client ? 'pending' : 'approved',
      featuredInOverview: false,
      joinedDate: '2027-03-25',
    };

    setState((prev) => ({
      ...prev,
      employees: [newEmp, ...prev.employees],
      notifications: addNotification(
        prev,
        'admin',
        'Employee Onboarded',
        `${newEmp.name} (${empCode}) added to active roster.`
      ),
    }));
    pushToast(`${newEmp.name} (${empCode}) added successfully.`, 'success');
  };

  const resolveExceptionForEmployee = (empCode: string) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.empCode === empCode ? { ...e, t11Status: 'approved' as const } : e
      ),
      attendanceLogs: prev.attendanceLogs.map((l) =>
        l.empCode === empCode && l.status !== 'client_approved'
          ? { ...l, status: 'client_approved' as const }
          : l
      ),
      notifications: addNotification(
        prev,
        'finance',
        'Exception Resolved',
        `${empCode} cleared for payroll release.`
      ),
    }));
    pushToast(`Exception for ${empCode} marked cleared.`, 'success');
  };

  const finalizePayroll = () => {
    setState((prev) => {
      if (prev.payrollFinalized) return prev;
      const raj = prev.employees.find((e) => e.empCode === 'LX-EMP-001');
      const alreadyHasMarch = prev.payslips.some(
        (p) => p.empCode === 'LX-EMP-001' && p.period === 'March 2027'
      );
      const marchPayslip =
        raj && !alreadyHasMarch
          ? [
              {
                id: 'pay-mar-2027',
                empCode: 'LX-EMP-001',
                employeeName: raj.name,
                period: 'March 2027',
                gross: raj.payableGross,
                deductions: raj.deductions,
                netPaid: raj.netPay,
                utrReference: 'HDFC-NEFT-20270330',
                paidDate: '31 Mar 2027',
                basic: 9090.91,
                hra: 4545.45,
                allowances: 4545.46,
                pfDeduction: 900,
                ptDeduction: 200,
                tdsDeduction: 0,
                payableDays: 20,
                totalDays: 22,
              },
              ...prev.payslips,
            ]
          : prev.payslips;

      return {
        ...prev,
        payrollFinalized: true,
        payslips: marchPayslip,
        notifications: addNotification(
          prev,
          'employee',
          'March 2027 Payslip Published',
          `Payroll run ${prev.settings.runId} finalized. Payslips are ready to download.`
        ),
      };
    });
    pushToast('March 2027 payroll run finalized and locked.', 'success');
  };

  const recordBankTransfer = (reference: string, releaseDate: string) => {
    if (!reference.trim()) {
      pushToast('Please enter a valid bank transaction reference.', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      bankTransferRecorded: true,
      payrollFinalized: true,
      bankTransfers: [
        {
          id: `bt-${Date.now()}`,
          runId: prev.settings.runId,
          reference: reference.trim(),
          releaseDate,
          amount: 884350,
          employeeCount: 48,
          bank: 'HDFC Corporate Bulk',
          status: 'Processed',
        },
        ...prev.bankTransfers,
      ],
      notifications: addNotification(
        prev,
        'admin',
        'Salary Bank Transfer Recorded',
        `Reference ${reference.trim()} released for ₹8,84,350.00 on ${releaseDate}.`
      ),
    }));
    pushToast(`Recorded bank transfer ${reference.trim()}.`, 'success');
  };

  const generateT11Invoice = () => {
    setState((prev) => {
      const exists = prev.invoices.some((i) => i.period === 'March 2027');
      if (exists) return prev;
      const totalVerifiedDays = Object.values(prev.projectVerifiedDays).reduce((a, b) => a + b, 0);
      return {
        ...prev,
        invoices: [
          {
            id: `inv-${Date.now()}`,
            invoiceNumber: 'INV-2027-034',
            client: 'T11 Learning Hub',
            period: 'March 2027',
            amount: 784200,
            paidAmount: 0,
            status: 'Draft',
            issuedDate: '2027-03-28',
            dueDate: '2027-04-15',
            billableUnits: totalVerifiedDays,
          },
          ...prev.invoices,
        ],
        notifications: addNotification(
          prev,
          'client',
          'March 2027 Invoice Draft Ready',
          'INV-2027-034 for ₹7,84,200.00 generated for T11 Learning Hub.'
        ),
      };
    });
    pushToast('Draft invoice INV-2027-034 prepared for T11 Learning Hub.', 'success');
  };

  const recordInvoicePayment = (invoiceId: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const paidAmount = Math.min(inv.amount, inv.paidAmount + amount);
        return {
          ...inv,
          paidAmount,
          status: paidAmount >= inv.amount ? 'Paid' : 'Partial',
        };
      }),
    }));
    pushToast(`Payment of ${formatINR(amount)} recorded.`, 'success');
  };

  const updateSettings = (updates: Partial<LoopXState['settings']>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    pushToast('Cycle settings updated.', 'success');
  };

  const markNotificationsRead = (portal: PortalRole) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.portal === portal || n.portal === 'all' ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    pushToast('Workspace reset to default March 2027 snapshot.', 'info');
  };

  return (
    <LoopXContext.Provider
      value={{
        state,
        toasts,
        dismissToast,
        pushToast,
        approveAttendanceLog,
        rejectAttendanceLog,
        approveAllPendingClientLogs,
        hrApproveSubmittedLog,
        sendT11Reminder,
        submitEmployeeAttendance,
        applyLeave,
        addEmployee,
        resolveExceptionForEmployee,
        finalizePayroll,
        recordBankTransfer,
        generateT11Invoice,
        recordInvoicePayment,
        updateSettings,
        markNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </LoopXContext.Provider>
  );
}

export function useLoopX() {
  const ctx = useContext(LoopXContext);
  if (!ctx) throw new Error('useLoopX must be used inside LoopXProvider');
  return ctx;
}
