import { FileText, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { mockStats } from '../mockData';

const Dashboard = () => {
  const stats = [
    {
      name: 'Total Invoices',
      value: mockStats.invoices.byStatus.reduce((sum, item) => sum + item.count, 0),
      icon: FileText,
      color: 'bg-blue-500',
    },
    {
      name: 'Total Payments',
      value: mockStats.payments.byStatus.reduce((sum, item) => sum + item.count, 0),
      icon: DollarSign,
      color: 'bg-green-500',
    },
    {
      name: 'Approved',
      value: mockStats.invoices.byStatus.find(item => item._id === 'approved')?.count || 0,
      icon: CheckCircle,
      color: 'bg-purple-500',
    },
    {
      name: 'Pending',
      value: mockStats.invoices.byStatus.find(item => item._id === 'pending')?.count || 0,
      icon: Clock,
      color: 'bg-yellow-500',
    },
  ];

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Overview of your invoice automation system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.name}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Invoice Status Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={mockStats.invoices.byStatus}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={mockStats.payments.byStatus}
                dataKey="count"
                nameKey="_id"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {mockStats.payments.byStatus.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Currency Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mockStats.invoices.byCurrency.map((item) => (
            <div key={item._id} className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">{item._id}</span>
                <span className="text-lg font-bold text-gray-900">{item.count}</span>
              </div>
              <p className="text-sm text-gray-500 mt-1">Total: ${item.totalAmount.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
