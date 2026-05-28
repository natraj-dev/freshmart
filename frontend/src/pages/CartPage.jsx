import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CartPage() {
  const { cart, updateItem, removeItem, clearCart } = useCart()
  const navigate = useNavigate()

  const handleUpdate = async (itemId, qty) => {
    try { await updateItem(itemId, qty) } catch { toast.error('Failed to update') }
  }

  const handleRemove = async (itemId) => {
    try { await removeItem(itemId) } catch { toast.error('Failed to remove') }
  }

  if (!cart.items || cart.items.length === 0) return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <p className="text-6xl mb-4">🛒</p>
      <h2 className="text-2xl font-bold text-gray-700 mb-2">Your cart is empty</h2>
      <p className="text-gray-500 mb-6">Add some fresh products to get started!</p>
      <Link to="/products" className="btn-primary inline-flex items-center gap-2 px-8 py-3">
        <ShoppingBag size={18} /> Browse Products
      </Link>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Shopping Cart</h1>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Cart Items */}
        <div className="md:col-span-2 space-y-3">
          {cart.items.map(item => (
            <div key={item.id} className="card flex gap-4 items-center">
              <div className="w-20 h-20 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center">
                {item.product?.image
                  ? <img src={item.product.image} alt={item.product?.name} className="w-full h-full object-cover" />
                  : <span className="text-3xl">🥦</span>}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-800 truncate">{item.product?.name}</h3>
                <p className="text-green-700 font-bold text-lg">₹{item.product?.price}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleUpdate(item.id, item.quantity - 1)}
                  className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <Minus size={14} />
                </button>
                <span className="w-8 text-center font-semibold">{item.quantity}</span>
                <button
                  onClick={() => handleUpdate(item.id, item.quantity + 1)}
                  className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>
              <div className="text-right min-w-16">
                <p className="font-bold text-gray-800">₹{(item.product?.price * item.quantity).toFixed(2)}</p>
                <button onClick={() => handleRemove(item.id)} className="text-red-500 hover:text-red-700 mt-1 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}

          <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-700 underline mt-2 transition-colors">
            Clear Cart
          </button>
        </div>

        {/* Summary */}
        <div className="card h-fit sticky top-24">
          <h2 className="font-bold text-lg text-gray-800 mb-4">Order Summary</h2>
          <div className="space-y-2 mb-4">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal ({cart.items.length} items)</span>
              <span>₹{cart.total}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery</span>
              <span className="text-green-600 font-medium">FREE</span>
            </div>
            <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-green-700">₹{cart.total}</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-base"
          >
            Proceed to Checkout <ArrowRight size={18} />
          </button>
          <Link to="/products" className="block text-center text-sm text-green-600 hover:underline mt-3">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  )
}
