import { useState, useEffect } from 'react'
import { ArrowLeft, Zap, CheckCircle, XCircle, Clock, Eye, AlertTriangle, Play } from 'lucide-react'
import axios from 'axios'
import DemoScreenshot from './DemoScreenshot'

interface DemoProps {
  onNavigate: (view: string) => void
}

interface DemoCase {
  id: string
  name: string
  description: string
  expected_decision: string
  extracted_data: {
    amount: number
    transaction_id: string
    status: string
  }
  razorpay_data: {
    amount: number
    transaction_id: string
    status: string
  } | null
}

interface Order {
  id: number
  order_number: string
  customer_name: string
  product_name: string
  amount: number
  currency: string
  status: string
}

interface VerificationResult {
  verification_id: number
  order: Order
  extracted_data: any
  razorpay_payment: any
  verification_result: {
    decision: string
    verification_status: string
    evidence: {
      amount_match: boolean | null
      transaction_id_match: boolean | null
      status_match: boolean | null
      transaction_exists: boolean | null
    }
    details: {
      reason: string
      explanation: string
      extracted_amount: number | null
      razorpay_amount: number | null
      extracted_transaction_id: string | null
      razorpay_transaction_id: string | null
      extracted_status: string | null
      razorpay_status: string | null
    }
  }
  ai_explanation: string
  data_source: string
}

function Demo({ onNavigate }: DemoProps) {
  const [demoCases, setDemoCases] = useState<DemoCase[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [selectedCase, setSelectedCase] = useState<DemoCase | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)

  const API_URL = '/api'

  useEffect(() => {
    fetchDemoData()
  }, [])

  const fetchDemoData = async () => {
    setLoading(true)
    try {
      const [casesResponse, ordersResponse] = await Promise.all([
        axios.get(`${API_URL}/demo/cases`),
        axios.get(`${API_URL}/orders`)
      ])
      setDemoCases(casesResponse.data.cases)
      setOrders(ordersResponse.data)
      
      // Auto-select first order for demo
      if (ordersResponse.data.length > 0) {
        setSelectedOrder(ordersResponse.data[0])
      }
    } catch (err) {
      console.error('Failed to fetch demo data')
    } finally {
      setLoading(false)
    }
  }

  const runDemo = async () => {
    if (!selectedCase || !selectedOrder) return

    setRunning(true)
    setResult(null)

    try {
      // Create a dummy file for the demo
      const formData = new FormData()
      formData.append('order_id', selectedOrder.id.toString())
      formData.append('screenshot', new Blob(['demo'], { type: 'image/png' }), 'demo.png')
      formData.append('use_mock_payment', 'true')
      formData.append('use_mock_ocr', 'true')
      formData.append('demo_case', selectedCase.id)

      const response = await axios.post(`${API_URL}/verify`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      setResult(response.data)
    } catch (err) {
      console.error('Demo failed')
    } finally {
      setRunning(false)
    }
  }

  const getDecisionIcon = (decision: string) => {
    switch (decision) {
      case 'RELEASE':
        return <CheckCircle className="w-12 h-12 text-green-500" />
      case 'HOLD':
        return <XCircle className="w-12 h-12 text-red-500" />
      case 'WAIT':
        return <Clock className="w-12 h-12 text-yellow-500" />
      case 'REVIEW':
        return <Eye className="w-12 h-12 text-orange-500" />
      default:
        return <AlertTriangle className="w-12 h-12 text-gray-500" />
    }
  }

  const getDecisionColor = (decision: string) => {
    switch (decision) {
      case 'RELEASE':
        return 'bg-green-500/20 border-green-500'
      case 'HOLD':
        return 'bg-red-500/20 border-red-500'
      case 'WAIT':
        return 'bg-yellow-500/20 border-yellow-500'
      case 'REVIEW':
        return 'bg-orange-500/20 border-orange-500'
      default:
        return 'bg-gray-500/20 border-gray-500'
    }
  }

  const resetDemo = () => {
    setSelectedCase(null)
    setResult(null)
  }

  if (result) {
    return (
      <div className="min-h-screen bg-slate-900 p-4">
        <div className="max-w-6xl mx-auto">
          <button 
            onClick={() => { resetDemo(); onNavigate('home') }}
            className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Home
          </button>

          {/* Order Info */}
          <div className="bg-slate-800 rounded-xl p-6 mb-6 border border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm text-slate-400">ORDER #{result.order.order_number}</h2>
              {result.data_source === 'mock_data' ? (
                <div className="bg-yellow-500/20 px-3 py-1 rounded-full">
                  <span className="text-yellow-400 text-sm font-semibold">DEMO MODE — Mock data</span>
                </div>
              ) : (
                <div className="bg-gray-500/20 px-3 py-1 rounded-full">
                  <span className="text-gray-400 text-sm font-semibold">Unknown data source</span>
                </div>
              )}
            </div>
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <p className="text-slate-400 text-sm">Customer</p>
                <p className="text-white font-semibold">{result.order.customer_name}</p>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Product</p>
                <p className="text-white font-semibold">{result.order.product_name}</p>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Order Amount</p>
                <p className="text-white font-semibold">₹{result.order.amount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Status</p>
                <p className="text-white font-semibold capitalize">{result.order.status}</p>
              </div>
            </div>
          </div>

          {/* Comparison Panels */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Customer Payment Proof */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-blue-400" />
                CUSTOMER CLAIM
              </h3>
              
              <DemoScreenshot
                amount={result.extracted_data.amount || 0}
                transactionId={result.extracted_data.transaction_id || 'N/A'}
                status={result.extracted_data.status || 'unknown'}
                date={result.extracted_data.date || 'N/A'}
              />
            </div>

            {/* Actual Razorpay Payment */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-400" />
                RAZORPAY TEST TRANSACTION
              </h3>

              {result.razorpay_payment ? (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Amount</span>
                    <span className="text-white font-semibold">
                      ₹{(result.razorpay_payment.amount / 100).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Transaction ID</span>
                    <span className="text-white font-semibold">{result.razorpay_payment.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status</span>
                    <span className="text-white font-semibold capitalize">{result.razorpay_payment.status}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-2" />
                  <p className="text-red-400 font-semibold">Transaction not found</p>
                  <p className="text-slate-400 text-sm">No matching payment in Razorpay</p>
                </div>
              )}
            </div>
          </div>

          {/* Decision Card */}
          <div className={`rounded-xl p-8 border-2 mb-6 ${getDecisionColor(result.verification_result.decision)}`}>
            <div className="flex items-center justify-center mb-4">
              {getDecisionIcon(result.verification_result.decision)}
            </div>
            <h2 className="text-3xl font-bold text-center text-white mb-2">
              {result.verification_result.verification_status.replace('_', ' ')}
            </h2>
            <p className="text-xl text-center text-white/80 mb-6">
              {result.verification_result.decision}
            </p>

            {/* Evidence */}
            <div className="bg-black/20 rounded-lg p-4 mb-6">
              <h3 className="text-sm font-semibold text-white/60 mb-3">WHY?</h3>
              <div className="space-y-2">
                <div className="flex items-center">
                  {result.verification_result.evidence.transaction_id_match ? (
                    <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 mr-2" />
                  )}
                  <span className="text-white">
                    Transaction ID {result.verification_result.evidence.transaction_id_match ? 'matches' : 'does not match'}
                  </span>
                </div>
                <div className="flex items-center">
                  {result.verification_result.evidence.amount_match ? (
                    <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 mr-2" />
                  )}
                  <span className="text-white">
                    Amount {result.verification_result.evidence.amount_match ? 'matches' : 'does not match'}
                  </span>
                </div>
                <div className="flex items-center">
                  {result.verification_result.evidence.status_match ? (
                    <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 mr-2" />
                  )}
                  <span className="text-white">
                    Payment status {result.verification_result.evidence.status_match ? 'matches' : 'does not match'}
                  </span>
                </div>
              </div>
            </div>

            {/* AI Explanation */}
            <div className="bg-black/20 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-white/60 mb-2">RECOMMENDED ACTION</h3>
              <p className="text-white">{result.ai_explanation}</p>
            </div>
          </div>

          <button 
            onClick={resetDemo}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            Try Another Demo Case
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      <div className="max-w-6xl mx-auto">
        <button 
          onClick={() => onNavigate('home')}
          className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Home
        </button>

        <div className="flex items-center mb-8">
          <Zap className="w-8 h-8 text-yellow-400 mr-3" />
          <h1 className="text-3xl font-bold text-white">Demo Mode</h1>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 mb-6 shadow-xl">
          <p className="text-slate-300 mb-4 leading-relaxed">
            Explore different payment verification scenarios to see how FulfillSafe detects discrepancies 
            between customer claims and actual Razorpay transactions.
          </p>
        </div>

        {/* Order Selection */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 mb-6 shadow-xl">
          <h2 className="text-lg font-semibold text-white mb-4">Demo Order</h2>
          {selectedOrder && (
            <div className="grid md:grid-cols-4 gap-4">
              <div className="bg-slate-900/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs mb-1">Order #</p>
                <p className="text-white font-semibold">{selectedOrder.order_number}</p>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs mb-1">Customer</p>
                <p className="text-white font-semibold">{selectedOrder.customer_name}</p>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs mb-1">Product</p>
                <p className="text-white font-semibold">{selectedOrder.product_name}</p>
              </div>
              <div className="bg-slate-900/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs mb-1">Amount</p>
                <p className="text-white font-semibold">₹{selectedOrder.amount.toLocaleString()}</p>
              </div>
            </div>
          )}
        </div>

        {/* Demo Cases */}
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
            {demoCases.map((demoCase) => (
              <div
                key={demoCase.id}
                onClick={() => setSelectedCase(demoCase)}
                className={`bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border-2 cursor-pointer transition-all hover:scale-105 transform duration-200 shadow-xl ${
                  selectedCase?.id === demoCase.id 
                    ? 'border-blue-500 ring-2 ring-blue-500/50' 
                    : 'border-slate-600 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">{demoCase.name}</h3>
                  <div className="bg-white/10 p-2 rounded-lg">
                    {getDecisionIcon(demoCase.expected_decision)}
                  </div>
                </div>
                <p className="text-slate-300 text-sm mb-4 leading-relaxed">{demoCase.description}</p>
                
                <div className="space-y-2 text-sm">
                  <div className="bg-slate-900/50 rounded-lg p-2 flex justify-between">
                    <span className="text-slate-400">Customer claims:</span>
                    <span className="text-white font-medium">₹{demoCase.extracted_data.amount}</span>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-2 flex justify-between">
                    <span className="text-slate-400">Actual:</span>
                    <span className="text-white font-medium">
                      {demoCase.razorpay_data 
                        ? `₹${demoCase.razorpay_data.amount}` 
                        : 'Not found'}
                    </span>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-2 flex justify-between">
                    <span className="text-slate-400">Expected:</span>
                    <span className={`font-semibold ${
                      demoCase.expected_decision === 'RELEASE' ? 'text-green-400' :
                      demoCase.expected_decision === 'HOLD' ? 'text-red-400' :
                      demoCase.expected_decision === 'WAIT' ? 'text-yellow-400' :
                      'text-orange-400'
                    }`}>
                      {demoCase.expected_decision}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Selected Case Screenshot Preview */}
        {selectedCase && (
          <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 mb-6 shadow-xl">
            <h3 className="text-lg font-semibold text-white mb-4">Customer Payment Screenshot Preview</h3>
            <div className="flex justify-center">
              <DemoScreenshot
                amount={selectedCase.extracted_data.amount}
                transactionId={selectedCase.extracted_data.transaction_id}
                status={selectedCase.extracted_data.status}
                date="28/08/2026"
              />
            </div>
          </div>
        )}

        {/* Run Demo Button */}
        <button
          onClick={runDemo}
          disabled={!selectedCase || running}
          className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center text-lg"
        >
          {running ? (
            <>
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
              Running Demo...
            </>
          ) : (
            <>
              <Play className="w-6 h-6 mr-3" />
              Run Demo Case
            </>
          )}
        </button>

        {/* Important Note */}
        <div className="mt-6 bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
          <p className="text-blue-300 text-sm">
            <strong>IMPORTANT:</strong> The most critical demo is "Payment Failed" - where a customer claims 
            they paid ₹4,999 but the actual Razorpay transaction shows FAILED. This demonstrates how 
            FulfillSafe prevents merchants from releasing orders for unverified payments.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Demo
