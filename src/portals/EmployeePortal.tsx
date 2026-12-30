import { useMemo, useRef, useState } from 'react';
import {
  Home,
  CalendarCheck,
  Luggage,
  Wallet,
  Receipt,
  FolderOpen,
  Building2,
  Banknote,
  Umbrella,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { PortalShell, type NavItem } from '../components/PortalShell';
import { KpiCard, Modal, StatusBadge } from '../components/UI';
import { PayslipModal } from '../components/PayslipModal';
import { useLoopX } from '../store/LoopXContext';
import type { EmployeeSection, LeaveRequest, PayslipRecord, PortalRole } from '../types';
import { calculateHours, formatINR } from '../utils/format';

export function EmployeePortal({
  onSwitchPortal,
}: {
  onSwitchPortal: (role: PortalRole) => void;
}) {
  const { state, submitEmployeeAttendance, applyLeave, pushToast } = useLoopX();

  const [section, setSection] = useState<EmployeeSection>('dashboard');
  const [recordsTab, setRecordsTab] = useState<'payslips' | 'attendance'>('payslips');
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipRecord | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);

  // Daily Attendance Entry form
  const [workDate, setWorkDate] = useState('2027-03-25');
  const [checkIn, setCheckIn] = useState('09:30');
  const [checkOut, setCheckOut] = useState('18:30');
  const attendanceInputRef = useRef<HTMLInputElement>(null);

  // Leave request form
  const [leaveType, setLeaveType] = useState<LeaveRequest['type']>('Casual Leave');
  const [fromDate, setFromDate] = useState('2027-04-02');
  const [toDate, setToDate] = useState('2027-04-02');
  const [leaveDays, setLeaveDays] = useState('1');
  const [leaveReason, setLeaveReason] = useState('');

  const myPayslips = useMemo(
    () => state.payslips.filter((p) => p.empCode === 'LX-EMP-001'),
    [state.payslips]
  );
  const latestPayslip = myPayslips[0];

  const myAttendance = useMemo(
    () => state.attendanceLogs.filter((l) => l.empCode === 'LX-EMP-001'),
    [state.attendanceLogs]
  );

  const previewHours = calculateHours(checkIn, checkOut);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'My Dashboard', icon: <Home className="w-5 h-5" /> },
    { id: 'attendance', label: 'My Attendance', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'leave', label: 'Leave Requests', icon: <Luggage className="w-5 h-5" /> },
    { id: 'salary', label: 'Salary Details', icon: <Wallet className="w-5 h-5" /> },
    { id: 'payslips', label: 'My Payslips', icon: <Receipt className="w-5 h-5" /> },
    { id: 'documents', label: 'Documents', icon: <FolderOpen className="w-5 h-5" /> },
  ];

  const handleLogFocus = () => {
    setSection('dashboard');
    window.setTimeout(() => {
      attendanceInputRef.current?.focus();
      attendanceInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleSubmitAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    submitEmployeeAttendance(workDate, checkIn, checkOut);
    setRecordsTab('attendance');
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    applyLeave({
      type: leaveType,
      fromDate,
      toDate,
      days: Math.max(1, Number(leaveDays) || 1),
      reason: leaveReason.trim() || 'Personal time off',
    });
    setLeaveReason('');
    setLeaveModalOpen(false);
  };

  const statusBadgeForAttendance = (status: string) => {
    if (status === 'client_approved') return <StatusBadge tone="success" label="Client Approved" />;
    if (status === 'hr_approved') return <StatusBadge tone="warning" label="HR Approved" />;
    if (status === 'revision_required') return <StatusBadge tone="error" label="Revision Required" />;
    return <StatusBadge tone="neutral" label="Submitted" />;
  };

  return (
    <PortalShell
      portal="employee"
      onSwitchPortal={onSwitchPortal}
      navLabel="Employee Portal Navigation"
      navItems={navItems}
      activeNav={section}
      onSelectNav={(id) => setSection(id as EmployeeSection)}
      userInitials="RN"
      userName="Rajkumar Nair"
      userRoleLabel="LX-EMP-001"
      pageTitle={
        section === 'dashboard'
          ? 'Welcome, Rajkumar'
          : section === 'attendance'
            ? 'My Attendance Log'
            : section === 'leave'
              ? 'Leave Requests'
              : section === 'salary'
                ? 'Salary Details'
                : section === 'payslips'
                  ? 'My Payslips'
                  : 'Documents'
      }
      pageSubtitle="LX-EMP-001 · Monthly C2H · Allocated to T11 Learning Hub"
      headerActions={
        <>
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-label text-label-lg">Apply for Leave</span>
          </button>
          <button
            type="button"
            onClick={handleLogFocus}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span className="font-label text-label-lg">Log Attendance</span>
          </button>
        </>
      }
    >
      {section === 'dashboard' && (
        <>
          {/* 4 Employee KPI Cards */}
          <section
            aria-label="My Summary"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
          >
            <KpiCard
              label="Assigned Client"
              value="T11 Learning Hub"
              subtext="T11 Assessment API"
              icon={<Building2 className="w-5 h-5" />}
              iconTone="secondary"
              valueSize="title"
            />
            <KpiCard
              label="March Payable"
              value={`20 / ${state.settings.workingDays}`}
              subtext="18 present · 2 paid leave"
              icon={<CalendarCheck className="w-5 h-5" />}
              iconTone="success"
              valueSize="headline"
            />
            <KpiCard
              label="Latest Net Pay"
              value={formatINR(latestPayslip?.netPaid ?? 19000)}
              subtext={
                latestPayslip
                  ? `${latestPayslip.period.slice(0, 3)} 2027 · Paid ${latestPayslip.paidDate}`
                  : 'Feb 2027 · Paid 01 Mar'
              }
              icon={<Banknote className="w-5 h-5" />}
              valueSize="headline"
            />
            <KpiCard
              label="Leave Balance"
              value={`${state.employeeLeaveBalance} days`}
              subtext="Casual & earned leave"
              icon={<Umbrella className="w-5 h-5" />}
              valueSize="headline"
            />
          </section>

          {/* Main Split */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      My Payslips &amp; Attendance
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Download monthly PDF payslips or check T11 verification status.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Employee records view"
                    className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-container-low"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={recordsTab === 'payslips'}
                      onClick={() => setRecordsTab('payslips')}
                      className={`px-3 py-1.5 rounded font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                        recordsTab === 'payslips'
                          ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      Payslips ({myPayslips.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={recordsTab === 'attendance'}
                      onClick={() => setRecordsTab('attendance')}
                      className={`px-3 py-1.5 rounded font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                        recordsTab === 'attendance'
                          ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      Attendance ({myAttendance.length})
                    </button>
                  </div>
                </div>

                {recordsTab === 'payslips' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Period</th>
                          <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Gross</th>
                          <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Deductions</th>
                          <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Net Paid</th>
                          <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Reference</th>
                          <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Payslip</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {myPayslips.map((slip) => (
                          <tr key={slip.id} className="hover:bg-light-surface-container-low transition-colors">
                            <td className="px-4 py-3.5 font-body text-body-md">{slip.period}</td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md tabular-nums">
                              {formatINR(slip.gross)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                              {formatINR(slip.deductions)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md text-success tabular-nums font-medium">
                              {formatINR(slip.netPaid)}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                              {slip.utrReference}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedPayslip(slip)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-surface-container-low text-light-primary hover:bg-light-surface-container font-label text-label-sm transition-colors"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Date</th>
                          <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Shift</th>
                          <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Hours</th>
                          <th className="px-4 py-3 min-w-36 font-label text-label-sm text-light-on-surface-variant">Verification</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {myAttendance.map((log) => (
                          <tr key={log.id} className="hover:bg-light-surface-container-low">
                            <td className="px-4 py-3.5 font-mono text-mono-md tabular-nums">
                              {log.workDate}
                            </td>
                            <td className="px-4 py-3.5 font-body text-body-md tabular-nums">
                              {log.checkIn} – {log.checkOut} · {log.shiftType}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md tabular-nums">
                              {log.hours.toFixed(1)} hrs
                            </td>
                            <td className="px-4 py-3.5">
                              {statusBadgeForAttendance(log.status)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Columns */}
            <div className="xl:col-span-4 flex flex-col gap-4">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Daily Attendance Entry
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Submitted to LoopX HR then T11 verification
                  </p>
                </header>

                <form onSubmit={handleSubmitAttendance} className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1 col-span-2">
                    <label htmlFor="emp-work-date" className="font-label text-label-sm">
                      Work Date
                    </label>
                    <input
                      ref={attendanceInputRef}
                      id="emp-work-date"
                      type="date"
                      required
                      value={workDate}
                      onChange={(e) => setWorkDate(e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-md px-3 py-2 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="emp-checkin" className="font-label text-label-sm">
                      Check-in
                    </label>
                    <input
                      id="emp-checkin"
                      type="time"
                      required
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-md px-3 py-2 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="emp-checkout" className="font-label text-label-sm">
                      Check-out
                    </label>
                    <input
                      id="emp-checkout"
                      type="time"
                      required
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-md px-3 py-2 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                  <div className="col-span-2 pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                      Computed: {previewHours.toFixed(1)} hrs
                    </span>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-sm"
                    >
                      Submit Entry
                    </button>
                  </div>
                </form>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    My Salary Structure
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Approved monthly breakdown
                  </p>
                </header>

                <dl className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Basic Salary
                    </dt>
                    <dd className="font-mono text-mono-md tabular-nums">{formatINR(10000)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">HRA</dt>
                    <dd className="font-mono text-mono-md tabular-nums">{formatINR(5000)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Other Allowances
                    </dt>
                    <dd className="font-mono text-mono-md tabular-nums">{formatINR(5000)}</dd>
                  </div>
                  <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <dt className="font-label text-label-sm text-light-on-surface">Monthly Gross</dt>
                    <dd className="font-title text-title-md text-light-primary tabular-nums">
                      {formatINR(20000)}
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </section>
        </>
      )}

      {section === 'attendance' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-headline-md">Attendance History</h2>
            <button
              type="button"
              onClick={handleLogFocus}
              className="px-3.5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Add Daily Entry
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Date</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Project</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Shift</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Hours</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {myAttendance.map((log) => (
                  <tr key={log.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3 font-mono text-mono-md tabular-nums">{log.workDate}</td>
                    <td className="px-4 py-3 font-body text-body-sm">{log.project}</td>
                    <td className="px-4 py-3 font-body text-body-sm">
                      {log.checkIn} – {log.checkOut} · {log.shiftType}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                      {log.hours.toFixed(1)} hrs
                    </td>
                    <td className="px-4 py-3">{statusBadgeForAttendance(log.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'leave' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md">Leave History</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Available Balance: {state.employeeLeaveBalance} days remaining
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLeaveModalOpen(true)}
              className="px-3.5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              New Request
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Type</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Dates</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Days</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Reason</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.leaveRequests.map((lv) => (
                  <tr key={lv.id}>
                    <td className="px-4 py-3 font-medium">{lv.type}</td>
                    <td className="px-4 py-3 font-mono text-mono-md tabular-nums">
                      {lv.fromDate} → {lv.toDate}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{lv.days}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                      {lv.reason}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={lv.status === 'Approved' ? 'success' : 'warning'}
                        label={lv.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'salary' && (
        <section className="max-w-xl bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md">Approved Compensation Structure</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Effective 01 April 2026 · Monthly C2H Contract
          </p>
          <dl className="divide-y divide-light-outline-variant border-t border-b border-light-outline-variant">
            <div className="py-3 flex justify-between">
              <dt className="text-light-on-surface-variant">Basic Salary</dt>
              <dd className="font-mono tabular-nums">{formatINR(10000)}</dd>
            </div>
            <div className="py-3 flex justify-between">
              <dt className="text-light-on-surface-variant">House Rent Allowance (HRA)</dt>
              <dd className="font-mono tabular-nums">{formatINR(5000)}</dd>
            </div>
            <div className="py-3 flex justify-between">
              <dt className="text-light-on-surface-variant">Special &amp; Other Allowances</dt>
              <dd className="font-mono tabular-nums">{formatINR(5000)}</dd>
            </div>
            <div className="py-3 flex justify-between font-label text-label-lg">
              <dt>Monthly Gross</dt>
              <dd className="font-mono tabular-nums text-light-primary">{formatINR(20000)}</dd>
            </div>
            <div className="py-3 flex justify-between text-body-sm">
              <dt className="text-light-on-surface-variant">Standard Deductions (PF + KA PT)</dt>
              <dd className="font-mono tabular-nums text-light-on-surface-variant">
                {formatINR(-1000)}
              </dd>
            </div>
            <div className="py-3 flex justify-between font-label text-label-lg text-success">
              <dt>Typical Net Pay</dt>
              <dd className="font-mono tabular-nums">{formatINR(19000)}</dd>
            </div>
          </dl>
        </section>
      )}

      {section === 'payslips' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">All Payslips</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Period</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Gross</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Deductions</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Net Paid</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">UTR</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {myPayslips.map((slip) => (
                  <tr key={slip.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3 font-medium">{slip.period}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(slip.gross)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {formatINR(slip.deductions)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-success font-medium">
                      {formatINR(slip.netPaid)}
                    </td>
                    <td className="px-4 py-3 font-mono text-light-on-surface-variant">
                      {slip.utrReference}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedPayslip(slip)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-surface-container-low text-light-primary hover:bg-light-surface-container font-label text-label-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'documents' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Offer & Appointment Letter', date: '01 Apr 2026', size: 'PDF · 420 KB' },
            { title: 'T11 Allocation NDA', date: '04 Apr 2026', size: 'PDF · 295 KB' },
            { title: 'FY 2026–27 Form 16 Draft', date: '15 Mar 2027', size: 'PDF · 310 KB' },
          ].map((doc) => (
            <article
              key={doc.title}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <h3 className="font-title text-title-md">{doc.title}</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  Issued {doc.date} · {doc.size}
                </p>
              </div>
              <button
                type="button"
                onClick={() => pushToast(`Prepared ${doc.title} for viewing.`, 'info')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            </article>
          ))}
        </section>
      )}

      {/* Apply for Leave Modal */}
      <Modal
        open={leaveModalOpen}
        title="Apply for Leave"
        subtitle={`Remaining balance: ${state.employeeLeaveBalance} days`}
        onClose={() => setLeaveModalOpen(false)}
      >
        <form onSubmit={handleSubmitLeave} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 flex flex-col gap-1">
            <label htmlFor="lv-type" className="font-label text-label-sm">Leave Type</label>
            <select
              id="lv-type"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveRequest['type'])}
              className="rounded border border-light-outline-variant px-3 py-2 bg-white text-body-md"
            >
              <option>Casual Leave</option>
              <option>Earned Leave</option>
              <option>Sick Leave</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="lv-from" className="font-label text-label-sm">From Date</label>
            <input
              id="lv-from"
              type="date"
              required
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="lv-to" className="font-label text-label-sm">To Date</label>
            <input
              id="lv-to"
              type="date"
              required
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md"
            />
          </div>
          <div className="col-span-2 flex flex-col gap-1">
            <label htmlFor="lv-days" className="font-label text-label-sm">Number of Days</label>
            <input
              id="lv-days"
              type="number"
              min="1"
              max={Math.max(1, state.employeeLeaveBalance)}
              required
              value={leaveDays}
              onChange={(e) => setLeaveDays(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md tabular-nums"
            />
          </div>
          <div className="col-span-2 flex flex-col gap-1">
            <label htmlFor="lv-reason" className="font-label text-label-sm">Reason</label>
            <textarea
              id="lv-reason"
              rows={2}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Brief reason for leave..."
              className="rounded border border-light-outline-variant px-3 py-2 text-body-sm"
            />
          </div>
          <div className="col-span-2 flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={() => setLeaveModalOpen(false)}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-primary font-label text-label-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Submit Request
            </button>
          </div>
        </form>
      </Modal>

      <PayslipModal payslip={selectedPayslip} onClose={() => setSelectedPayslip(null)} />
    </PortalShell>
  );
}
