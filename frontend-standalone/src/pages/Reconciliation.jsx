import { useState } from 'react';
import { Download } from 'lucide-react';
import { format, subDays } from 'date-fns';
import { mockInvoices, mockPayments } from '../mockData';

const Reconciliation = () => {
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [report, setReport] = useState(null);

  const generateReport = () => {
    const totalInvoices = mockInvoices.length;
    const paidInvoices = mockInvoices.filter(inv => inv.status === 'paid').length;
    const totalAmount = mockInvoices.reduce((sum, inv) => sum + inv.amount, 0);
    const paidAmount = mockInvoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.amount, 0);

    setReport({
      summary: {
        totalInvoices,
        totalPaid: paidInvoices,
        totalOutstanding: totalInvoices - paidInvoices,
        totalOverdue: 0,
        totalAmount,
        paidAmount,
        outstandingAmount: totalAmount - paidAmount
      },
      agingReport: {
        current: 1500,
        days30: 350,
        days60: 0,
        days90: 0,
        over90: 0
      },
      discrepancies: []
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Reconciliation</h1>
        <p className="text-gray-600 mt-1">Generate reports and reconcile payments</p>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Report Period</h2>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex items-end space-x-2">
            <button onClick={generateReport} className="btn btn-primary">
              Generate Report
            </button>
            {report && (
              <button className="btn btn-secondary flex items-center">
                <Download className="w-4 h-4 mr-2" />
                Export PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card">
              <p className="text-sm text-gray-600">Total Invoices</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{report.summary.totalInvoices}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Paid Invoices</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{report.summary.totalPaid}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Outstanding</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">{report.summary.totalOutstanding}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Overdue</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{report.summary.totalOverdue}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Amount Summary</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Amount</span>
                  <span className="text-xl font-bold text-gray-900">${report.summary.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Paid Amount</span>
                  <span className="text-xl font-bold text-green-600">${report.summary.paidAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Outstanding Amount</span>
                  <span className="text-xl font-bold text-yellow-600">${report.summary.outstandingAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Aging Report</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Current (Not Due)</span>
                  <span className="font-medium text-gray-900">${report.agingReport.current.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">1-30 Days</span>
                  <span className="font-medium text-yellow-600">${report.agingReport.days30.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">31-60 Days</span>
                  <span className="font-medium text-orange-600">${report.agingReport.days60.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">61-90 Days</span>
                  <span className="font-medium text-red-600">${report.agingReport.days90.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Over 90 Days</span>
                  <span className="font-medium text-red-700">${report.agingReport.over90.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {report.discrepancies.length === 0 && (
            <div className="card bg-green-50 border-green-200">
              <p className="text-green-800 font-medium">✓ No discrepancies found. All payments reconciled successfully!</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Reconciliation;
