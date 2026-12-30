import { useMemo, useState } from 'react';
import {
  Banknote,
  ListChecks,
  FileText,
  Landmark,
  ReceiptText,
  Scale,
  Wallet,
  MinusCircle,
  AlertTriangle,
  BadgeCheck,
  Download,
} from 'lucide-react';
import { PortalShell, type NavItem } from '../components/PortalShell';
import { KpiCard, StatusBadge } from '../components/UI';
import { PayslipModal } from '../components/PayslipModal';
import { useLoopX } from '../store/LoopXContext';
import type { FinanceSection, PayslipRecord, PortalRole } from '../types';
import { downloadCSV, formatINR } from '../utils/format';

export function FinancePortal({ onSwitchPortal }: { onSwitchPortal: (role: PortalRole) => void }) {
  const {
    state,
    finalizePayroll,
    recordBankTransfer,
    resolveExceptionForEmployee,
    pushToast,
  } = useLoopX();

  const [section, setSection] = useState<FinanceSection>('payroll');
  const [statusFilter, setStatusFilter] = useState<'all' | 'cleared' | 'exception'>('all');
  const [paymentRef, setPaymentRef] = useState('HDFC-NEFT-20270330');
  const [paymentDate, setPaymentDate] = useState('2027-03-31');
  const [previewPayslip, setPreviewPayslip] = useState<PayslipRecord | null>(null);

  const previewEmployees = useMemo(
    () => state.employees.filter((e) => e.featuredInOverview),
    [state.employees]
  );

  const exceptionEmployees = useMemo(
    () => previewEmployees.filter((e) => e.t11Status !== 'approved'),
    [previewEmployees]
  );

  const filteredPreview = useMemo(() => {
    if (statusFilter === 'all') return previewEmployees;
    if (statusFilter === 'cleared') {
      return previewEmployees.filter((e) => e.t11Status === 'approved');
    }
    return exceptionEmployees;
  }, [previewEmployees, exceptionEmployees, statusFilter]);

  const navItems: NavItem[] = [
    { id: 'payroll', label: 'Payroll Run', icon: <Banknote className="w-5 h-5" /> },
    {
      id: 'approvals',
      label: 'Exceptions',
      icon: <ListChecks className="w-5 h-5" />,
      badge: exceptionEmployees.length,
      badgeTone: 'secondary',
    },
    { id: 'payslips', label: 'Payslips', icon: <FileText className="w-5 h-5" /> },
    { id: 'payments', label: 'Bank Transfers', icon: <Landmark className="w-5 h-5" /> },
    { id: 'billing', label: 'T11 Billing', icon: <ReceiptText className="w-5 h-5" /> },
    { id: 'compliance', label: 'Compliance', icon: <Scale className="w-5 h-5" /> },
  ];

  const handleExportBankSheet = () => {
    downloadCSV(
      `loopx-bank-sheet-${state.settings.runId.toLowerCase()}.csv`,
      ['Employee Code', 'Employee Name', 'Gross', 'Deductions', 'Net Payable', 'Status'],
      previewEmployees.map((e) => [
        e.empCode,
        e.name,
        e.payableGross.toFixed(2),
        e.deductions.toFixed(2),
        e.netPay.toFixed(2),
        e.t11Status === 'approved' ? 'Cleared' : 'Pending',
      ])
    );
    pushToast('Bank disbursement CSV sheet downloaded.', 'success');
  };

  return (
    <PortalShell
      portal="finance"
      onSwitchPortal={onSwitchPortal}
      navLabel="Finance Navigation"
      navItems={navItems}
      activeNav={section}
      onSelectNav={(id) => setSection(id as FinanceSection)}
      userInitials="MI"
      userName="Meenakshi Iyer"
      userRoleLabel="Finance Admin · LoopX"
      pageTitle={
        section === 'payroll'
          ? 'Payroll Processing'
          : section === 'approvals'
            ? 'Payroll Exceptions'
            : section === 'payslips'
              ? 'Published Payslips'
              : section === 'payments'
                ? 'Bank Transfer Register'
                : section === 'billing'
                  ? 'T11 Client Billing'
                  : 'Statutory Compliance'
      }
      pageSubtitle={`Run ${state.settings.runId} · ${state.settings.cycleName} · ${state.settings.workingDays} Scheduled Working Days`}
      headerActions={
        <>
          <button
            type="button"
            onClick={handleExportBankSheet}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-label text-label-lg">Export Bank Sheet</span>
          </button>
          <button
            type="button"
            onClick={finalizePayroll}
            disabled={state.payrollFinalized}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded transition-colors whitespace-nowrap shrink-0 ${
              state.payrollFinalized
                ? 'bg-success-container text-on-success-container cursor-default'
                : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary'
            }`}
          >
            <BadgeCheck className="w-4 h-4" />
            <span className="font-label text-label-lg">
              {state.payrollFinalized ? 'Payroll Finalized' : 'Finalize Payroll'}
            </span>
          </button>
        </>
      }
    >
      {section === 'payroll' && (
        <>
          {/* 4 Finance KPI Cards */}
          <section
            aria-label="Payroll Run Summary"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
          >
            <KpiCard
              label="Gross Earnings"
              value={formatINR(942800)}
              subtext="48 active employees"
              icon={<Wallet className="w-5 h-5" />}
              valueSize="headline"
            />
            <KpiCard
              label="Deductions"
              value={formatINR(58450)}
              subtext="PF, Karnataka PT & TDS"
              icon={<MinusCircle className="w-5 h-5" />}
              valueSize="headline"
            />
            <KpiCard
              label="Net Payable"
              value={formatINR(884350)}
              subtext={state.bankTransferRecorded ? 'Released via HDFC NEFT' : 'Ready for bank release'}
              icon={<Banknote className="w-5 h-5" />}
              iconTone="success"
              valueTone="success"
              valueSize="headline"
            />
            <KpiCard
              label="Exceptions"
              value={exceptionEmployees.length}
              subtext={
                exceptionEmployees.length > 0
                  ? 'Awaiting T11 verification'
                  : 'All exceptions cleared'
              }
              icon={<AlertTriangle className="w-5 h-5" />}
              iconTone={exceptionEmployees.length > 0 ? 'warning' : 'success'}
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
                      Salary Calculation Preview
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Prorated across {state.settings.workingDays} scheduled working days. Employer contributions calculated separately.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Payroll status filter"
                    className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-container-low"
                  >
                    {(
                      [
                        { id: 'all', label: `All (${previewEmployees.length})` },
                        {
                          id: 'cleared',
                          label: `Cleared (${previewEmployees.length - exceptionEmployees.length})`,
                        },
                        { id: 'exception', label: `Exceptions (${exceptionEmployees.length})` },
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
                        <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Employee</th>
                        <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Pay Basis</th>
                        <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Gross</th>
                        <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Deductions</th>
                        <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Net Pay</th>
                        <th className="px-4 py-3 min-w-36 font-label text-label-sm text-light-on-surface-variant">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {filteredPreview.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center font-body text-body-sm text-light-on-surface-variant">
                            No records match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredPreview.map((emp) => (
                          <tr key={emp.id} className="hover:bg-light-surface-container-low transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-body text-body-md font-medium">{emp.name}</span>
                                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                                  {emp.empCode}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-body text-body-md">{emp.salaryModel}</span>
                                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                  {emp.payableUnitsLabel}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md tabular-nums">
                              {formatINR(emp.payableGross)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                              {formatINR(emp.deductions)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md tabular-nums font-medium">
                              {formatINR(emp.netPay)}
                            </td>
                            <td className="px-4 py-3.5">
                              {emp.t11Status === 'approved' ? (
                                <StatusBadge tone="success" label="Cleared" />
                              ) : emp.t11Status === 'pending' ? (
                                <StatusBadge tone="warning" label="Pending T11" />
                              ) : (
                                <StatusBadge tone="error" label="Revision Flag" />
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right 4 Columns */}
            <div className="xl:col-span-4 flex flex-col gap-4">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Employer Cost Breakdown
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Tracked separately from employee net pay
                  </p>
                </header>

                <dl className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">Gross Salaries</dt>
                    <dd className="font-mono text-mono-md tabular-nums">{formatINR(942800)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">Employer PF</dt>
                    <dd className="font-mono text-mono-md tabular-nums">{formatINR(42100)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">Employer ESI</dt>
                    <dd className="font-mono text-mono-md tabular-nums">{formatINR(12480)}</dd>
                  </div>
                  <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <dt className="font-label text-label-sm text-light-on-surface">Employment Cost</dt>
                    <dd className="font-title text-title-md text-light-primary tabular-nums">
                      {formatINR(997380)}
                    </dd>
                  </div>
                </dl>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">Salary Release</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Record bank transfer reference after approval
                  </p>
                </header>

                <form
                  className="flex flex-col gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    recordBankTransfer(paymentRef, paymentDate);
                  }}
                >
                  <div className="flex flex-col gap-1">
                    <label htmlFor="payment-ref" className="font-label text-label-sm text-light-on-surface">
                      Transaction Reference
                    </label>
                    <input
                      id="payment-ref"
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md px-3 py-2 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="payment-date" className="font-label text-label-sm text-light-on-surface">
                      Release Date
                    </label>
                    <input
                      id="payment-date"
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md px-3 py-2 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                  <div className="pt-3 border-t border-light-outline-variant flex items-center justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-sm"
                    >
                      {state.bankTransferRecorded ? 'Update Transfer Record' : 'Record Bank Transfer'}
                    </button>
                  </div>
                </form>
              </article>
            </div>
          </section>
        </>
      )}

      {section === 'approvals' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">Attendance &amp; Verification Exceptions</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Clear exceptions after coordinating with LoopX HR and T11 Learning Hub.
            </p>
          </div>
          {exceptionEmployees.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-title text-title-md text-success">Zero Exceptions Remaining</p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                All allocated employees are cleared for final bank disbursement.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-light-outline-variant">
              {exceptionEmployees.map((emp) => {
                const remark = state.revisionRemarks.find((r) => r.empCode === emp.empCode);
                return (
                  <div
                    key={emp.id}
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-light-surface-container-low"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-title text-title-md">{emp.name}</span>
                        <span className="font-mono text-body-sm text-light-on-surface-variant">
                          {emp.empCode}
                        </span>
                        <StatusBadge
                          tone={emp.t11Status === 'pending' ? 'warning' : 'error'}
                          label={emp.t11Status === 'pending' ? 'Pending T11' : 'Revision Flag'}
                        />
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                        {remark
                          ? remark.message
                          : 'Awaiting T11 attendance sign-off before lock.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSwitchPortal('client')}
                        className="px-3 py-1.5 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
                      >
                        View in T11
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveExceptionForEmployee(emp.empCode)}
                        className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
                      >
                        Override &amp; Clear
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {section === 'payslips' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">Published Employee Payslips</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Preview or download generated PDF salary statements.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Employee</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Period</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Gross</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Net Paid</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">UTR</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Statement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.payslips.map((slip) => (
                  <tr key={slip.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3">
                      <p className="font-medium">{slip.employeeName}</p>
                      <p className="font-mono text-body-sm text-light-on-surface-variant">{slip.empCode}</p>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm">{slip.period}</td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                      {formatINR(slip.gross)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md text-success tabular-nums">
                      {formatINR(slip.netPaid)}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-md text-light-on-surface-variant">
                      {slip.utrReference}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewPayslip(slip)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-low text-light-primary hover:bg-light-surface-container font-label text-label-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>View PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'payments' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md">Corporate Bank Transfer History</h2>
            <button
              type="button"
              onClick={handleExportBankSheet}
              className="px-3.5 py-2 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
            >
              Export NEFT Sheet
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Run ID</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Reference</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Release Date</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Employees</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Amount</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.bankTransfers.map((bt) => (
                  <tr key={bt.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3 font-mono text-mono-md">{bt.runId}</td>
                    <td className="px-4 py-3 font-mono text-mono-md">{bt.reference}</td>
                    <td className="px-4 py-3 font-mono text-mono-md text-light-on-surface-variant">
                      {bt.releaseDate}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{bt.employeeCount}</td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                      {formatINR(bt.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone="success" label={bt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'billing' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">T11 Billing Reconciliation</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Client invoices tracked independently from internal employee payouts.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Invoice</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Period</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Billed</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Collected</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 font-mono text-mono-md">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-body text-body-sm">{inv.period}</td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                      {formatINR(inv.amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md text-success tabular-nums">
                      {formatINR(inv.paidAmount)}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'compliance' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Provident Fund (EPFO)', employee: 36850, employer: 42100, due: '15 Apr 2027' },
            { title: 'ESI Contribution', employee: 3120, employer: 12480, due: '15 Apr 2027' },
            { title: 'Karnataka PT & TDS', employee: 18480, employer: 0, due: '07 Apr 2027' },
          ].map((c) => (
            <article
              key={c.title}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-3"
            >
              <h3 className="font-title text-title-md">{c.title}</h3>
              <dl className="flex flex-col gap-2 text-body-sm">
                <div className="flex justify-between">
                  <dt className="text-light-on-surface-variant">Employee Share</dt>
                  <dd className="font-mono tabular-nums">{formatINR(c.employee)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-light-on-surface-variant">Employer Share</dt>
                  <dd className="font-mono tabular-nums">{formatINR(c.employer)}</dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-light-outline-variant font-label text-label-sm">
                  <dt>Total Filing</dt>
                  <dd className="font-mono tabular-nums">{formatINR(c.employee + c.employer)}</dd>
                </div>
              </dl>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Statutory due date: {c.due}
              </p>
            </article>
          ))}
        </section>
      )}

      <PayslipModal payslip={previewPayslip} onClose={() => setPreviewPayslip(null)} />
    </PortalShell>
  );
}
