import { useQuery } from 'react-query';
import { FileText, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { invoiceAPI, paymentAPI } from '../lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  const { data: invoiceStats } = useQuery('invoiceStats', () =>
    invoiceAPI.stats().then((res) => res.data.data)
  );

  const { data: paymentStats } = useQuery('paymentStats', () =>
    paymentAPI.stats().then((res) => res.data.data)
  );

  const stats = [
    {
      name: 'Total Invoices',
      value: invoiceStats?.byStatus?.reduce((sum: number, item: any) => sum + item.count, 0) || 0,
      icon: FileText,
      color: 'bg-blue-500',
    },
    {
      name: 'Total Payments',
      value: paymentStats?.byStatus?.reduce((sum: number, item: any) => sum + item.count, 0) || 0,
      icon: DollarSign,
      color: 'bg-green-500',
    },
    {
      name: 'Approved',
      value: invoiceStats?.byStatus?.find((item: any) => item._id === 'approved')?.count || 0,
      icon: CheckCircle,
      color: 'bg-purple-500',
    },
    {
      name: 'Pending',
      value: invoiceStats?.byStatus?.find((item: any) => item._id === 'pending')?.count || 0,
      icon: Clock,
      color: 'bg-yellow-500',
    },
  ];

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Overview of your invoice automation system
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.name}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">
                    {stat.value}
                  </p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invoice Status Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Invoice Status Distribution
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={invoiceStats?.byStatus || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Status Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Payment Status
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={paymentStats?.byStatus || []}
                dataKey="count"
                nameKey="_id"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {(paymentStats?.byStatus || []).map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Currency Breakdown */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Currency Breakdown
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {invoiceStats?.byCurrency?.map((item: any) => (
            <div key={item._id} className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">
                  {item._id}
                </span>
                <span className="text-lg font-bold text-gray-900">
                  {item.count}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Total: ${item.totalAmount.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
