import { useState, useEffect } from 'react'
import { ordersAPI, deliveriesAPI } from '../services/api'
import { Search, RefreshCw, Truck, Package } from 'lucide-react'
import toast from 'react-hot-toast'

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'DELIVERED', 'CANCELLED']
const DELIVERY_STATUSES = ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED']

const STATUS_COLORS = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  CONFIRMED: 'bg-blue-100 text-blue-700 border-blue-200',
  DELIVERED: 'bg-green-100 text-green-700 border-green-200',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([])
  const [filtered, setFiltered] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [expandedOrder, setExpandedOrder] = useState(null)
  const [deliveryForm, setDeliveryForm] = useState({ order_id: null, address: '', estimated_time: '30-45 minutes' })
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await ordersAPI.all()
      setOrders(res.data)
      setFiltered(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    let f = orders
    if (search) f = f.filter(o => String(o.id).includes(search) || String(o.user_id).includes(search))
    if (statusFilter) f = f.filter(o => o.order_status === statusFilter)
    setFiltered(f)
  }, [search, statusFilter, orders])

  const updateStatus = async (orderId, status) => {
    try {
      await ordersAPI.updateStatus(orderId, { order_status: status })
      toast.success('Order status updated!')
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update')
    }
  }

  const createDelivery = async (e) => {
    e.preventDefault()
    try {
      await deliveriesAPI.create({
        order_id: deliveryForm.order_id,
        delivery_address: deliveryForm.address,
        estimated_time: deliveryForm.estimated_time
      })
      toast.success('Delivery created!')
      setShowDeliveryModal(false)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create delivery')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-800">Manage Orders</h1>
        <button onClick={load} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            placeholder="Search by Order ID or User ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9 text-sm"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input-field text-sm w-auto">
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => { setSearch(''); setStatusFilter('') }} className="btn-secondary text-sm px-3">
          Clear
        </button>
      </div>

      <p className="text-sm text-gray-500 mb-3">{filtered.length} orders</p>

      {/* Orders List */}
      <div className="space-y-3">
        {filtered.map(order => (
          <div key={order.id} className="card">
            {/* Order Header */}
            <div
              className="flex items-start justify-between cursor-pointer"
              onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Package size={20} className="text-green-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-gray-800">Order #{order.id}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${STATUS_COLORS[order.order_status]}`}>
                      {order.order_status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    User #{order.user_id} · {new Date(order.created_at).toLocaleString()} · {order.items?.length} items
                  </p>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-xl text-green-700">₹{order.total_amount}</p>
              </div>
            </div>

            {/* Expanded Detail */}
            {expandedOrder === order.id && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                {/* Items */}
                <div className="mb-4">
                  <p className="text-sm font-semibold text-gray-600 mb-2">Order Items:</p>
                  <div className="space-y-1">
                    {order.items?.map(item => (
                      <div key={item.id} className="flex justify-between text-sm text-gray-600">
                        <span>{item.product_name || `Product #${item.product_id}`} × {item.quantity}</span>
                        <span className="font-medium">₹{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status Update */}
                <div className="flex flex-wrap gap-3 items-center">
                  <div>
                    <p className="text-xs text-gray-500 mb-1 font-medium">Update Order Status:</p>
                    <div className="flex gap-2 flex-wrap">
                      {ORDER_STATUSES.map(s => (
                        <button
                          key={s}
                          onClick={() => updateStatus(order.id, s)}
                          disabled={order.order_status === s}
                          className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${
                            order.order_status === s
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
                              : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          → {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {order.order_status === 'CONFIRMED' && (
                    <button
                      onClick={() => {
                        setDeliveryForm({ order_id: order.id, address: '', estimated_time: '30-45 minutes' })
                        setShowDeliveryModal(true)
                      }}
                      className="btn-primary text-sm flex items-center gap-1.5 ml-auto"
                    >
                      <Truck size={15} /> Schedule Delivery
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Package size={48} className="mx-auto mb-3 opacity-30" />
          <p>No orders found</p>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="card animate-pulse h-20" />)}
        </div>
      )}

      {/* Delivery Modal */}
      {showDeliveryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Truck size={18} className="text-green-600" /> Schedule Delivery
              </h2>
              <button onClick={() => setShowDeliveryModal(false)} className="p-2 hover:bg-gray-100 rounded-full">✕</button>
            </div>
            <form onSubmit={createDelivery} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address *</label>
                <textarea
                  required
                  value={deliveryForm.address}
                  onChange={e => setDeliveryForm({ ...deliveryForm, address: e.target.value })}
                  className="input-field"
                  rows={3}
                  placeholder="Enter delivery address..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Time</label>
                <input
                  value={deliveryForm.estimated_time}
                  onChange={e => setDeliveryForm({ ...deliveryForm, estimated_time: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 30-45 minutes"
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowDeliveryModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Create Delivery</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
