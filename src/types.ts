export type PortalRole = 'admin' | 'finance' | 'client' | 'employee';

export type AdminSection =
  | 'overview'
  | 'employees'
  | 'clients'
  | 'allocations'
  | 'attendance'
  | 'payroll'
  | 'billing'
  | 'reports'
  | 'settings';

export type FinanceSection =
  | 'payroll'
  | 'approvals'
  | 'payslips'
  | 'payments'
  | 'billing'
  | 'compliance';

export type ClientSection = 'verification' | 'staff' | 'summary' | 'invoices';

export type EmployeeSection =
  | 'dashboard'
  | 'attendance'
  | 'leave'
  | 'salary'
  | 'payslips'
  | 'documents';

export type SalaryModel = 'Monthly' | 'Daily' | 'Hourly' | 'Project';

export type VerificationStatus = 'approved' | 'pending' | 'revision';

export type AttendanceStatus =
  | 'submitted'
  | 'hr_approved'
  | 'client_approved'
  | 'revision_required';

export interface EmployeeRecord {
  id: string;
  empCode: string;
  name: string;
  roleTitle: string;
  email: string;
  location: string;
  client: string | null;
  project: string | null;
  salaryModel: SalaryModel;
  salaryBasisLabel: string;
  payableUnitsLabel: string;
  baseMonthlyGross: number;
  payableGross: number;
  deductions: number;
  netPay: number;
  billableAmount: number;
  billableBasisLabel: string;
  t11Status: VerificationStatus;
  featuredInOverview: boolean;
  department: string;
  joinedDate: string;
}

export interface AttendanceLog {
  id: string;
  empCode: string;
  employeeName: string;
  client: string;
  project: string;
  workDate: string;
  checkIn: string;
  checkOut: string;
  shiftType: 'Present' | 'Half Day' | 'Remote';
  hours: number;
  status: AttendanceStatus;
  remark?: string;
}

export interface PayslipRecord {
  id: string;
  empCode: string;
  employeeName: string;
  period: string;
  gross: number;
  deductions: number;
  netPaid: number;
  utrReference: string;
  paidDate: string;
  basic: number;
  hra: number;
  allowances: number;
  pfDeduction: number;
  ptDeduction: number;
  tdsDeduction: number;
  payableDays: number;
  totalDays: number;
}

export interface LeaveRequest {
  id: string;
  empCode: string;
  employeeName: string;
  type: 'Casual Leave' | 'Earned Leave' | 'Sick Leave';
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: 'Pending HR' | 'Approved' | 'Rejected';
  submittedAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  client: string;
  period: string;
  amount: number;
  paidAmount: number;
  status: 'Paid' | 'Partial' | 'Draft' | 'Sent';
  issuedDate: string;
  dueDate: string;
  billableUnits: number;
}

export interface BankTransferRecord {
  id: string;
  runId: string;
  reference: string;
  releaseDate: string;
  amount: number;
  employeeCount: number;
  bank: string;
  status: 'Processed' | 'Scheduled';
}

export interface NotificationItem {
  id: string;
  portal: PortalRole | 'all';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
}

export interface RevisionRemark {
  id: string;
  empCode: string;
  employeeName: string;
  date: string;
  message: string;
}

export interface CycleSettings {
  cycleName: string;
  runId: string;
  workingDays: number;
  cutoffDate: string;
  companyName: string;
  branch: string;
}

export interface LoopXState {
  settings: CycleSettings;
  employees: EmployeeRecord[];
  attendanceLogs: AttendanceLog[];
  payslips: PayslipRecord[];
  leaveRequests: LeaveRequest[];
  invoices: InvoiceRecord[];
  bankTransfers: BankTransferRecord[];
  notifications: NotificationItem[];
  revisionRemarks: RevisionRemark[];
  payrollFinalized: boolean;
  bankTransferRecorded: boolean;
  employeeLeaveBalance: number;
  projectVerifiedDays: Record<string, number>;
}
