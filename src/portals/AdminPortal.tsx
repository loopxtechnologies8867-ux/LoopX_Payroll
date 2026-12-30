import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  BadgeCheck,
  Building2,
  UserCheck,
  CalendarCheck,
  Banknote,
  ReceiptText,
  BarChart3,
  Settings,
  Users,
  Wallet,
  FileText,
  Play,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Search,
  Download,
  RotateCcw,
} from 'lucide-react';
import { PortalShell, type NavItem } from '../components/PortalShell';
import { KpiCard, Modal, StatusBadge } from '../components/UI';
import { useLoopX } from '../store/LoopXContext';
import type { AdminSection, EmployeeRecord, PortalRole, SalaryModel } from '../types';
import { downloadCSV, formatINR } from '../utils/format';
import { authenticatedRequest } from '../auth';

interface PayrollRunSummary {
  id: string;
  runId: string;
  period: string;
  workingDays: number;
  status: 'DRAFT' | 'FINALIZED';
  totalGross: string;
  finalizedAt: string | null;
  _count: { items: number };
}

export function AdminPortal({ onSwitchPortal }: { onSwitchPortal: (role: PortalRole) => void }) {
  const {
    state,
    sendT11Reminder,
    generateT11Invoice,
    recordInvoicePayment,
    hrApproveSubmittedLog,
    addEmployee,
    updateSettings,
    resetDemoData,
    pushToast,
  } = useLoopX();

  const [section, setSection] = useState<AdminSection>('overview');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending' | 'revision'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<EmployeeRecord | null>(null);
  const [addEmpOpen, setAddEmpOpen] = useState(false);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRunSummary[]>([]);
  const [payrollLoading, setPayrollLoading] = useState(false);
  const [payrollError, setPayrollError] = useState('');
  const [payrollPeriod, setPayrollPeriod] = useState('2026-12');
  const [workingDays, setWorkingDays] = useState('22');

  useEffect(() => {
    let active = true;
    authenticatedRequest('/api/payroll/runs')
      .then((data) => {
        if (active) setPayrollRuns(data.runs || []);
      })
      .catch((cause) => {
        if (active) setPayrollError(cause instanceof Error ? cause.message : 'Unable to load payroll runs');
      });
    return () => { active = false; };
  }, []);

  const calculatePayroll = async () => {
    setPayrollLoading(true);
    setPayrollError('');
    try {
      const data = await authenticatedRequest('/api/payroll/calculate', {
        method: 'POST',
        body: JSON.stringify({ period: payrollPeriod, workingDays: Number(workingDays) }),
      });
      setPayrollRuns((runs) => [data.run, ...runs.filter((run) => run.id !== data.run.id)]);
      pushToast('Payroll calculation saved.', 'success');
    } catch (cause) {
      setPayrollError(cause instanceof Error ? cause.message : 'Unable to calculate payroll');
    } finally {
      setPayrollLoading(false);
    }
  };

  const finalizePayrollRun = async (id: string) => {
    setPayrollLoading(true);
    setPayrollError('');
    try {
      const data = await authenticatedRequest(`/api/payroll/runs/${id}/finalize`, { method: 'POST' });
      setPayrollRuns((runs) => runs.map((run) => run.id === id ? data.run : run));
      pushToast('Payroll run finalized.', 'success');
    } catch (cause) {
      setPayrollError(cause instanceof Error ? cause.message : 'Unable to finalize payroll');
    } finally {
      setPayrollLoading(false);
    }
  };

  // Add employee form
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState('Engineering');
  const [newModel, setNewModel] = useState<SalaryModel>('Monthly');
  const [newRate, setNewRate] = useState('25000');
  const [newProject, setNewProject] = useState('T11 Assessment API');

  // Settings local draft
  const [draftCutoff, setDraftCutoff] = useState(state.settings.cutoffDate);
  const [draftWorkingDays, setDraftWorkingDays] = useState(String(state.settings.workingDays));

  const overviewEmployees = useMemo(
    () => state.employees.filter((e) => e.featuredInOverview),
    [state.employees]
  );

  const filteredOverview = useMemo(
    () =>
      overviewEmployees.filter((e) => statusFilter === 'all' || e.t11Status === statusFilter),
    [overviewEmployees, statusFilter]
  );

  const pendingClientLogs = state.attendanceLogs.filter((l) => l.status === 'hr_approved').length;
  const submittedLogs = state.attendanceLogs.filter((l) => l.status === 'submitted').length;
  const revisionLogs = state.attendanceLogs.filter((l) => l.status === 'revision_required').length;

  const clearedCount = Math.min(48, 48 - pendingClientLogs - revisionLogs);
  const t11VerifiedCount = Math.max(0, 32 - pendingClientLogs - revisionLogs);

  const outstandingInvoice = state.invoices.find((i) => i.status === 'Partial');
  const outstandingBalance = outstandingInvoice
    ? outstandingInvoice.amount - outstandingInvoice.paidAmount
    : 0;

  const activeWorkforceCount = 48 + Math.max(0, state.employees.length - 8);
  const allocatedCount = 32 + Math.max(0, state.employees.filter((e) => e.client).length - 7);
  const internalCount = activeWorkforceCount - allocatedCount;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'employees', label: 'Employees', icon: <BadgeCheck className="w-5 h-5" /> },
    {
      id: 'clients',
      label: 'Clients',
      icon: <Building2 className="w-5 h-5" />,
      badge: 1,
      badgeTone: 'secondary',
    },
    { id: 'allocations', label: 'Allocations', icon: <UserCheck className="w-5 h-5" /> },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: <CalendarCheck className="w-5 h-5" />,
      badge: pendingClientLogs + submittedLogs + revisionLogs,
      badgeTone: 'warning',
    },
    { id: 'payroll', label: 'Payroll', icon: <Banknote className="w-5 h-5" /> },
    { id: 'billing', label: 'Billing', icon: <ReceiptText className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    addEmployee({
      name: newName.trim(),
      roleTitle: newRole.trim() || 'Software Associate',
      email: newEmail.trim(),
      location: 'Bengaluru',
      department: newDept,
      salaryModel: newModel,
      rate: Number(newRate) || 20000,
      client: newProject === 'Internal' ? null : 'T11 Learning Hub',
      project: newProject === 'Internal' ? null : newProject,
    });
    setNewName('');
    setNewRole('');
    setNewEmail('');
    setAddEmpOpen(false);
  };

  const statusBadgeFor = (status: EmployeeRecord['t11Status']) => {
    if (status === 'approved') return <StatusBadge tone="success" label="Client Approved" />;
    if (status === 'pending') return <StatusBadge tone="warning" label="Pending T11" />;
    return <StatusBadge tone="error" label="Revision Required" />;
  };

  return (
    <PortalShell
      portal="admin"
      onSwitchPortal={onSwitchPortal}
      navLabel="Primary Navigation"
      navItems={navItems}
      activeNav={section}
      onSelectNav={(id) => setSection(id as AdminSection)}
      userInitials="AM"
      userName="Arjun Menon"
      userRoleLabel="Super Admin · Bengaluru"
      pageTitle={
        section === 'overview'
          ? 'LoopX Management Dashboard'
          : section === 'employees'
            ? 'Employee Directory'
            : section === 'clients'
              ? 'Client Accounts'
              : section === 'allocations'
                ? 'T11 Resource Allocations'
                : section === 'attendance'
                  ? 'Attendance & HR Review'
                  : section === 'payroll'
                    ? 'Payroll Cycle Status'
                    : section === 'billing'
                      ? 'Client Billing & Invoices'
                      : section === 'reports'
                        ? 'Margin & Workforce Reports'
                        : 'Cycle Settings'
      }
      pageSubtitle={`${state.settings.cycleName} Cycle · ${state.settings.workingDays} Scheduled Working Days · T11 Learning Hub Cutoff: ${state.settings.cutoffDate}`}
      headerActions={
        <>
          <button
            type="button"
            onClick={() => {
              generateT11Invoice();
              setSection('billing');
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-label text-label-lg">Generate T11 Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchPortal('finance')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span className="font-label text-label-lg">
              {state.payrollFinalized ? 'View Locked Payroll' : 'Run March Payroll'}
            </span>
          </button>
        </>
      }
    >
      {section === 'overview' && (
        <>
          {/* 4 KPI Summary Cards */}
          <section
            aria-label="Key Metrics"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
          >
            <KpiCard
              label="Active Workforce"
              value={activeWorkforceCount}
              subtext={`${allocatedCount} allocated to T11 · ${internalCount} internal`}
              icon={<Users className="w-5 h-5" />}
            />
            <KpiCard
              label="Active Clients"
              value={1}
              subtext="T11 Learning Hub · C2H Monthly"
              icon={<Building2 className="w-5 h-5" />}
              iconTone="secondary"
            />
            <KpiCard
              label="Estimated March Payroll"
              value={formatINR(942800)}
              subtext={`${clearedCount} of ${activeWorkforceCount} attendance records cleared`}
              icon={<Wallet className="w-5 h-5" />}
              valueSize="headline"
            />
            <KpiCard
              label="T11 Outstanding"
              value={formatINR(outstandingBalance)}
              subtext={
                outstandingBalance > 0
                  ? 'INV-2027-028 · Partial payment received'
                  : 'All prior invoices settled'
              }
              icon={<FileText className="w-5 h-5" />}
              iconTone="warning"
              valueSize="headline"
            />
          </section>

          {/* Main Split: Dual-Engine Payroll & Billing Table + Approval Workflow */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 flex flex-col gap-4">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      T11 Learning Hub · Payroll &amp; Client Billing
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Employee salary and T11 billing rates are calculated independently from verified attendance.
                    </p>
                  </div>

                  {/* Interactive Filter Tabs */}
                  <div
                    role="tablist"
                    aria-label="Attendance verification filter"
                    className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-container-low"
                  >
                    {(
                      [
                        { id: 'all', label: `All (${overviewEmployees.length})` },
                        {
                          id: 'approved',
                          label: `Approved (${overviewEmployees.filter((e) => e.t11Status === 'approved').length})`,
                        },
                        {
                          id: 'pending',
                          label: `Pending T11 (${overviewEmployees.filter((e) => e.t11Status === 'pending').length})`,
                        },
                        {
                          id: 'revision',
                          label: `Revision (${overviewEmployees.filter((e) => e.t11Status === 'revision').length})`,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = statusFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setStatusFilter(tab.id)}
                          className={`px-3 py-1.5 rounded font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                              : 'text-light-on-surface-variant hover:text-light-on-surface'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                          Employee
                        </th>
                        <th scope="col" className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                          Salary Model
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">
                          Payable Gross
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">
                          T11 Billable
                        </th>
                        <th scope="col" className="px-4 py-3 min-w-40 font-label text-label-sm text-light-on-surface-variant">
                          T11 Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {filteredOverview.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center font-body text-body-sm text-light-on-surface-variant">
                            No employees match this verification status.
                          </td>
                        </tr>
                      ) : (
                        filteredOverview.map((emp) => (
                          <tr
                            key={emp.id}
                            onClick={() => setSelectedEmp(emp)}
                            className="hover:bg-light-surface-container-low transition-colors cursor-pointer"
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-body text-body-md text-light-on-surface font-medium">
                                  {emp.name}
                                </span>
                                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                                  {emp.empCode}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-body text-body-md text-light-on-surface">
                                  {emp.salaryBasisLabel}
                                </span>
                                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                  {emp.payableUnitsLabel}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                                {formatINR(emp.payableGross)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="flex flex-col items-end">
                                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                                  {formatINR(emp.billableAmount)}
                                </span>
                                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                  {emp.billableBasisLabel}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">{statusBadgeFor(emp.t11Status)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right 4 Columns: Approval Pipeline & Client Contribution */}
            <div className="xl:col-span-4 flex flex-col gap-4">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">Approval Workflow</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    LoopX HR → T11 Client → LoopX Finance
                  </p>
                </header>

                <ol className="flex flex-col gap-2">
                  <li className="p-3 rounded bg-light-surface-container-low flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface">
                        1. Employee Daily Entry
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {activeWorkforceCount} / {activeWorkforceCount} submitted
                      </p>
                    </div>
                  </li>

                  <li className="p-3 rounded bg-light-surface-container-low flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface">
                        2. LoopX HR Review
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {activeWorkforceCount - submittedLogs} / {activeWorkforceCount} HR approved
                      </p>
                    </div>
                  </li>

                  <li
                    className={`p-3 rounded flex items-center gap-2.5 ${
                      pendingClientLogs > 0
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-success-container text-on-success-container'
                    }`}
                  >
                    {pendingClientLogs > 0 ? (
                      <Clock className="w-5 h-5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                    )}
                    <div>
                      <p className="font-label text-label-sm">3. T11 Verification</p>
                      <p className="font-body text-body-sm tabular-nums">
                        {t11VerifiedCount} / 32 verified · {pendingClientLogs} pending
                      </p>
                    </div>
                  </li>

                  <li
                    className={`p-3 rounded border border-light-outline-variant flex items-center gap-2.5 ${
                      state.payrollFinalized ? 'bg-success-container border-transparent' : ''
                    }`}
                  >
                    {state.payrollFinalized ? (
                      <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                    ) : (
                      <Lock className="w-5 h-5 text-light-on-surface-variant shrink-0" />
                    )}
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface">
                        4. Finance Lock &amp; Release
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {state.bankTransferRecorded
                          ? 'Salary transfer recorded'
                          : state.payrollFinalized
                            ? 'Payroll locked · Ready to pay'
                            : 'Awaiting period lock'}
                      </p>
                    </div>
                  </li>
                </ol>

                <footer className="pt-3 border-t border-light-outline-variant flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={sendT11Reminder}
                    className="px-4 py-2 rounded bg-light-surface-container-low text-light-primary hover:bg-light-surface-container transition-colors font-label text-label-sm"
                  >
                    Send T11 Reminder
                  </button>
                </footer>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    T11 Client Contribution
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {state.settings.cycleName} projected margin
                  </p>
                </header>

                <dl className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      T11 Monthly Billing
                    </dt>
                    <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {formatINR(784200)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Direct Employment Cost
                    </dt>
                    <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {formatINR(-512400)}
                    </dd>
                  </div>
                  <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <dt className="font-label text-label-sm text-light-on-surface">
                      Client Contribution
                    </dt>
                    <dd className="font-title text-title-md text-success tabular-nums">
                      {formatINR(271800)}
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </section>
        </>
      )}

      {section === 'employees' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-60 max-w-sm">
              <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search employee name, ID, or project..."
                className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddEmpOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Employee</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Employee</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Department</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Allocation</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Pay Model</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Monthly Gross</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.employees
                  .filter((e) => {
                    const q = searchQuery.toLowerCase();
                    return (
                      !q ||
                      e.name.toLowerCase().includes(q) ||
                      e.empCode.toLowerCase().includes(q) ||
                      (e.project ?? '').toLowerCase().includes(q)
                    );
                  })
                  .map((emp) => (
                    <tr
                      key={emp.id}
                      onClick={() => setSelectedEmp(emp)}
                      className="hover:bg-light-surface-container-low cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <p className="font-body text-body-md font-medium">{emp.name}</p>
                        <p className="font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                          {emp.empCode} · {emp.location}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                        {emp.department}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm">
                        {emp.project ?? 'Internal'}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm">{emp.salaryBasisLabel}</td>
                      <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                        {formatINR(emp.baseMonthlyGross)}
                      </td>
                      <td className="px-4 py-3">{statusBadgeFor(emp.t11Status)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'clients' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="lg:col-span-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-light-outline-variant pb-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  T11 Learning Hub
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Contract-to-Hire (C2H) Monthly Staffing · Primary Contact: Vikram Desai
                </p>
              </div>
              <StatusBadge tone="success" label="Active MSA" />
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Allocated Staff</dt>
                <dd className="font-headline text-headline-lg tabular-nums mt-0.5">{allocatedCount}</dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Cutoff Date</dt>
                <dd className="font-title text-title-md mt-1">{state.settings.cutoffDate}</dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Monthly Billing</dt>
                <dd className="font-mono text-mono-md tabular-nums mt-1">{formatINR(784200)}</dd>
              </div>
              <div>
                <dt className="font-body text-body-sm text-light-on-surface-variant">Payment Terms</dt>
                <dd className="font-title text-title-md mt-1">Net 15 Days</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => onSwitchPortal('client')}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
              >
                Open T11 Client Portal
              </button>
              <button
                type="button"
                onClick={sendT11Reminder}
                className="px-4 py-2 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
              >
                Send Cutoff Reminder
              </button>
            </div>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-3">
            <h3 className="font-title text-title-md text-light-on-surface">Active Projects</h3>
            <dl className="divide-y divide-light-outline-variant">
              {Object.entries(state.projectVerifiedDays).map(([project, days]) => (
                <div key={project} className="py-3 flex items-center justify-between gap-2">
                  <dt className="font-body text-body-md text-light-on-surface">{project}</dt>
                  <dd className="font-mono text-mono-md text-success tabular-nums">{days} days</dd>
                </div>
              ))}
            </dl>
          </article>
        </section>
      )}

      {section === 'allocations' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">T11 Rate &amp; Margin Matrix</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Internal employment costs are strictly isolated from the T11 Client Portal view.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Employee</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Project</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Payable Gross</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">T11 Billable</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Gross Spread</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.employees
                  .filter((e) => e.client)
                  .map((e) => {
                    const spread = e.billableAmount - e.payableGross;
                    const pct = e.billableAmount > 0 ? Math.round((spread / e.billableAmount) * 100) : 0;
                    return (
                      <tr key={e.id} className="hover:bg-light-surface-container-low">
                        <td className="px-4 py-3">
                          <p className="font-medium">{e.name}</p>
                          <p className="font-mono text-body-sm text-light-on-surface-variant">{e.empCode}</p>
                        </td>
                        <td className="px-4 py-3 font-body text-body-sm">{e.project}</td>
                        <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                          {formatINR(e.payableGross)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                          {formatINR(e.billableAmount)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-mono-md text-success tabular-nums">
                          {formatINR(spread)} ({pct}%)
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'attendance' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md">HR Attendance Review Queue</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Approve newly submitted employee logs or revised entries to forward them to T11 Learning Hub.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchPortal('client')}
              className="px-3.5 py-2 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
            >
              Open T11 Verification
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Employee</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Date &amp; Shift</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Hours</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Stage</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.attendanceLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3">
                      <p className="font-medium">{log.employeeName}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {log.empCode} · {log.project}
                      </p>
                      {log.remark && (
                        <p className="font-body text-body-sm text-light-error mt-0.5">
                          Remark: {log.remark}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-mono-md tabular-nums">{log.workDate}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {log.checkIn} – {log.checkOut} · {log.shiftType}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                      {log.hours.toFixed(1)} hrs
                    </td>
                    <td className="px-4 py-3">
                      {log.status === 'client_approved' ? (
                        <StatusBadge tone="success" label="Client Approved" />
                      ) : log.status === 'hr_approved' ? (
                        <StatusBadge tone="warning" label="Pending T11" />
                      ) : log.status === 'revision_required' ? (
                        <StatusBadge tone="error" label="Revision Required" />
                      ) : (
                        <StatusBadge tone="neutral" label="Submitted" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {log.status === 'submitted' || log.status === 'revision_required' ? (
                        <button
                          type="button"
                          onClick={() => hrApproveSubmittedLog(log.id)}
                          className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
                        >
                          HR Approve
                        </button>
                      ) : (
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {log.status === 'client_approved' ? 'Cleared' : 'With T11'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'payroll' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md">
                {state.settings.runId} · {state.settings.cycleName} Payroll
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Full salary proration, PF/PT/TDS deductions, and bank release are managed in the Finance portal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchPortal('finance')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Open Finance Payroll</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-light-outline-variant">
            <div>
              <p className="font-body text-body-sm text-light-on-surface-variant">Gross Earnings</p>
              <p className="font-headline text-headline-lg tabular-nums mt-0.5">{formatINR(942800)}</p>
            </div>
            <div>
              <p className="font-body text-body-sm text-light-on-surface-variant">Net Payable</p>
              <p className="font-headline text-headline-lg text-success tabular-nums mt-0.5">{formatINR(884350)}</p>
            </div>
            <div>
              <p className="font-body text-body-sm text-light-on-surface-variant">Run Status</p>
              <div className="mt-1.5">
                {state.bankTransferRecorded ? (
                  <StatusBadge tone="success" label="Disbursed" />
                ) : state.payrollFinalized ? (
                  <StatusBadge tone="success" label="Finalized & Locked" />
                ) : (
                  <StatusBadge tone="warning" label="In Review" />
                )}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 pt-4 border-t border-light-outline-variant items-end">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">Payroll period</span>
              <input
                type="month"
                value={payrollPeriod}
                onChange={(event) => setPayrollPeriod(event.target.value)}
                className="rounded border border-light-outline px-3 py-2.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">Working days</span>
              <input
                type="number"
                min="1"
                value={workingDays}
                onChange={(event) => setWorkingDays(event.target.value)}
                className="rounded border border-light-outline px-3 py-2.5"
              />
            </label>
            <button
              type="button"
              disabled={payrollLoading}
              onClick={calculatePayroll}
              className="rounded bg-light-primary text-light-on-primary px-4 py-2.5 font-label disabled:opacity-60"
            >
              {payrollLoading ? 'Working...' : 'Calculate Payroll'}
            </button>
          </div>
          {payrollError && <p role="alert" className="text-light-error">{payrollError}</p>}
          {payrollRuns.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-t border-light-outline-variant">
                <thead>
                  <tr className="border-b border-light-outline-variant">
                    <th className="px-3 py-2">Run</th>
                    <th className="px-3 py-2">Period</th>
                    <th className="px-3 py-2">Items</th>
                    <th className="px-3 py-2">Gross</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payrollRuns.map((run) => (
                    <tr key={run.id} className="border-b border-light-outline-variant">
                      <td className="px-3 py-2 font-mono">{run.runId}</td>
                      <td className="px-3 py-2">{run.period}</td>
                      <td className="px-3 py-2">{run._count?.items ?? 0}</td>
                      <td className="px-3 py-2">{formatINR(Number(run.totalGross))}</td>
                      <td className="px-3 py-2">{run.status}</td>
                      <td className="px-3 py-2">
                        {run.status === 'DRAFT' && (
                          <button
                            type="button"
                            disabled={payrollLoading}
                            onClick={() => finalizePayrollRun(run.id)}
                            className="rounded border border-light-primary text-light-primary px-3 py-1.5"
                          >
                            Finalize
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {section === 'billing' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md">T11 Learning Hub Invoices</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Track issued invoices, partial settlements, and generated monthly billing drafts.
              </p>
            </div>
            <button
              type="button"
              onClick={generateT11Invoice}
              className="px-3.5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
            >
              Generate March Draft
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Invoice</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Period</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Amount</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Balance Due</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.invoices.map((inv) => {
                  const balance = inv.amount - inv.paidAmount;
                  return (
                    <tr key={inv.id} className="hover:bg-light-surface-container-low">
                      <td className="px-4 py-3">
                        <p className="font-mono text-mono-md">{inv.invoiceNumber}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Due {inv.dueDate}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm">{inv.period}</td>
                      <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                        {formatINR(inv.amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                        {formatINR(balance)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={
                            inv.status === 'Paid'
                              ? 'success'
                              : inv.status === 'Partial'
                                ? 'warning'
                                : 'neutral'
                          }
                          label={inv.status}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {balance > 0 ? (
                          <button
                            type="button"
                            onClick={() => recordInvoicePayment(inv.id, balance)}
                            className="px-3 py-1.5 rounded bg-success-container text-on-success-container hover:bg-success hover:text-on-success font-label text-label-sm transition-colors"
                          >
                            Mark Paid
                          </button>
                        ) : (
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'reports' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-title-md">Billing vs Employment Cost</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  March 2027 T11 Learning Hub contribution (34.7% gross margin)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  downloadCSV(
                    'loopx-t11-margin-march-2027.csv',
                    ['Employee Code', 'Name', 'Project', 'Payable Gross', 'T11 Billable', 'Margin'],
                    state.employees
                      .filter((e) => e.client)
                      .map((e) => [
                        e.empCode,
                        e.name,
                        e.project ?? '',
                        e.payableGross,
                        e.billableAmount,
                        e.billableAmount - e.payableGross,
                      ])
                  );
                  pushToast('Margin report CSV downloaded.', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
            </div>
            <div className="flex flex-col gap-4 pt-2">
              {[
                { label: 'T11 Monthly Billing', value: 784200, pct: 100, bar: 'bg-brand-navy' },
                { label: 'Direct Employment Cost', value: 512400, pct: 65, bar: 'bg-brand-orange' },
                { label: 'Client Contribution', value: 271800, pct: 35, bar: 'bg-success' },
              ].map((item) => (
                <div key={item.label} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-body-sm">
                    <span className="text-light-on-surface-variant">{item.label}</span>
                    <span className="font-mono tabular-nums font-medium">{formatINR(item.value)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                    <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
            <h2 className="font-title text-title-md">Verified Days by Project</h2>
            <div className="flex flex-col gap-4 pt-2">
              {Object.entries(state.projectVerifiedDays).map(([project, days]) => {
                const maxDays = Math.max(300, ...Object.values(state.projectVerifiedDays));
                return (
                  <div key={project} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-body-sm">
                      <span className="text-light-on-surface-variant">{project}</span>
                      <span className="font-mono tabular-nums font-medium">{days} days</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                      <div
                        className="h-full rounded-full bg-light-primary-container"
                        style={{ width: `${Math.min(100, Math.round((days / maxDays) * 100))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </section>
      )}

      {section === 'settings' && (
        <section className="max-w-2xl bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-headline-md">Cycle Configuration</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Adjust payroll cycle metadata reflected across all four LoopX portals.
            </p>
          </div>
          <form
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              updateSettings({
                cutoffDate: draftCutoff,
                workingDays: Math.max(1, Number(draftWorkingDays) || 22),
              });
            }}
          >
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm" htmlFor="set-cutoff">
                T11 Attendance Cutoff
              </label>
              <input
                id="set-cutoff"
                type="text"
                value={draftCutoff}
                onChange={(e) => setDraftCutoff(e.target.value)}
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm" htmlFor="set-days">
                Scheduled Working Days
              </label>
              <input
                id="set-days"
                type="number"
                value={draftWorkingDays}
                onChange={(e) => setDraftWorkingDays(e.target.value)}
                className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md tabular-nums"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error font-label text-label-sm"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Demo Snapshot</span>
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
              >
                Save Settings
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Employee Detail Modal */}
      <Modal
        open={Boolean(selectedEmp)}
        title={selectedEmp?.name ?? ''}
        subtitle={
          selectedEmp ? `${selectedEmp.empCode} · ${selectedEmp.roleTitle}` : undefined
        }
        onClose={() => setSelectedEmp(null)}
      >
        {selectedEmp && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                T11 Verification Status
              </span>
              {statusBadgeFor(selectedEmp.t11Status)}
            </div>
            <dl className="divide-y divide-light-outline-variant border-t border-b border-light-outline-variant">
              <div className="py-2.5 flex justify-between text-body-sm">
                <dt className="text-light-on-surface-variant">Client / Project</dt>
                <dd className="font-medium">{selectedEmp.project ?? 'Internal'}</dd>
              </div>
              <div className="py-2.5 flex justify-between text-body-sm">
                <dt className="text-light-on-surface-variant">Salary Model</dt>
                <dd>{selectedEmp.salaryBasisLabel}</dd>
              </div>
              <div className="py-2.5 flex justify-between text-body-sm">
                <dt className="text-light-on-surface-variant">Payable Gross</dt>
                <dd className="font-mono tabular-nums">{formatINR(selectedEmp.payableGross)}</dd>
              </div>
              <div className="py-2.5 flex justify-between text-body-sm">
                <dt className="text-light-on-surface-variant">Statutory Deductions</dt>
                <dd className="font-mono tabular-nums">{formatINR(selectedEmp.deductions)}</dd>
              </div>
              <div className="py-2.5 flex justify-between text-body-sm">
                <dt className="text-light-on-surface-variant">Net Payable</dt>
                <dd className="font-mono tabular-nums font-medium">{formatINR(selectedEmp.netPay)}</dd>
              </div>
              <div className="py-2.5 flex justify-between text-body-sm">
                <dt className="text-light-on-surface-variant">T11 Billable Amount</dt>
                <dd className="font-mono tabular-nums text-success font-medium">
                  {formatINR(selectedEmp.billableAmount)}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedEmp(null)}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Employee Modal */}
      <Modal
        open={addEmpOpen}
        title="Add Employee"
        subtitle="Onboard a new employee or C2H resource to LoopX Payroll"
        onClose={() => setAddEmpOpen(false)}
      >
        <form onSubmit={handleAddEmployee} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="font-label text-label-sm" htmlFor="emp-name">Full Name</label>
            <input
              id="emp-name"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Rohan Kulkarni"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm" htmlFor="emp-email">Email</label>
            <input
              id="emp-email"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="rohan@loopx.in"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm" htmlFor="emp-role">Role Title</label>
            <input
              id="emp-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Frontend Engineer"
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm" htmlFor="emp-dept">Department</label>
            <select
              id="emp-dept"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-white"
            >
              <option>Engineering</option>
              <option>Content Ops</option>
              <option>Quality Assurance</option>
              <option>People Ops</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm" htmlFor="emp-proj">Allocation</label>
            <select
              id="emp-proj"
              value={newProject}
              onChange={(e) => setNewProject(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-white"
            >
              <option>T11 Assessment API</option>
              <option>T11 LMS Frontend</option>
              <option>T11 Content Ops</option>
              <option>Internal</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm" htmlFor="emp-model">Salary Model</label>
            <select
              id="emp-model"
              value={newModel}
              onChange={(e) => setNewModel(e.target.value as SalaryModel)}
              className="rounded border border-light-outline-variant px-3 py-2 text-body-md bg-white"
            >
              <option>Monthly</option>
              <option>Daily</option>
              <option>Hourly</option>
              <option>Project</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm" htmlFor="emp-rate">Rate (INR)</label>
            <input
              id="emp-rate"
              type="number"
              min="1"
              required
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md tabular-nums"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={() => setAddEmpOpen(false)}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-primary font-label text-label-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Add to Roster
            </button>
          </div>
        </form>
      </Modal>
    </PortalShell>
  );
}
