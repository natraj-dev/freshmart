import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ordersAPI } from '../services/api'
import { Package, ChevronRight, Clock } from 'lucide-react'

const STATUS_COLORS = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ordersAPI.myOrders().then(r => setOrders(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-3">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="card animate-pulse h-20" />
      ))}
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <Package size={56} className="text-gray-300 mx-auto mb-4" />
          <p className="text-lg font-medium text-gray-600">No orders yet</p>
          <p className="text-sm text-gray-400 mb-6">Start shopping to place your first order!</p>
          <Link to="/products" className="btn-primary inline-flex px-6 py-2">Shop Now</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(order => (
            <Link key={order.id} to={`/orders/${order.id}`} className="card flex items-center gap-4 hover:shadow-md transition-shadow group">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Package size={24} className="text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-gray-800">Order #{order.id}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[order.order_status]}`}>
                    {order.order_status}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1">
                  <Clock size={13} />
                  {new Date(order.created_at).toLocaleString()}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {order.items?.length} item(s)
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-green-700 text-lg">₹{order.total_amount}</p>
                <ChevronRight size={18} className="text-gray-400 ml-auto group-hover:text-green-600 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
