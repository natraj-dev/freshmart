import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ordersAPI, deliveriesAPI, paymentsAPI } from '../services/api'
import { Package, Truck, CreditCard, ArrowLeft, MapPin, Clock } from 'lucide-react'

const STATUS_COLORS = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  CONFIRMED: 'bg-blue-100 text-blue-700 border-blue-200',
  DELIVERED: 'bg-green-100 text-green-700 border-green-200',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
}

const DELIVERY_STEPS = ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']

export default function OrderDetailPage() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [delivery, setDelivery] = useState(null)
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [orderRes] = await Promise.all([ordersAPI.get(id)])
        setOrder(orderRes.data)
        try { const d = await deliveriesAPI.getByOrder(id); setDelivery(d.data) } catch {}
        try { const p = await paymentsAPI.getByOrder(id); setPayment(p.data) } catch {}
      } catch {}
      finally { setLoading(false) }
    }
    fetchAll()
  }, [id])

  if (loading) return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="card animate-pulse h-64" />
    </div>
  )

  if (!order) return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-500">
      <p>Order not found.</p>
      <Link to="/orders" className="text-green-600 hover:underline">← Back to orders</Link>
    </div>
  )

  const deliveryStep = delivery ? DELIVERY_STEPS.indexOf(delivery.delivery_status) : -1

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link to="/orders" className="inline-flex items-center gap-1 text-green-600 hover:underline mb-6 text-sm font-medium">
        <ArrowLeft size={16} /> Back to Orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Order #{order.id}</h1>
          <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1">
            <Clock size={13} /> {new Date(order.created_at).toLocaleString()}
          </p>
        </div>
        <span className={`px-4 py-1.5 rounded-full font-semibold text-sm border ${STATUS_COLORS[order.order_status]}`}>
          {order.order_status}
        </span>
      </div>

      <div className="space-y-4">
        {/* Items */}
        <div className="card">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Package size={18} className="text-green-600" /> Order Items</h2>
          <div className="space-y-3">
            {order.items?.map(item => (
              <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="font-medium text-gray-800">{item.product_name || `Product #${item.product_id}`}</p>
                  <p className="text-sm text-gray-500">Qty: {item.quantity} × ₹{item.price}</p>
                </div>
                <p className="font-semibold text-gray-800">₹{(item.quantity * item.price).toFixed(2)}</p>
              </div>
            ))}
            <div className="flex justify-between font-bold text-lg pt-2">
              <span>Total</span>
              <span className="text-green-700">₹{order.total_amount}</span>
            </div>
          </div>
        </div>

        {/* Payment */}
        {payment && (
          <div className="card">
            <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><CreditCard size={18} className="text-green-600" /> Payment</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-gray-500">Method</p><p className="font-medium capitalize">{payment.payment_method}</p></div>
              <div><p className="text-gray-500">Status</p>
                <span className={`font-semibold ${payment.payment_status === 'SUCCESS' ? 'text-green-600' : 'text-red-500'}`}>
                  {payment.payment_status}
                </span>
              </div>
              <div><p className="text-gray-500">Amount</p><p className="font-medium">₹{payment.amount}</p></div>
              {payment.transaction_id && <div><p className="text-gray-500">Txn ID</p><p className="font-medium text-xs break-all">{payment.transaction_id}</p></div>}
            </div>
          </div>
        )}

        {/* Delivery */}
        {delivery && (
          <div className="card">
            <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><Truck size={18} className="text-green-600" /> Delivery</h2>
            <div className="flex items-start gap-2 mb-4 text-sm text-gray-600">
              <MapPin size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
              <span>{delivery.delivery_address}</span>
            </div>
            {delivery.estimated_time && (
              <p className="text-sm text-gray-500 mb-4">ETA: {delivery.estimated_time}</p>
            )}
            {/* Progress */}
            <div className="flex items-center gap-2">
              {DELIVERY_STEPS.map((step, i) => (
                <div key={step} className="flex items-center flex-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${i <= deliveryStep ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                    {i + 1}
                  </div>
                  <div className="flex-1 ml-1">
                    <p className={`text-xs font-medium ${i <= deliveryStep ? 'text-green-700' : 'text-gray-400'}`}>
                      {step.replace('_', ' ')}
                    </p>
                  </div>
                  {i < DELIVERY_STEPS.length - 1 && (
                    <div className={`h-0.5 w-full mx-1 ${i < deliveryStep ? 'bg-green-500' : 'bg-gray-200'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
