import { useState } from 'react';
import { useMutation } from 'react-query';
import { Download, Calendar } from 'lucide-react';
import { reconciliationAPI } from '../lib/api';
import { format, subDays } from 'date-fns';

const Reconciliation = () => {
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 30), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [report, setReport] = useState<any>(null);

  const generateMutation = useMutation(
    () => reconciliationAPI.generateReport(startDate, endDate),
    {
      onSuccess: (response) => {
        setReport(response.data.data);
      },
    }
  );

  const exportMutation = useMutation(() =>
    reconciliationAPI.exportPDF(startDate, endDate).then((response) => {
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reconciliation_report_${Date.now()}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Reconciliation</h1>
        <p className="text-gray-600 mt-1">
          Generate reports and reconcile payments
        </p>
      </div>

      {/* Date Range Selector */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Select Report Period
        </h2>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex items-end space-x-2">
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isLoading}
              className="btn btn-primary"
            >
              {generateMutation.isLoading ? 'Generating...' : 'Generate Report'}
            </button>
            {report && (
              <button
                onClick={() => exportMutation.mutate()}
                disabled={exportMutation.isLoading}
                className="btn btn-secondary flex items-center"
              >
                <Download className="w-4 h-4 mr-2" />
                Export PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Report Summary */}
      {report && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card">
              <p className="text-sm text-gray-600">Total Invoices</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {report.summary.totalInvoices}
              </p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Paid Invoices</p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {report.summary.totalPaid}
              </p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Outstanding</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">
                {report.summary.totalOutstanding}
              </p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Overdue</p>
              <p className="text-3xl font-bold text-red-600 mt-2">
                {report.summary.totalOverdue}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Amount Summary */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Amount Summary
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Amount</span>
                  <span className="text-xl font-bold text-gray-900">
                    ${report.summary.totalAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Paid Amount</span>
                  <span className="text-xl font-bold text-green-600">
                    ${report.summary.paidAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Outstanding Amount</span>
                  <span className="text-xl font-bold text-yellow-600">
                    ${report.summary.outstandingAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Aging Report */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Aging Report
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Current (Not Due)</span>
                  <span className="font-medium text-gray-900">
                    ${report.agingReport.current.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">1-30 Days</span>
                  <span className="font-medium text-yellow-600">
                    ${report.agingReport.days30.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">31-60 Days</span>
                  <span className="font-medium text-orange-600">
                    ${report.agingReport.days60.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">61-90 Days</span>
                  <span className="font-medium text-red-600">
                    ${report.agingReport.days90.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Over 90 Days</span>
                  <span className="font-medium text-red-700">
                    ${report.agingReport.over90.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Discrepancies */}
          {report.discrepancies && report.discrepancies.length > 0 && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Discrepancies ({report.discrepancies.length})
              </h2>
              <div className="space-y-3">
                {report.discrepancies.map((item: any, index: number) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border-l-4 ${
                      item.severity === 'high'
                        ? 'bg-red-50 border-red-500'
                        : item.severity === 'medium'
                        ? 'bg-yellow-50 border-yellow-500'
                        : 'bg-blue-50 border-blue-500'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">
                          Invoice {item.invoiceNumber}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">{item.issue}</p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          item.severity === 'high'
                            ? 'bg-red-100 text-red-800'
                            : item.severity === 'medium'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {item.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Reconciliation;
