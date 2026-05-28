import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { productsAPI, reviewsAPI } from '../services/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { ShoppingCart, Star, Package, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'

function StarRating({ rating, onRate, readonly = false }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => !readonly && onRate && onRate(star)}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => !readonly && setHover(0)}
          className={`text-2xl transition-colors ${!readonly ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}
        >
          <Star
            size={22}
            className={`${(hover || rating) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
          />
        </button>
      ))}
    </div>
  )
}

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const { user, isAdmin } = useAuth()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [reviewForm, setReviewForm] = useState({ rating: 0, review_text: '' })
  const [submittingReview, setSubmittingReview] = useState(false)

  useEffect(() => {
    Promise.all([
      productsAPI.get(id),
      reviewsAPI.getByProduct(id)
    ]).then(([pRes, rRes]) => {
      setProduct(pRes.data)
      setReviews(rRes.data)
    }).finally(() => setLoading(false))
  }, [id])

  const handleAddToCart = async () => {
    if (!user) { toast.error('Please login first'); return }
    try {
      await addToCart(product.id, quantity)
      toast.success('Added to cart!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error')
    }
  }

  const handleReview = async (e) => {
    e.preventDefault()
    if (!reviewForm.rating) { toast.error('Please select a rating'); return }
    setSubmittingReview(true)
    try {
      const res = await reviewsAPI.submit({ product_id: product.id, ...reviewForm })
      setReviews(prev => [res.data, ...prev])
      setReviewForm({ rating: 0, review_text: '' })
      toast.success('Review submitted!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit review')
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-pulse">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-gray-200 rounded-2xl aspect-square" />
        <div className="space-y-4">
          <div className="h-8 bg-gray-200 rounded" />
          <div className="h-4 bg-gray-200 rounded w-2/3" />
          <div className="h-12 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  )

  if (!product) return <div className="text-center py-20 text-gray-500">Product not found</div>

  const outOfStock = product.stock_quantity === 0

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6 transition-colors">
        <ArrowLeft size={18} /> Back
      </button>

      <div className="grid md:grid-cols-2 gap-8 mb-10">
        {/* Image */}
        <div className="bg-gray-100 rounded-2xl aspect-square overflow-hidden flex items-center justify-center">
          {product.image ? (
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-8xl">🥦</span>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col">
          {product.category_name && (
            <span className="text-sm text-green-600 font-semibold mb-2 bg-green-50 self-start px-3 py-1 rounded-full">
              {product.category_name}
            </span>
          )}
          <h1 className="text-3xl font-bold text-gray-800 mb-3">{product.name}</h1>
          {product.description && <p className="text-gray-600 mb-4">{product.description}</p>}

          {product.average_rating > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <StarRating rating={product.average_rating} readonly />
              <span className="text-gray-600 text-sm">({reviews.length} reviews)</span>
            </div>
          )}

          <div className="flex items-center gap-2 mb-4">
            <Package size={16} className={outOfStock ? 'text-red-500' : 'text-green-600'} />
            <span className={`text-sm font-medium ${outOfStock ? 'text-red-500' : 'text-green-600'}`}>
              {outOfStock ? 'Out of Stock' : `${product.stock_quantity} in stock`}
            </span>
          </div>

          <div className="text-4xl font-bold text-green-700 mb-6">₹{product.price}</div>

          {!isAdmin && (
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="px-3 py-2 hover:bg-gray-100 transition-colors font-bold text-lg"
                >−</button>
                <span className="px-4 py-2 font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(product.stock_quantity, q + 1))}
                  className="px-3 py-2 hover:bg-gray-100 transition-colors font-bold text-lg"
                >+</button>
              </div>
              <button
                onClick={handleAddToCart}
                disabled={outOfStock}
                className="flex-1 flex items-center justify-center gap-2 btn-primary py-3 text-base"
              >
                <ShoppingCart size={18} />
                {outOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <div className="border-t border-gray-200 pt-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">Customer Reviews</h2>

        {user && !isAdmin && (
          <form onSubmit={handleReview} className="card mb-6">
            <h3 className="font-semibold text-gray-700 mb-3">Write a Review</h3>
            <div className="mb-3">
              <p className="text-sm text-gray-600 mb-1">Your Rating</p>
              <StarRating rating={reviewForm.rating} onRate={r => setReviewForm(f => ({ ...f, rating: r }))} />
            </div>
            <textarea
              value={reviewForm.review_text}
              onChange={e => setReviewForm(f => ({ ...f, review_text: e.target.value }))}
              placeholder="Share your experience with this product..."
              rows={3}
              className="input-field mb-3"
            />
            <button type="submit" disabled={submittingReview} className="btn-primary">
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map(r => (
              <div key={r.id} className="card">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center text-green-700 font-bold text-sm">
                    {r.username?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-800">{r.username}</p>
                    <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="ml-auto flex">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} className={i < r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'} />
                    ))}
                  </div>
                </div>
                {r.review_text && <p className="text-gray-700 text-sm">{r.review_text}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
