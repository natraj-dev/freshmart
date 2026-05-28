import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { ordersAPI, paymentsAPI } from '../services/api'
import { CreditCard, Banknote, Smartphone, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit / Debit Card', icon: <CreditCard size={20} /> },
  { id: 'upi', label: 'UPI', icon: <Smartphone size={20} /> },
  { id: 'cod', label: 'Cash on Delivery', icon: <Banknote size={20} /> },
]

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart()
  const navigate = useNavigate()
  const [step, setStep] = useState(1) // 1=address, 2=payment, 3=result
  const [address, setAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null) // { success, orderId, transactionId }

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      toast.error('Please enter a delivery address')
      return
    }

    setLoading(true)

    try {

      // Place Order
      const orderRes = await ordersAPI.place()
      const order = orderRes.data

      // Payment
      const payRes = await paymentsAPI.process({
        order_id: order.id,
        payment_method: paymentMethod,
        amount: order.total_amount
      })

      const payment = payRes.data

      await fetchCart()

      setResult({
        success: payment.payment_status === 'SUCCESS',
        orderId: order.id,
        transactionId: payment.transaction_id,
        amount: order.total_amount
      })

      setStep(3)

    } catch (err) {
      toast.error(err.response?.data?.detail || 'Order failed')
    } finally {
      setLoading(false)
    }
  }

  if (step === 3 && result) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        {result.success ? (
          <>
            <CheckCircle size={72} className="text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Order Placed Successfully!</h1>
            <p className="text-gray-600 mb-1">Order #{result.orderId}</p>
            <p className="text-gray-600 mb-1">Amount: ₹{result.amount}</p>
            <p className="text-sm text-gray-400 mb-6">Transaction: {result.transactionId}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => navigate('/orders')} className="btn-primary px-6 py-2">View Orders</button>
              <button onClick={() => navigate('/')} className="btn-secondary px-6 py-2">Continue Shopping</button>
            </div>
          </>
        ) : (
          <>
            <XCircle size={72} className="text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Payment Failed</h1>
            <p className="text-gray-600 mb-6">Your order was cancelled due to payment failure. Please try again.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => navigate('/cart')} className="btn-primary px-6 py-2">Back to Cart</button>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Checkout</h1>

      {/* Steps */}
      <div className="flex items-center mb-8 gap-2">
        {['Delivery Address', 'Payment'].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${step > i + 1 ? 'bg-green-500 text-white' : step === i + 1 ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
              {i + 1}
            </div>
            <span className={`text-sm font-medium ${step === i + 1 ? 'text-green-700' : 'text-gray-500'}`}>{s}</span>
            {i < 1 && <div className="w-12 h-0.5 bg-gray-200 mx-1" />}
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          {step === 1 && (
            <div className="card">
              <h2 className="font-bold text-lg mb-4">Delivery Address</h2>
              <textarea
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Enter your full delivery address including street, city, pincode..."
                rows={4}
                className="input-field mb-4"
              />
              <button onClick={() => setStep(2)} disabled={!address.trim()} className="btn-primary py-2.5">
                Continue to Payment
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="card">
              <h2 className="font-bold text-lg mb-4">Select Payment Method</h2>
              <div className="space-y-3 mb-6">
                {PAYMENT_METHODS.map(m => (
                  <label key={m.id} className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-colors ${paymentMethod === m.id ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <input type="radio" name="payment" value={m.id} checked={paymentMethod === m.id} onChange={() => setPaymentMethod(m.id)} className="accent-green-600" />
                    <span className="text-green-700">{m.icon}</span>
                    <span className="font-medium">{m.label}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="btn-secondary px-6">Back</button>
                <button onClick={handlePlaceOrder} disabled={loading} className="btn-primary flex-1 py-2.5">
                  {loading ? 'Processing...' : `Pay ₹${cart.total}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary */}
        <div className="card h-fit">
          <h2 className="font-bold text-lg mb-4">Order Summary</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
            {cart.items?.map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-600 truncate mr-2">{item.product?.name} × {item.quantity}</span>
                <span className="font-medium flex-shrink-0">₹{(item.product?.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-3 flex justify-between font-bold text-lg">
            <span>Total</span>
            <span className="text-green-700">₹{cart.total}</span>
          </div>
          {address && (
            <div className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
              <p className="font-medium text-gray-700 mb-0.5">Delivering to:</p>
              <p>{address}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
