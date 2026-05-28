import { useState, useEffect } from 'react'
import { notificationsAPI } from '../services/api'
import { Bell, BellOff, CheckCheck, Package, CreditCard, Truck, AlertCircle } from 'lucide-react'

const TYPE_ICONS = {
  ORDER: <Package size={20} className="text-blue-500" />,
  PAYMENT: <CreditCard size={20} className="text-green-500" />,
  DELIVERY: <Truck size={20} className="text-purple-500" />,
  STOCK: <AlertCircle size={20} className="text-orange-500" />,
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = async () => {
    try {
      const res = await notificationsAPI.get()
      setNotifications(res.data)
    } catch {}
    finally { setLoading(false) }
  }

  useEffect(() => { fetchNotifications() }, [])

  const markRead = async (id) => {
    await notificationsAPI.markRead(id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  const markAllRead = async () => {
    await notificationsAPI.markAllRead()
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const unread = notifications.filter(n => !n.is_read).length

  if (loading) return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-3">
      {[...Array(5)].map((_, i) => <div key={i} className="card animate-pulse h-16" />)}
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
          {unread > 0 && <p className="text-sm text-gray-500 mt-0.5">{unread} unread</p>}
        </div>
        {unread > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 text-sm text-green-600 hover:text-green-700 font-medium"
          >
            <CheckCheck size={16} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-20">
          <BellOff size={56} className="text-gray-300 mx-auto mb-4" />
          <p className="text-lg font-medium text-gray-600">No notifications</p>
          <p className="text-sm text-gray-400">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`card flex items-start gap-3 cursor-pointer transition-all hover:shadow-md ${!n.is_read ? 'border-green-200 bg-green-50/30' : ''}`}
            >
              <div className="mt-0.5 flex-shrink-0">
                {TYPE_ICONS[n.type] || <Bell size={20} className="text-gray-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`font-semibold text-sm ${!n.is_read ? 'text-gray-900' : 'text-gray-700'}`}>{n.title}</p>
                  {!n.is_read && <span className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0 mt-1.5" />}
                </div>
                <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
