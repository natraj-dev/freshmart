import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag, DollarSign, Users, Package,
  TrendingUp, AlertTriangle, ChevronRight
} from 'lucide-react'
import { adminAPI } from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'

const STATUS_COLORS = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

const PIE_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444']

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([adminAPI.dashboard(), adminAPI.users()])
      .then(([sRes, uRes]) => {
        setStats(sRes.data)
        setUsers(uRes.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => <div key={i} className="card animate-pulse h-28" />)}
      </div>
    </div>
  )

  const kpiCards = [
    { label: 'Total Orders', value: stats?.total_orders, icon: <ShoppingBag size={24} />, color: 'text-blue-600 bg-blue-100' },
    { label: 'Total Revenue', value: `₹${stats?.total_revenue?.toLocaleString()}`, icon: <DollarSign size={24} />, color: 'text-green-600 bg-green-100' },
    { label: 'Customers', value: stats?.total_customers, icon: <Users size={24} />, color: 'text-purple-600 bg-purple-100' },
    { label: 'Products', value: stats?.total_products, icon: <Package size={24} />, color: 'text-orange-600 bg-orange-100' },
  ]

  // Build order status chart data from recent orders
  const statusCount = {}
  stats?.recent_orders?.forEach(o => {
    statusCount[o.order_status] = (statusCount[o.order_status] || 0) + 1
  })
  const statusChartData = Object.entries(statusCount).map(([name, value]) => ({ name, value }))

  // Revenue by day from recent orders
  const revenueByDay = {}
  stats?.recent_orders?.forEach(o => {
    const day = new Date(o.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
    revenueByDay[day] = (revenueByDay[day] || 0) + o.total_amount
  })
  const revenueChartData = Object.entries(revenueByDay)
    .slice(-7)
    .map(([date, amount]) => ({ date, amount: Math.round(amount) }))

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back! Here's what's happening.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/products" className="btn-primary flex items-center gap-2">
            <Package size={16} /> Manage Products
          </Link>
          <Link to="/admin/orders" className="btn-secondary flex items-center gap-2">
            <ShoppingBag size={16} /> View Orders
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {kpiCards.map((kpi, i) => (
          <div key={i} className="card flex items-center gap-4">
            <div className={`p-3 rounded-xl ${kpi.color}`}>{kpi.icon}</div>
            <div>
              <p className="text-sm text-gray-500">{kpi.label}</p>
              <p className="text-2xl font-bold text-gray-800">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Revenue Chart */}
        <div className="card">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-green-600" /> Revenue Trend
          </h2>
          {revenueChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={revenueChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [`₹${v}`, 'Revenue']} />
                <Bar dataKey="amount" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">No order data yet</div>
          )}
        </div>

        {/* Order Status Pie */}
        <div className="card">
          <h2 className="font-bold text-gray-800 mb-4">Order Status Breakdown</h2>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusChartData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {statusChartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">No order data yet</div>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800">Recent Orders</h2>
            <Link to="/admin/orders" className="text-sm text-green-600 hover:underline flex items-center gap-1">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {stats?.recent_orders?.slice(0, 6).map(order => (
              <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-gray-700">Order #{order.id}</p>
                  <p className="text-xs text-gray-400">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.order_status]}`}>
                    {order.order_status}
                  </span>
                  <span className="text-sm font-bold text-green-700">₹{order.total_amount}</span>
                </div>
              </div>
            ))}
            {(!stats?.recent_orders || stats.recent_orders.length === 0) && (
              <p className="text-sm text-gray-400 text-center py-4">No orders yet</p>
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="card">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <AlertTriangle size={18} className="text-orange-500" /> Low Stock Alerts
          </h2>
          <div className="space-y-3">
            {stats?.low_stock_products?.slice(0, 6).map(p => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <p className="text-sm font-semibold text-gray-700 truncate mr-2">{p.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                  p.stock_quantity === 0 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                }`}>
                  {p.stock_quantity === 0 ? 'Out of stock' : `${p.stock_quantity} left`}
                </span>
              </div>
            ))}
            {(!stats?.low_stock_products || stats.low_stock_products.length === 0) && (
              <p className="text-sm text-gray-400 text-center py-4">All products well-stocked ✅</p>
            )}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card mt-6">
        <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Users size={18} className="text-purple-600" /> Registered Users
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-3 text-gray-500 font-medium">ID</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">Username</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">Email</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">Role</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-2 px-3 text-gray-500">#{u.id}</td>
                  <td className="py-2 px-3 font-semibold text-gray-700">{u.username}</td>
                  <td className="py-2 px-3 text-gray-600">{u.email}</td>
                  <td className="py-2 px-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <p className="text-center text-gray-400 py-6 text-sm">No users registered yet</p>}
        </div>
      </div>
    </div>
  )
}
