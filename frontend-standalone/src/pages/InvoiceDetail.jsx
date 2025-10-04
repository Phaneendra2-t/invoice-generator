import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { mockInvoices } from '../mockData';

const InvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const invoice = mockInvoices.find(inv => inv._id === id);

  if (!invoice) {
    return <div>Invoice not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <button onClick={() => navigate('/invoices')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Invoice {invoice.invoiceNumber}</h1>
          <p className="text-gray-600 mt-1">View invoice details</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Invoice Information</h2>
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
                <p className="font-medium text-gray-900">{format(new Date(invoice.issueDate), 'MMM dd, yyyy')}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Due Date</label>
                <p className="font-medium text-gray-900">{format(new Date(invoice.dueDate), 'MMM dd, yyyy')}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Amount</label>
                <p className="font-medium text-gray-900 text-xl">${invoice.amount.toFixed(2)} {invoice.currency}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Vendor Information</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">Name</label>
                <p className="font-medium text-gray-900">{invoice.vendorName}</p>
              </div>
              {invoice.vendorEmail && (
                <div>
                  <label className="text-sm text-gray-600">Email</label>
                  <p className="font-medium text-gray-900">{invoice.vendorEmail}</p>
                </div>
              )}
            </div>
          </div>

          {invoice.lineItems && invoice.lineItems.length > 0 && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Line Items</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 text-sm font-semibold text-gray-700">Description</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-700">Qty</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-700">Unit Price</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.lineItems.map((item, index) => (
                      <tr key={index} className="border-b border-gray-100">
                        <td className="py-2 text-gray-900">{item.description}</td>
                        <td className="py-2 text-right text-gray-700">{item.quantity}</td>
                        <td className="py-2 text-right text-gray-700">${item.unitPrice.toFixed(2)}</td>
                        <td className="py-2 text-right font-medium text-gray-900">${item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {invoice.ocrData && (
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">OCR Details</h2>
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
                    <p className="text-sm text-gray-700 mt-1">{(invoice.ocrData.confidence * 100).toFixed(1)}%</p>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Processing Time</label>
                  <p className="font-medium text-gray-900">{invoice.ocrData.processingTime}ms</p>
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
