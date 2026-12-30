import { Printer } from 'lucide-react';
import { Modal } from './UI';
import { LoopXLogo } from './LoopXLogo';
import type { PayslipRecord } from '../types';
import { formatINR } from '../utils/format';

export function PayslipModal({
  payslip,
  onClose,
}: {
  payslip: PayslipRecord | null;
  onClose: () => void;
}) {
  if (!payslip) return null;

  return (
    <Modal
      open={Boolean(payslip)}
      title={`Payslip · ${payslip.period}`}
      subtitle={`${payslip.employeeName} · ${payslip.empCode}`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col gap-5">
        <div className="border border-light-outline-variant rounded-md p-5 flex flex-col gap-5 bg-light-surface-container-lowest">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
            <LoopXLogo />
            <div className="text-right">
              <p className="font-label text-label-sm text-light-on-surface">
                LoopX Technologies Pvt. Ltd.
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Bengaluru, Karnataka · Salary Statement
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
            <div>
              <dt className="font-body text-body-sm text-light-on-surface-variant">Employee</dt>
              <dd className="font-label text-label-sm text-light-on-surface mt-0.5">
                {payslip.employeeName}
              </dd>
            </div>
            <div>
              <dt className="font-body text-body-sm text-light-on-surface-variant">Employee ID</dt>
              <dd className="font-mono text-mono-md text-light-on-surface tabular-nums mt-0.5">
                {payslip.empCode}
              </dd>
            </div>
            <div>
              <dt className="font-body text-body-sm text-light-on-surface-variant">Payable Days</dt>
              <dd className="font-mono text-mono-md text-light-on-surface tabular-nums mt-0.5">
                {payslip.payableDays} / {payslip.totalDays}
              </dd>
            </div>
            <div>
              <dt className="font-body text-body-sm text-light-on-surface-variant">Paid Date</dt>
              <dd className="font-body text-body-sm text-light-on-surface mt-0.5">
                {payslip.paidDate}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-light-outline-variant">
            <div>
              <h3 className="font-label text-label-sm text-light-on-surface mb-2.5">Earnings</h3>
              <dl className="flex flex-col gap-2">
                <div className="flex justify-between text-body-sm">
                  <dt className="text-light-on-surface-variant">Basic Salary</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.basic)}</dd>
                </div>
                <div className="flex justify-between text-body-sm">
                  <dt className="text-light-on-surface-variant">HRA</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.hra)}</dd>
                </div>
                <div className="flex justify-between text-body-sm">
                  <dt className="text-light-on-surface-variant">Other Allowances</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.allowances)}</dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-light-outline-variant font-label text-label-sm">
                  <dt>Gross Earnings</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.gross)}</dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="font-label text-label-sm text-light-on-surface mb-2.5">Deductions</h3>
              <dl className="flex flex-col gap-2">
                <div className="flex justify-between text-body-sm">
                  <dt className="text-light-on-surface-variant">Provident Fund (PF)</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.pfDeduction)}</dd>
                </div>
                <div className="flex justify-between text-body-sm">
                  <dt className="text-light-on-surface-variant">Karnataka PT</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.ptDeduction)}</dd>
                </div>
                <div className="flex justify-between text-body-sm">
                  <dt className="text-light-on-surface-variant">TDS</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.tdsDeduction)}</dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-light-outline-variant font-label text-label-sm">
                  <dt>Total Deductions</dt>
                  <dd className="font-mono tabular-nums">{formatINR(payslip.deductions)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="bg-success-container text-on-success-container rounded p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-label text-label-sm">Net Pay Disbursed</p>
              <p className="font-mono text-body-sm tabular-nums opacity-90">
                UTR Reference: {payslip.utrReference}
              </p>
            </div>
            <p className="font-headline text-headline-lg tabular-nums">
              {formatINR(payslip.netPaid)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-label-sm"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
