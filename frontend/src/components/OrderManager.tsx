import { useState, useEffect } from 'react'
import { ArrowLeft, Plus, Trash2, Edit, Package, User, DollarSign, Hash } from 'lucide-react'
import axios from 'axios'
import {useRazorpay} from 'react-razorpay'

interface OrderManagerProps {
  onNavigate: (view: string) => void
  onSelectOrder: (order: any) => void
}

interface Order {
  id: number
  order_number: string
  customer_name: string
  product_name: string
  amount: number
  currency: string
  status: string
  created_at: string

  // Razorpay
  razorpay_order_id: string | null
  payment_id: string | null
  payment_status: string | null
}

function OrderManager({ onNavigate, onSelectOrder }: OrderManagerProps) {
  const {Razorpay} = useRazorpay()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)

  const [formData, setFormData] = useState({
    order_number: '',
    customer_name: '',
    product_name: '',
    amount: '',
    currency: 'INR'
  })

  const [error, setError] = useState<string | null>(null)

  const API_URL = '/api'

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    setLoading(true)

    try {
      const response = await axios.get(`${API_URL}/orders`)
      setOrders(response.data)
    } catch (err) {
      setError('Failed to fetch orders')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    try {
      const formDataObj = new FormData()

      formDataObj.append('order_number', formData.order_number)
      formDataObj.append('customer_name', formData.customer_name)
      formDataObj.append('product_name', formData.product_name)
      formDataObj.append('amount', formData.amount)
      formDataObj.append('currency', formData.currency)

      await axios.post(`${API_URL}/orders`, formDataObj)

      // Reset form and refresh orders
      setFormData({
        order_number: '',
        customer_name: '',
        product_name: '',
        amount: '',
        currency: 'INR'
      })

      setShowAddForm(false)
      fetchOrders()

    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Failed to create order'
      )
    }
  }

  // --------------------------------------------------
  // Razorpay Test Mode Payment
  // --------------------------------------------------

  const handlePayment = async (order: Order) => {
    setError(null)

    if (!order.razorpay_order_id) {
      setError('Razorpay order ID is missing')
      return
    }

    try {
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,

        amount: Math.round(order.amount * 100),

        currency: order.currency,

        name: 'FulfillSafe',

        description: order.product_name,

        order_id: order.razorpay_order_id,

        handler: async function (response: any) {
          console.log(
            'Razorpay payment successful:',
            response
          )

          try {
            await axios.post(
              `${API_URL}/payments/verify`,
              {
                order_id: order.id,
                razorpay_order_id:
                  response.razorpay_order_id,
                razorpay_payment_id:
                  response.razorpay_payment_id,
                razorpay_signature:
                  response.razorpay_signature
              }
            )

            await fetchOrders()

          } catch (err: any) {
            setError(
              err.response?.data?.detail ||
              'Payment verification failed'
            )
          }
        },

        prefill: {
          name: order.customer_name
        },

        theme: {
          color: '#2563eb'
        }
      }

      const razorpay = new Razorpay(options)

      razorpay.on(
        'payment.failed',
        function (response: any) {
          console.error(
            'Razorpay payment failed:',
            response
          )

          setError(
            response.error?.description ||
            'Payment failed'
          )
        }
      )

      razorpay.open()

    } catch (err: any) {
      console.error(
        'Razorpay checkout error:',
        err
      )

      setError(
        err.message ||
        'Could not open Razorpay checkout'
      )
    }
  }

  // --------------------------------------------------
  // Delete Order
  // --------------------------------------------------

  const handleDeleteOrder = async (orderId: number) => {
    if (
      !confirm(
        'Are you sure you want to delete this order?'
      )
    ) {
      return
    }

    try {
      await axios.delete(
        `${API_URL}/orders/${orderId}`
      )

      fetchOrders()

    } catch (err) {
      setError('Failed to delete order')
    }
  }

  // --------------------------------------------------
  // Select Order for Verification
  // --------------------------------------------------

  const handleSelectOrder = (order: Order) => {
    onSelectOrder(order)
    onNavigate('verification')
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-900 p-4">

      <div className="max-w-6xl mx-auto">

        {/* Back Button */}

        <button
          onClick={() => onNavigate('home')}
          className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Home
        </button>

        {/* Header */}

        <div className="flex items-center justify-between mb-8">

          <div className="flex items-center">

            <Package className="w-8 h-8 text-blue-400 mr-3" />

            <h1 className="text-3xl font-bold text-white">
              Order Management
            </h1>

          </div>

          <button
            onClick={() =>
              setShowAddForm(!showAddForm)
            }
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />

            {showAddForm
              ? 'Cancel'
              : 'Add Order'}
          </button>

        </div>

        {/* Error */}

        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-xl p-4 mb-6">

            <p className="text-red-400">
              {error}
            </p>

          </div>
        )}

        {/* Add Order Form */}

        {showAddForm && (

          <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 mb-8 shadow-xl">

            <h2 className="text-xl font-semibold text-white mb-6">
              Create New Order
            </h2>

            <form
              onSubmit={handleCreateOrder}
              className="grid md:grid-cols-2 gap-6"
            >

              <div>

                <label className="block text-slate-300 mb-2 font-semibold">
                  Order Number
                </label>

                <input
                  type="text"
                  value={formData.order_number}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      order_number:
                        e.target.value
                    })
                  }
                  className="w-full bg-slate-900/50 text-white rounded-xl p-4 border border-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                  placeholder="e.g., ORD-001"
                  required
                />

              </div>

              <div>

                <label className="block text-slate-300 mb-2 font-semibold">
                  Customer Name
                </label>

                <input
                  type="text"
                  value={formData.customer_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      customer_name:
                        e.target.value
                    })
                  }
                  className="w-full bg-slate-900/50 text-white rounded-xl p-4 border border-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                  placeholder="e.g., John Doe"
                  required
                />

              </div>

              <div>

                <label className="block text-slate-300 mb-2 font-semibold">
                  Product Name
                </label>

                <input
                  type="text"
                  value={formData.product_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      product_name:
                        e.target.value
                    })
                  }
                  className="w-full bg-slate-900/50 text-white rounded-xl p-4 border border-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                  placeholder="e.g., Wireless Headphones"
                  required
                />

              </div>

              <div>

                <label className="block text-slate-300 mb-2 font-semibold">
                  Amount (₹)
                </label>

                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amount:
                        e.target.value
                    })
                  }
                  className="w-full bg-slate-900/50 text-white rounded-xl p-4 border border-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                  placeholder="e.g., 4999.00"
                  required
                />

              </div>

              <div>

                <label className="block text-slate-300 mb-2 font-semibold">
                  Currency
                </label>

                <select
                  value={formData.currency}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      currency:
                        e.target.value
                    })
                  }
                  className="w-full bg-slate-900/50 text-white rounded-xl p-4 border border-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                >
                  <option value="INR">
                    INR (₹)
                  </option>

                  <option value="USD">
                    USD ($)
                  </option>

                  <option value="EUR">
                    EUR (€)
                  </option>

                  <option value="GBP">
                    GBP (£)
                  </option>
                </select>

              </div>

              <div className="md:col-span-2">

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl text-lg"
                >
                  Create Order
                </button>

              </div>

            </form>

          </div>
        )}

        {/* Orders List */}

        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 shadow-xl">

          <h2 className="text-xl font-semibold text-white mb-6">
            All Orders
          </h2>

          {loading ? (

            <div className="text-center py-12">

              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>

              <p className="text-slate-400 mt-4">
                Loading orders...
              </p>

            </div>

          ) : orders.length === 0 ? (

            <div className="text-center py-12 bg-slate-900/50 rounded-xl">

              <Package className="w-16 h-16 text-slate-600 mx-auto mb-4" />

              <p className="text-slate-400 text-lg">
                No orders yet
              </p>

              <p className="text-slate-500 text-sm mt-2">
                Create your first order to get started
              </p>

            </div>

          ) : (

            <div className="space-y-4">

              {orders.map((order) => (

                <div
                  key={order.id}
                  className="bg-slate-900/50 rounded-xl p-5 border border-slate-700 hover:border-slate-600 transition-colors"
                >

                  <div className="flex items-start justify-between">

                    <div className="flex-1">

                      <div className="flex items-center mb-3">

                        <div className="bg-blue-500/20 p-2 rounded-lg mr-3">

                          <Hash className="w-5 h-5 text-blue-400" />

                        </div>

                        <h3 className="text-lg font-semibold text-white">
                          #{order.order_number}
                        </h3>

                      </div>

                      <div className="grid md:grid-cols-4 gap-4 mb-3">

                        <div className="flex items-center">

                          <User className="w-4 h-4 text-slate-400 mr-2" />

                          <div>

                            <p className="text-slate-500 text-xs">
                              Customer
                            </p>

                            <p className="text-white font-medium">
                              {order.customer_name}
                            </p>

                          </div>

                        </div>

                        <div className="flex items-center">

                          <Package className="w-4 h-4 text-slate-400 mr-2" />

                          <div>

                            <p className="text-slate-500 text-xs">
                              Product
                            </p>

                            <p className="text-white font-medium">
                              {order.product_name}
                            </p>

                          </div>

                        </div>

                        <div className="flex items-center">

                          <DollarSign className="w-4 h-4 text-slate-400 mr-2" />

                          <div>

                            <p className="text-slate-500 text-xs">
                              Amount
                            </p>

                            <p className="text-white font-medium">
                              {order.currency === 'INR'
                                ? '₹'
                                : '$'}
                              {order.amount.toLocaleString()}
                            </p>

                          </div>

                        </div>

                        <div>

                          <p className="text-slate-500 text-xs">
                            Status
                          </p>

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              order.status === 'pending'
                                ? 'bg-yellow-500/20 text-yellow-400'
                                : order.status === 'verified'
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-slate-500/20 text-slate-400'
                            }`}
                          >
                            {order.status}
                          </span>

                        </div>

                      </div>

                      <p className="text-slate-500 text-xs">
                        Created:{' '}
                        {new Date(
                          order.created_at
                        ).toLocaleString()}
                      </p>

                    </div>

                    {/* ACTION BUTTONS */}

                    <div className="flex items-center space-x-2 ml-4">

                      {/* Razorpay Payment */}

                      <button
                        onClick={() =>
                          handlePayment(order)
                        }
                        disabled={
                          !order.razorpay_order_id
                        }
                        className="bg-green-600 hover:bg-green-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white px-3 py-2 rounded-lg transition-colors"
                        title="Pay with Razorpay"
                      >
                        Pay
                      </button>

                      {/* Verify Payment */}

                      <button
                        onClick={() =>
                          handleSelectOrder(order)
                        }
                        className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors"
                        title="Verify Payment"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      {/* Delete Order */}

                      <button
                        onClick={() =>
                          handleDeleteOrder(
                            order.id
                          )
                        }
                        className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors"
                        title="Delete Order"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                    </div>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </div>

    </div>
  )
}

export default OrderManager