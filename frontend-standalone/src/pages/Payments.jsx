import { CreditCard } from 'lucide-react';
import { format } from 'date-fns';
import { mockPayments, mockInvoices } from '../mockData';

const Payments = () => {
  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      succeeded: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getInvoiceNumber = (invoiceId) => {
    const invoice = mockInvoices.find(inv => inv._id === invoiceId);
    return invoice ? invoice.invoiceNumber : 'N/A';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-600 mt-1">Track and manage payment transactions</p>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Transaction ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Invoice</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Method</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
              </tr>
            </thead>
            <tbody>
              {mockPayments.map((payment) => (
                <tr key={payment._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono text-sm text-gray-700">
                    {payment.transactionId.substring(0, 16)}...
                  </td>
                  <td className="py-3 px-4 text-gray-700">{getInvoiceNumber(payment.invoiceId)}</td>
                  <td className="py-3 px-4 text-gray-900 font-medium">
                    ${payment.amount.toFixed(2)} {payment.currency}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <CreditCard className="w-5 h-5" />
                      <span className="capitalize">{payment.paymentMethod}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(payment.status)}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-700">
                    {format(new Date(payment.createdAt), 'MMM dd, yyyy HH:mm')}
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

export default Payments;
