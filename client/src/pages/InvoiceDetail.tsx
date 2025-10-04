import { useQuery } from 'react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Calendar, DollarSign, User, Mail } from 'lucide-react';
import { invoiceAPI } from '../lib/api';
import { format } from 'date-fns';

const InvoiceDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: invoice, isLoading } = useQuery(
    ['invoice', id],
    () => invoiceAPI.get(id!).then((res) => res.data.data),
    { enabled: !!id }
  );

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        <p className="text-gray-600 mt-4">Loading invoice...</p>
      </div>
    );
  }

  if (!invoice) {
    return <div>Invoice not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate('/invoices')}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Invoice {invoice.invoiceNumber}
          </h1>
          <p className="text-gray-600 mt-1">View invoice details</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Invoice Information
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600">Invoice Number</label>
                <p className="font-medium text-gray-900">{invoice.invoiceNumber}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Status</label>
                <p className="font-medium text-gray-900 capitalize">{invoice.status}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Issue Date</label>
                <p className="font-medium text-gray-900">
                  {format(new Date(invoice.issueDate), 'MMM dd, yyyy')}
                </p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Due Date</label>
                <p className="font-medium text-gray-900">
                  {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                </p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Amount</label>
                <p className="font-medium text-gray-900 text-xl">
                  {invoice.amount.toFixed(2)} {invoice.currency}
                </p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Currency</label>
                <p className="font-medium text-gray-900">{invoice.currency}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Vendor Information
            </h2>
            <div className="space-y-3">
              <div className="flex items-center">
                <User className="w-5 h-5 text-gray-400 mr-3" />
                <div>
                  <label className="text-sm text-gray-600">Name</label>
                  <p className="font-medium text-gray-900">{invoice.vendorName}</p>
                </div>
              </div>
              {invoice.vendorEmail && (
                <div className="flex items-center">
                  <Mail className="w-5 h-5 text-gray-400 mr-3" />
                  <div>
                    <label className="text-sm text-gray-600">Email</label>
                    <p className="font-medium text-gray-900">{invoice.vendorEmail}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {invoice.lineItems && invoice.lineItems.length > 0 && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Line Items
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 text-sm font-semibold text-gray-700">
                        Description
                      </th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-700">
                        Qty
                      </th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-700">
                        Unit Price
                      </th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-700">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.lineItems.map((item: any, index: number) => (
                      <tr key={index} className="border-b border-gray-100">
                        <td className="py-2 text-gray-900">{item.description}</td>
                        <td className="py-2 text-right text-gray-700">{item.quantity}</td>
                        <td className="py-2 text-right text-gray-700">
                          {item.unitPrice.toFixed(2)}
                        </td>
                        <td className="py-2 text-right font-medium text-gray-900">
                          {item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {invoice.ocrData && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                OCR Details
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-600">Confidence</label>
                  <div className="mt-1">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full"
                        style={{ width: `${invoice.ocrData.confidence * 100}%` }}
                      />
                    </div>
                    <p className="text-sm text-gray-700 mt-1">
                      {(invoice.ocrData.confidence * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Processing Time</label>
                  <p className="font-medium text-gray-900">
                    {invoice.ocrData.processingTime}ms
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Language</label>
                  <p className="font-medium text-gray-900">{invoice.ocrData.language}</p>
                </div>
              </div>
            </div>
          )}

          {invoice.validationFlags && invoice.validationFlags.hasDiscrepancies && (
            <div className="card bg-yellow-50 border-yellow-200">
              <h2 className="text-lg font-semibold text-yellow-900 mb-2">
                Validation Issues
              </h2>
              <ul className="space-y-1">
                {invoice.validationFlags.issues.map((issue: string, index: number) => (
                  <li key={index} className="text-sm text-yellow-800">
                    • {issue}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {invoice.approvalData && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Approval Details
              </h2>
              <div className="space-y-2">
                <div>
                  <label className="text-sm text-gray-600">Approved By</label>
                  <p className="font-medium text-gray-900">
                    {invoice.approvalData.approvedBy || 'System'}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Approved At</label>
                  <p className="font-medium text-gray-900">
                    {format(new Date(invoice.approvalData.approvedAt), 'MMM dd, yyyy HH:mm')}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Auto-Approved</label>
                  <p className="font-medium text-gray-900">
                    {invoice.approvalData.autoApproved ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvoiceDetail;
