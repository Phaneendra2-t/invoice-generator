import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Link } from 'react-router-dom';
import { Upload, Search, Filter, Eye, CheckCircle, XCircle } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { invoiceAPI } from '../lib/api';
import { format } from 'date-fns';

const Invoices = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery(
    ['invoices', page, search, statusFilter],
    () =>
      invoiceAPI
        .list({
          page,
          limit: 20,
          vendorName: search || undefined,
          status: statusFilter || undefined,
        })
        .then((res) => res.data.data),
    { keepPreviousData: true }
  );

  const uploadMutation = useMutation(
    (file: File) => invoiceAPI.upload(file),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('invoices');
        setShowUpload(false);
      },
    }
  );

  const approveMutation = useMutation(
    (id: string) => invoiceAPI.approve(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('invoices');
      },
    }
  );

  const rejectMutation = useMutation(
    ({ id, reason }: { id: string; reason: string }) =>
      invoiceAPI.reject(id, reason),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('invoices');
      },
    }
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
    maxFiles: 1,
    onDrop: (files) => {
      if (files[0]) {
        uploadMutation.mutate(files[0]);
      }
    },
  });

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      extracted: 'bg-blue-100 text-blue-800',
      validated: 'bg-purple-100 text-purple-800',
      approved: 'bg-green-100 text-green-800',
      paid: 'bg-emerald-100 text-emerald-800',
      reconciled: 'bg-teal-100 text-teal-800',
      rejected: 'bg-red-100 text-red-800',
      overdue: 'bg-orange-100 text-orange-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-600 mt-1">
            Manage and process your invoices
          </p>
        </div>
        <button
          onClick={() => setShowUpload(!showUpload)}
          className="btn btn-primary flex items-center"
        >
          <Upload className="w-5 h-5 mr-2" />
          Upload Invoice
        </button>
      </div>

      {/* Upload Section */}
      {showUpload && (
        <div className="card">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-300 hover:border-primary-400'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">
              {isDragActive
                ? 'Drop the file here'
                : 'Drag & drop invoice file here'}
            </p>
            <p className="text-sm text-gray-600">
              or click to select file (PDF, PNG, JPG)
            </p>
            {uploadMutation.isLoading && (
              <p className="text-sm text-primary-600 mt-4">Uploading...</p>
            )}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by vendor name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          <div className="w-full md:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="extracted">Extracted</option>
              <option value="validated">Validated</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
              <option value="reconciled">Reconciled</option>
              <option value="rejected">Rejected</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoice List */}
      <div className="card">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading invoices...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Invoice #
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Vendor
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Amount
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Due Date
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data?.invoices?.map((invoice: any) => (
                    <tr key={invoice._id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">
                        {invoice.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {invoice.vendorName}
                      </td>
                      <td className="py-3 px-4 text-gray-900 font-medium">
                        {invoice.amount.toFixed(2)} {invoice.currency}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            invoice.status
                          )}`}
                        >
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
                          {invoice.status === 'validated' && (
                            <>
                              <button
                                onClick={() => approveMutation.mutate(invoice._id)}
                                className="p-2 hover:bg-green-50 rounded-lg transition-colors"
                                title="Approve"
                              >
                                <CheckCircle className="w-4 h-4 text-green-600" />
                              </button>
                              <button
                                onClick={() =>
                                  rejectMutation.mutate({
                                    id: invoice._id,
                                    reason: 'Manual rejection',
                                  })
                                }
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

            {/* Pagination */}
            {data?.pagination && (
              <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  Showing page {data.pagination.page} of {data.pagination.pages}
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="btn btn-secondary disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page >= data.pagination.pages}
                    className="btn btn-secondary disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Invoices;
