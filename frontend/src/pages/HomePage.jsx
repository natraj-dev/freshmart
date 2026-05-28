import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Truck, Shield, Star } from 'lucide-react'
import { productsAPI } from '../services/api'
import ProductCard from '../components/products/ProductCard'

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      productsAPI.list({ limit: 8 }),
      productsAPI.categories()
    ]).then(([pRes, cRes]) => {
      setFeaturedProducts(pRes.data)
      setCategories(cRes.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-green-600 to-green-800 text-white py-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight">
            Fresh Groceries,<br />Delivered Fast 🚀
          </h1>
          <p className="text-green-100 text-lg md:text-xl mb-8 max-w-2xl mx-auto">
            Shop from hundreds of fresh products and get them delivered to your doorstep in minutes.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link to="/products" className="bg-white text-green-700 font-bold px-8 py-3 rounded-xl hover:bg-green-50 transition-colors text-lg shadow-lg">
              Shop Now
            </Link>
            <Link to="/register" className="border-2 border-white text-white font-bold px-8 py-3 rounded-xl hover:bg-white/10 transition-colors text-lg">
              Get Started
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { icon: <ShoppingBag className="text-green-600" size={32} />, title: "500+ Products", desc: "Fresh daily" },
            { icon: <Truck className="text-green-600" size={32} />, title: "Fast Delivery", desc: "30-45 minutes" },
            { icon: <Shield className="text-green-600" size={32} />, title: "Secure Payments", desc: "100% safe" },
            { icon: <Star className="text-green-600" size={32} />, title: "Top Quality", desc: "Verified fresh" },
          ].map((f, i) => (
            <div key={i} className="text-center p-4">
              <div className="flex justify-center mb-3">{f.icon}</div>
              <h3 className="font-bold text-gray-800">{f.title}</h3>
              <p className="text-gray-500 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="py-10 px-4 bg-gray-50">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Shop by Category</h2>
            <div className="flex gap-3 flex-wrap">
              {categories.map(cat => (
                <Link
                  key={cat.id}
                  to={`/products?category_id=${cat.id}`}
                  className="bg-white border border-gray-200 rounded-xl px-5 py-3 text-sm font-semibold text-gray-700 hover:border-green-400 hover:text-green-700 hover:shadow-sm transition-all"
                >
                  {cat.category_name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="py-10 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Featured Products</h2>
            <Link to="/products" className="text-green-600 font-semibold hover:underline text-sm">View all →</Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="card animate-pulse">
                  <div className="bg-gray-200 rounded-lg aspect-square mb-3" />
                  <div className="h-4 bg-gray-200 rounded mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {featuredProducts.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
