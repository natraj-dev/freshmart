import { Link } from 'react-router-dom'
import { ShoppingCart, Star } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function ProductCard({ product }) {
  const { addToCart } = useCart()
  const { user, isAdmin } = useAuth()

  const handleAddToCart = async (e) => {
    e.preventDefault()
    if (!user) {
      toast.error('Please login to add items to cart')
      return
    }
    try {
      await addToCart(product.id, 1)
      toast.success(`${product.name} added to cart!`)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add to cart')
    }
  }

  const outOfStock = product.stock_quantity === 0

  return (
    <Link to={`/products/${product.id}`} className="group">
      <div className="card hover:shadow-md transition-shadow h-full flex flex-col">
        <div className="relative overflow-hidden rounded-lg mb-3 bg-gray-100 aspect-square">
          {product.image ? (
            <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl bg-gradient-to-br from-green-50 to-green-100">
              🥦
            </div>
          )}
          {outOfStock && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold">Out of Stock</span>
            </div>
          )}
          {product.category_name && (
            <span className="absolute top-2 left-2 bg-green-600 text-white text-xs px-2 py-0.5 rounded-full">
              {product.category_name}
            </span>
          )}
        </div>

        <div className="flex-1">
          <h3 className="font-semibold text-gray-800 mb-1 line-clamp-2 group-hover:text-green-700 transition-colors">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-sm text-gray-500 line-clamp-2 mb-2">{product.description}</p>
          )}
          {product.average_rating > 0 && (
            <div className="flex items-center gap-1 mb-2">
              <Star size={14} className="fill-yellow-400 text-yellow-400" />
              <span className="text-sm text-gray-600">{product.average_rating}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-3">
          <span className="text-xl font-bold text-green-700">₹{product.price}</span>
          {!isAdmin && (
            <button
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart size={15} />
              Add
            </button>
          )}
        </div>
      </div>
    </Link>
  )
}
