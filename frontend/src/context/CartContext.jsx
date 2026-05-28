import { createContext, useContext, useState, useEffect } from 'react'
import { cartAPI } from '../services/api'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()

  const fetchCart = async () => {
    if (!user) return
    try {
      const res = await cartAPI.get()
      setCart(res.data)
    } catch {}
  }

  useEffect(() => {
    if (user) fetchCart()
    else setCart({ items: [], total: 0 })
  }, [user])

  const addToCart = async (productId, quantity = 1) => {
    const res = await cartAPI.add({ product_id: productId, quantity })
    setCart(res.data)
    return res.data
  }

  const updateItem = async (itemId, quantity) => {
    const res = await cartAPI.update(itemId, { quantity })
    setCart(res.data)
  }

  const removeItem = async (itemId) => {
    const res = await cartAPI.remove(itemId)
    setCart(res.data)
  }

  const clearCart = async () => {
    await cartAPI.clear()
    setCart({ items: [], total: 0 })
  }

  const itemCount = cart.items?.reduce((sum, item) => sum + item.quantity, 0) || 0

  return (
    <CartContext.Provider value={{ cart, addToCart, updateItem, removeItem, clearCart, fetchCart, itemCount, loading }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
