import { Link, useNavigate } from 'react-router-dom'
import { ShoppingCart, Bell, User, LogOut, Settings, Package, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useState, useEffect } from 'react'
import { notificationsAPI } from '../../services/api'

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)
  const [showUserMenu, setShowUserMenu] = useState(false)

  useEffect(() => {
    if (user) {
      notificationsAPI.get().then(res => {
        setUnreadCount(res.data.filter(n => !n.is_read).length)
      }).catch(() => {})
    }
  }, [user])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="bg-green-600 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold">
            <span className="text-2xl">🛒</span>
            FreshMart
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link to="/products" className="hover:text-green-200 transition-colors">Products</Link>
            {isAdmin && (
              <>
                <Link to="/admin" className="hover:text-green-200 transition-colors flex items-center gap-1">
                  <LayoutDashboard size={16} /> Dashboard
                </Link>
                <Link to="/admin/products" className="hover:text-green-200 transition-colors">Manage Products</Link>
                <Link to="/admin/orders" className="hover:text-green-200 transition-colors">Orders</Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                {!isAdmin && (
                  <Link to="/cart" className="relative p-2 hover:bg-green-700 rounded-full transition-colors">
                    <ShoppingCart size={22} />
                    {itemCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                        {itemCount}
                      </span>
                    )}
                  </Link>
                )}
                <Link to="/notifications" className="relative p-2 hover:bg-green-700 rounded-full transition-colors">
                  <Bell size={22} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 p-2 hover:bg-green-700 rounded-full transition-colors"
                  >
                    <User size={22} />
                    <span className="hidden md:block text-sm font-medium">{user.username}</span>
                  </button>
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white text-gray-800 rounded-xl shadow-lg border border-gray-100 py-1">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-sm font-semibold">{user.username}</p>
                        <p className="text-xs text-gray-500">{user.role}</p>
                      </div>
                      {!isAdmin && (
                        <Link to="/orders" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50" onClick={() => setShowUserMenu(false)}>
                          <Package size={16} /> My Orders
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-gray-50 text-red-600"
                      >
                        <LogOut size={16} /> Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="px-4 py-1.5 hover:bg-green-700 rounded-lg transition-colors text-sm font-medium">Login</Link>
                <Link to="/register" className="px-4 py-1.5 bg-white text-green-700 rounded-lg hover:bg-green-50 transition-colors text-sm font-semibold">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
