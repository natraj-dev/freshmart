import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, X, Check, AlertTriangle } from 'lucide-react'
import { productsAPI } from '../services/api'
import toast from 'react-hot-toast'

const EMPTY_FORM = {
  name: '', description: '', category_id: '', price: '', stock_quantity: '', image: ''
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [showCatModal, setShowCatModal] = useState(false)
  const [newCat, setNewCat] = useState('')

  const load = async () => {
    try {
      const [pRes, cRes] = await Promise.all([productsAPI.list({}), productsAPI.categories()])
      setProducts(pRes.data)
      setCategories(cRes.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => {
    setEditProduct(null)
    setForm(EMPTY_FORM)
    setShowModal(true)
  }

  const openEdit = (p) => {
    setEditProduct(p)
    setForm({
      name: p.name,
      description: p.description || '',
      category_id: p.category_id || '',
      price: p.price,
      stock_quantity: p.stock_quantity,
      image: p.image || ''
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        category_id: form.category_id ? parseInt(form.category_id) : null,
        price: parseFloat(form.price),
        stock_quantity: parseInt(form.stock_quantity),
        image: form.image || null
      }
      if (editProduct) {
        await productsAPI.update(editProduct.id, payload)
        toast.success('Product updated!')
      } else {
        await productsAPI.create(payload)
        toast.success('Product created!')
      }
      setShowModal(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    try {
      await productsAPI.delete(id)
      toast.success('Product deleted')
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Delete failed')
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    try {
      await productsAPI.createCategory({ category_name: newCat })
      toast.success('Category added!')
      setNewCat('')
      setShowCatModal(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add category')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-800">Manage Products</h1>
        <div className="flex gap-3">
          <button onClick={() => setShowCatModal(true)} className="btn-secondary flex items-center gap-2 text-sm">
            <Plus size={15} /> Add Category
          </button>
          <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={15} /> Add Product
          </button>
        </div>
      </div>

      {/* Categories chips */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map(c => (
            <span key={c.id} className="text-xs bg-green-50 text-green-700 border border-green-200 px-3 py-1 rounded-full font-medium">
              {c.category_name}
            </span>
          ))}
        </div>
      )}

      {/* Products Table */}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-3 text-gray-500 font-medium">Product</th>
              <th className="text-left py-3 px-3 text-gray-500 font-medium hidden md:table-cell">Category</th>
              <th className="text-left py-3 px-3 text-gray-500 font-medium">Price</th>
              <th className="text-left py-3 px-3 text-gray-500 font-medium">Stock</th>
              <th className="text-left py-3 px-3 text-gray-500 font-medium hidden md:table-cell">Rating</th>
              <th className="text-right py-3 px-3 text-gray-500 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="py-3 px-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : <span>🥦</span>}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{p.name}</p>
                      <p className="text-xs text-gray-400 truncate max-w-32">{p.description}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-gray-600 hidden md:table-cell">{p.category_name || '—'}</td>
                <td className="py-3 px-3 font-bold text-green-700">₹{p.price}</td>
                <td className="py-3 px-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    p.stock_quantity === 0 ? 'bg-red-100 text-red-700' :
                    p.stock_quantity <= 10 ? 'bg-orange-100 text-orange-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {p.stock_quantity === 0 ? 'Out of stock' : `${p.stock_quantity} units`}
                  </span>
                </td>
                <td className="py-3 px-3 hidden md:table-cell text-gray-600">
                  {p.average_rating > 0 ? `⭐ ${p.average_rating}` : '—'}
                </td>
                <td className="py-3 px-3">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => openEdit(p)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(p.id, p.name)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && products.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Package size={40} className="mx-auto mb-2 opacity-30" />
            <p>No products yet. Add your first product!</p>
          </div>
        )}
        {loading && (
          <div className="space-y-3 p-4">
            {[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />)}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold">{editProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  className="input-field" placeholder="e.g. Fresh Tomatoes" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  className="input-field" rows={3} placeholder="Product description..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}
                    className="input-field">
                    <option value="">None</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.category_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹) *</label>
                  <input required type="number" step="0.01" min="0" value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })}
                    className="input-field" placeholder="0.00" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity *</label>
                <input required type="number" min="0" value={form.stock_quantity}
                  onChange={e => setForm({ ...form, stock_quantity: e.target.value })}
                  className="input-field" placeholder="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                <input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })}
                  className="input-field" placeholder="https://example.com/image.jpg" />
              </div>
              {form.image && (
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100">
                  <img src={form.image} alt="preview" className="w-full h-full object-cover" onError={e => { e.target.style.display = 'none' }} />
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  <Check size={16} /> {saving ? 'Saving...' : editProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showCatModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-bold">Add Category</h2>
              <button onClick={() => setShowCatModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={18} /></button>
            </div>
            <form onSubmit={handleAddCategory} className="p-5 space-y-4">
              <input required value={newCat} onChange={e => setNewCat(e.target.value)}
                className="input-field" placeholder="Category name (e.g. Vegetables)" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCatModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Add Category</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
