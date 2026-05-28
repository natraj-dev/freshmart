import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { productsAPI } from '../services/api'
import ProductCard from '../components/products/ProductCard'
import { Search, Filter, X } from 'lucide-react'

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category_id: searchParams.get('category_id') || '',
    min_price: '',
    max_price: '',
  })

  const fetchProducts = async (f = filters) => {
    setLoading(true)
    try {
      const params = {}
      if (f.search) params.search = f.search
      if (f.category_id) params.category_id = f.category_id
      if (f.min_price) params.min_price = f.min_price
      if (f.max_price) params.max_price = f.max_price
      const res = await productsAPI.list(params)
      setProducts(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    productsAPI.categories().then(r => setCategories(r.data))
    fetchProducts()
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    fetchProducts()
  }

  const clearFilters = () => {
    const reset = { search: '', category_id: '', min_price: '', max_price: '' }
    setFilters(reset)
    fetchProducts(reset)
    setSearchParams({})
  }

  const hasFilters = filters.search || filters.category_id || filters.min_price || filters.max_price

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">All Products</h1>

      {/* Filters */}
      <div className="card mb-6">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={filters.search}
              onChange={e => setFilters({ ...filters, search: e.target.value })}
              className="input-field pl-9"
            />
          </div>
          <select
            value={filters.category_id}
            onChange={e => setFilters({ ...filters, category_id: e.target.value })}
            className="input-field w-auto"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.category_name}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Min ₹"
            value={filters.min_price}
            onChange={e => setFilters({ ...filters, min_price: e.target.value })}
            className="input-field w-24"
          />
          <input
            type="number"
            placeholder="Max ₹"
            value={filters.max_price}
            onChange={e => setFilters({ ...filters, max_price: e.target.value })}
            className="input-field w-24"
          />
          <button type="submit" className="btn-primary flex items-center gap-2">
            <Filter size={16} /> Filter
          </button>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-secondary flex items-center gap-2">
              <X size={16} /> Clear
            </button>
          )}
        </form>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="bg-gray-200 rounded-lg aspect-square mb-3" />
              <div className="h-4 bg-gray-200 rounded mb-2" />
              <div className="h-3 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-5xl mb-4">🔍</p>
          <p className="text-lg font-medium text-gray-600">No products found</p>
          <p className="text-sm text-gray-400 mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-4">{products.length} products found</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </>
      )}
    </div>
  )
}
