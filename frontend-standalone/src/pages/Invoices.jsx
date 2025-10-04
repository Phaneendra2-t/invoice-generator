import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Eye, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { mockInvoices, addMockInvoice, updateMockInvoice } from '../mockData';

const Invoices = () => {
  const [invoices, setInvoices] = useState(mockInvoices);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploading(true);
      setTimeout(() => {
        const newInvoice = addMockInvoice({
          vendorName: 'New Vendor',
          amount: Math.random() * 1000 + 100,
          currency: 'USD',
          issueDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          lineItems: [
            { description: 'Service', quantity: 1, unitPrice: 500, total: 500 }
          ]
        });
        setInvoices([...mockInvoices]);
        setUploading(false);
        setShowUpload(false);
      }, 1500);
    }
  };

  const handleApprove = (id) => {
    updateMockInvoice(id, { status: 'approved' });
    setInvoices([...mockInvoices]);
  };

  const handleReject = (id) => {
    updateMockInvoice(id, { status: 'rejected' });
    setInvoices([...mockInvoices]);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      paid: 'bg-emerald-100 text-emerald-800',
      rejected: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-600 mt-1">Manage and process your invoices</p>
        </div>
        <button
          onClick={() => setShowUpload(!showUpload)}
          className="btn btn-primary flex items-center"
        >
          <Upload className="w-5 h-5 mr-2" />
          Upload Invoice
        </button>
      </div>

      {showUpload && (
        <div className="card">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
            <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">Upload invoice file</p>
            <p className="text-sm text-gray-600 mb-4">PDF, PNG, JPG up to 10MB</p>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="btn btn-primary cursor-pointer">
              {uploading ? 'Processing...' : 'Select File'}
            </label>
          </div>
        </div>
      )}

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Invoice #</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Vendor</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Due Date</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium text-gray-900">{invoice.invoiceNumber}</td>
                  <td className="py-3 px-4 text-gray-700">{invoice.vendorName}</td>
                  <td className="py-3 px-4 text-gray-900 font-medium">
                    ${invoice.amount.toFixed(2)} {invoice.currency}
                  </td>
                  <td className="py-3 px-4 text-gray-700">
                    {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                      {invoice.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <Link
                        to={`/invoices/${invoice._id}`}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4 text-gray-600" />
                      </Link>
                      {invoice.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(invoice._id)}
                            className="p-2 hover:bg-green-50 rounded-lg transition-colors"
                            title="Approve"
                          >
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </button>
                          <button
                            onClick={() => handleReject(invoice._id)}
                            className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4 text-red-600" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Invoices;
