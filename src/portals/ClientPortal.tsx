import { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Users,
  CalendarDays,
  ReceiptText,
  Clock,
  CalendarCheck,
  CheckCheck,
  ShieldCheck,
} from 'lucide-react';
import { PortalShell, type NavItem } from '../components/PortalShell';
import { KpiCard, StatusBadge } from '../components/UI';
import { useLoopX } from '../store/LoopXContext';
import type { ClientSection, PortalRole } from '../types';
import { downloadCSV, formatINR } from '../utils/format';

export function ClientPortal({ onSwitchPortal }: { onSwitchPortal: (role: PortalRole) => void }) {
  const {
    state,
    approveAttendanceLog,
    rejectAttendanceLog,
    approveAllPendingClientLogs,
    pushToast,
  } = useLoopX();

  const [section, setSection] = useState<ClientSection>('verification');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'revision'>('all');
  const [remarkInput, setRemarkInput] = useState('');

  // Show the 5 primary queue entries plus any newly HR-approved logs
  const queueLogs = useMemo(() => {
    const primaryIds = new Set(['att-1', 'att-2', 'att-3', 'att-4', 'att-5']);
    return state.attendanceLogs.filter(
      (l) => primaryIds.has(l.id) || l.status === 'hr_approved' || l.status === 'revision_required'
    );
  }, [state.attendanceLogs]);

  const pendingLogs = queueLogs.filter((l) => l.status === 'hr_approved');
  const approvedLogs = queueLogs.filter((l) => l.status === 'client_approved');
  const revisionLogs = queueLogs.filter((l) => l.status === 'revision_required');

  const filteredLogs = useMemo(() => {
    if (filter === 'pending') return pendingLogs;
    if (filter === 'approved') return approvedLogs;
    if (filter === 'revision') return revisionLogs;
    return queueLogs;
  }, [filter, queueLogs, pendingLogs, approvedLogs, revisionLogs]);

  const totalVerifiedDays = Object.values(state.projectVerifiedDays).reduce((a, b) => a + b, 0);
  const staffVerifiedCount = Math.min(32, Math.max(0, 32 - pendingLogs.length));

  const navItems: NavItem[] = [
    {
      id: 'verification',
      label: 'Verification',
      icon: <ClipboardCheck className="w-5 h-5" />,
      badge: pendingLogs.length,
      badgeTone: 'secondary',
    },
    { id: 'staff', label: 'Allocated Staff', icon: <Users className="w-5 h-5" /> },
    { id: 'summary', label: 'Monthly Summary', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'invoices', label: 'Invoices', icon: <ReceiptText className="w-5 h-5" /> },
  ];

  const handleExportCSV = () => {
    downloadCSV(
      't11-attendance-march-2027.csv',
      ['Employee Code', 'Employee Name', 'Project', 'Work Date', 'Shift', 'Hours', 'Status'],
      queueLogs.map((l) => [
        l.empCode,
        l.employeeName,
        l.project,
        l.workDate,
        `${l.checkIn}-${l.checkOut} (${l.shiftType})`,
        l.hours.toFixed(1),
        l.status,
      ])
    );
    pushToast('T11 attendance CSV downloaded.', 'success');
  };

  // Strict client scoping: only allocated staff, NO internal salary data exposed!
  const allocatedStaff = state.employees.filter((e) => e.client === 'T11 Learning Hub');

  return (
    <PortalShell
      portal="client"
      onSwitchPortal={onSwitchPortal}
      navLabel="T11 Portal Navigation"
      navItems={navItems}
      activeNav={section}
      onSelectNav={(id) => setSection(id as ClientSection)}
      sidebarTopSlot={
        <div className="px-3 py-2 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-between gap-2">
          <span className="font-label text-label-sm">T11 Learning Hub</span>
          <ShieldCheck className="w-4 h-4 shrink-0" />
        </div>
      }
      userInitials="VD"
      userName="Vikram Desai"
      userRoleLabel="Client Admin · T11"
      pageTitle={
        section === 'verification'
          ? 'T11 Client Attendance Portal'
          : section === 'staff'
            ? 'Allocated Staff'
            : section === 'summary'
              ? 'Monthly Billable Summary'
              : 'Invoices'
      }
      pageSubtitle={`T11 Learning Hub · ${state.settings.cycleName} Cycle · Verify HR-approved attendance before ${state.settings.cutoffDate} cutoff`}
      headerActions={
        <>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-label text-label-lg">Export Attendance CSV</span>
          </button>
          <button
            type="button"
            onClick={approveAllPendingClientLogs}
            disabled={pendingLogs.length === 0}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded transition-colors whitespace-nowrap shrink-0 ${
              pendingLogs.length === 0
                ? 'bg-success-container text-on-success-container cursor-default'
                : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary'
            }`}
          >
            <CheckCheck className="w-4 h-4" />
            <span className="font-label text-label-lg">
              {pendingLogs.length === 0 ? 'All Logs Verified' : `Approve Pending (${pendingLogs.length})`}
            </span>
          </button>
        </>
      }
    >
      {section === 'verification' && (
        <>
          {/* 4 Scoped KPI Cards (No internal salary data exposed) */}
          <section
            aria-label="T11 Workforce & Attendance Metrics"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
          >
            <KpiCard
              label="Allocated to T11"
              value={32}
              subtext="Across 3 active T11 projects"
              icon={<Users className="w-5 h-5" />}
            />
            <KpiCard
              label="Pending Verification"
              value={pendingLogs.length}
              subtext={
                pendingLogs.length > 0
                  ? 'HR approved · Awaiting T11 sign-off'
                  : 'All logs verified for cutoff'
              }
              icon={<Clock className="w-5 h-5" />}
              iconTone={pendingLogs.length > 0 ? 'warning' : 'success'}
            />
            <KpiCard
              label="Approved Billable Days"
              value={totalVerifiedDays}
              subtext={`${staffVerifiedCount} of 32 allocated staff verified`}
              icon={<CalendarCheck className="w-5 h-5" />}
              iconTone="success"
            />
            <KpiCard
              label="March Billable Estimate"
              value={formatINR(784200)}
              subtext="Contracted T11 rates · Monthly cycle"
              icon={<ReceiptText className="w-5 h-5" />}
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
                      Attendance Verification Queue
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Review daily logs verified by LoopX HR and approve or request revision with remarks.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Verification status filter"
                    className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-container-low"
                  >
                    {(
                      [
                        { id: 'all', label: `All (${queueLogs.length})` },
                        { id: 'pending', label: `Pending (${pendingLogs.length})` },
                        { id: 'approved', label: `Approved (${approvedLogs.length})` },
                      ] as const
                    ).map((tab) => {
                      const active = filter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setFilter(tab.id)}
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
                        <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                          Employee &amp; Project
                        </th>
                        <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                          Work Date &amp; Shift
                        </th>
                        <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">
                          Hours
                        </th>
                        <th className="px-4 py-3 min-w-36 font-label text-label-sm text-light-on-surface-variant">
                          Status
                        </th>
                        <th className="px-4 py-3 text-right min-w-44 font-label text-label-sm text-light-on-surface-variant">
                          Decision
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center font-body text-body-sm text-light-on-surface-variant">
                            No logs found in this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-light-surface-container-low transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-body text-body-md font-medium">
                                  {log.employeeName}
                                </span>
                                <span className="font-body text-body-sm text-light-on-surface-variant">
                                  {log.empCode} · {log.project}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-mono text-mono-md tabular-nums">
                                  {log.workDate}
                                </span>
                                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                  {log.checkIn} – {log.checkOut} · {log.shiftType}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-mono-md tabular-nums">
                              {log.hours.toFixed(1)} hrs
                            </td>
                            <td className="px-4 py-3.5">
                              {log.status === 'client_approved' ? (
                                <StatusBadge tone="success" label="Client Approved" />
                              ) : log.status === 'revision_required' ? (
                                <StatusBadge tone="error" label="Revision Required" />
                              ) : (
                                <StatusBadge tone="warning" label="HR Approved" />
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {log.status === 'hr_approved' ? (
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => approveAttendanceLog(log.id)}
                                    className="px-2.5 py-1.5 rounded bg-success-container text-on-success-container hover:bg-success hover:text-on-success font-label text-label-sm transition-colors"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      rejectAttendanceLog(log.id, remarkInput);
                                      setRemarkInput('');
                                    }}
                                    className="px-2.5 py-1.5 rounded bg-light-error-container text-light-on-error-container hover:bg-light-error hover:text-light-on-error font-label text-label-sm transition-colors"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="font-body text-body-sm text-light-on-surface-variant">
                                  {log.status === 'client_approved' ? 'Verified by T11' : 'Returned to HR'}
                                </span>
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
                    Revision &amp; Remarks
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Rejected logs return to LoopX HR for correction
                  </p>
                </header>

                <div className="flex flex-col gap-2 max-h-44 overflow-y-auto">
                  {state.revisionRemarks.map((rem) => (
                    <div
                      key={rem.id}
                      className="p-3 rounded bg-light-error-container text-light-on-error-container flex flex-col gap-1"
                    >
                      <span className="font-label text-label-sm">
                        {rem.empCode} · {rem.employeeName}
                      </span>
                      <p className="font-body text-body-sm">{rem.message}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="t11-remark-input" className="font-label text-label-sm text-light-on-surface">
                    Add verification note
                  </label>
                  <textarea
                    id="t11-remark-input"
                    rows={2}
                    value={remarkInput}
                    onChange={(e) => setRemarkInput(e.target.value)}
                    placeholder="Enter reason if rejecting an attendance entry..."
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm px-3 py-2 focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                  />
                </div>
              </article>

              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
                <header>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Approved Billable Summary
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {state.settings.cycleName} verified units by T11 project
                  </p>
                </header>

                <dl className="flex flex-col gap-2">
                  {Object.entries(state.projectVerifiedDays).map(([project, days]) => (
                    <div key={project} className="flex items-center justify-between gap-2">
                      <dt className="font-body text-body-sm text-light-on-surface-variant">
                        {project}
                      </dt>
                      <dd className="font-mono text-mono-md tabular-nums">{days} days</dd>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <dt className="font-label text-label-sm text-light-on-surface">Total Verified</dt>
                    <dd className="font-title text-title-md text-success tabular-nums">
                      {totalVerifiedDays} days
                    </dd>
                  </div>
                </dl>
              </article>
            </div>
          </section>
        </>
      )}

      {section === 'staff' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">T11 Allocated Workforce</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Contracted client billing view only. Internal LoopX employee compensation is private.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Resource</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Role</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Project</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Contracted Billing</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {allocatedStaff.map((emp) => (
                  <tr key={emp.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3">
                      <p className="font-medium">{emp.name}</p>
                      <p className="font-mono text-body-sm text-light-on-surface-variant">{emp.empCode}</p>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm">{emp.roleTitle}</td>
                    <td className="px-4 py-3 font-body text-body-sm">{emp.project}</td>
                    <td className="px-4 py-3 text-right">
                      <p className="font-mono text-mono-md tabular-nums">{formatINR(emp.billableAmount)}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {emp.billableBasisLabel}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {emp.t11Status === 'approved' ? (
                        <StatusBadge tone="success" label="Verified" />
                      ) : emp.t11Status === 'pending' ? (
                        <StatusBadge tone="warning" label="Pending Review" />
                      ) : (
                        <StatusBadge tone="error" label="Revision" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'summary' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(state.projectVerifiedDays).map(([project, days]) => {
            const estimate =
              project === 'T11 LMS Frontend'
                ? 338400
                : project === 'T11 Content Ops'
                  ? 248600
                  : 197200;
            return (
              <article
                key={project}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-3"
              >
                <h3 className="font-title text-title-md">{project}</h3>
                <p className="font-display text-display-md tabular-nums text-light-primary">
                  {days}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Verified billable days · Est. {formatINR(estimate)}
                </p>
              </article>
            );
          })}
        </section>
      )}

      {section === 'invoices' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant">
            <h2 className="font-headline text-headline-md">T11 Invoice Statements</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Invoice</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Period</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Issued / Due</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Amount</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {state.invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-light-surface-container-low">
                    <td className="px-4 py-3 font-mono text-mono-md">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-body text-body-sm">{inv.period}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                      {inv.issuedDate} · Due {inv.dueDate}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-md tabular-nums">
                      {formatINR(inv.amount)}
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
    </PortalShell>
  );
}
