import { useState, useEffect } from 'react'
import { ArrowLeft, BarChart3, CheckCircle, XCircle, Clock, Eye, Shield, TrendingUp, AlertTriangle } from 'lucide-react'
import axios from 'axios'

interface DashboardProps {
  onNavigate: (view: string) => void
}

interface Metrics {
  total_verifications: number
  verified_payments: number
  flagged_payments: number
  pending_payments: number
  review_payments: number
  amount_verified: number
  amount_at_risk: number
}

interface Verification {
  id: number
  order_number: string
  customer_name: string
  decision: string
  verification_status: string
  amount_match: boolean | null
  transaction_id_match: boolean | null
  status_match: boolean | null
  transaction_exists: boolean | null
  ai_explanation: string
  created_at: string
}

function Dashboard({ onNavigate }: DashboardProps) {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [verifications, setVerifications] = useState<Verification[]>([])
  const [loading, setLoading] = useState(true)

  const API_URL = '/api'

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [metricsResponse, verificationsResponse] = await Promise.all([
        axios.get(`${API_URL}/dashboard/metrics`),
        axios.get(`${API_URL}/verifications`)
      ])
      setMetrics(metricsResponse.data)
      setVerifications(verificationsResponse.data)
    } catch (err) {
      console.error('Failed to fetch dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const getDecisionIcon = (decision: string) => {
    switch (decision) {
      case 'RELEASE':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'HOLD':
        return <XCircle className="w-5 h-5 text-red-400" />
      case 'WAIT':
        return <Clock className="w-5 h-5 text-yellow-400" />
      case 'REVIEW':
        return <Eye className="w-5 h-5 text-orange-400" />
      default:
        return <AlertTriangle className="w-5 h-5 text-gray-400" />
    }
  }

  const getDecisionColor = (decision: string) => {
    switch (decision) {
      case 'RELEASE':
        return 'bg-green-500/20 text-green-400'
      case 'HOLD':
        return 'bg-red-500/20 text-red-400'
      case 'WAIT':
        return 'bg-yellow-500/20 text-yellow-400'
      case 'REVIEW':
        return 'bg-orange-500/20 text-orange-400'
      default:
        return 'bg-gray-500/20 text-gray-400'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      <div className="max-w-7xl mx-auto">
        <button 
          onClick={() => onNavigate('home')}
          className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Home
        </button>

        <div className="flex items-center mb-8">
          <BarChart3 className="w-8 h-8 text-blue-400 mr-3" />
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        </div>

        {/* Metrics Grid */}
        {metrics && (
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-xl p-6 border border-green-500/20 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-green-500/20 p-3 rounded-lg">
                  <CheckCircle className="w-8 h-8 text-green-400" />
                </div>
                <span className="text-3xl font-bold text-white">{metrics.verified_payments}</span>
              </div>
              <p className="text-slate-300 text-sm font-medium">Verified Payments</p>
              <p className="text-green-400 font-semibold text-lg">₹{metrics.amount_verified.toLocaleString()}</p>
            </div>

            <div className="bg-gradient-to-br from-red-500/10 to-red-600/5 rounded-xl p-6 border border-red-500/20 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-red-500/20 p-3 rounded-lg">
                  <XCircle className="w-8 h-8 text-red-400" />
                </div>
                <span className="text-3xl font-bold text-white">{metrics.flagged_payments}</span>
              </div>
              <p className="text-slate-300 text-sm font-medium">Flagged Payments</p>
              <p className="text-red-400 font-semibold text-lg">₹{metrics.amount_at_risk.toLocaleString()}</p>
            </div>

            <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 rounded-xl p-6 border border-yellow-500/20 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-yellow-500/20 p-3 rounded-lg">
                  <Clock className="w-8 h-8 text-yellow-400" />
                </div>
                <span className="text-3xl font-bold text-white">{metrics.pending_payments}</span>
              </div>
              <p className="text-slate-300 text-sm font-medium">Pending Payments</p>
              <p className="text-yellow-400 font-semibold text-lg">Awaiting completion</p>
            </div>

            <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 rounded-xl p-6 border border-orange-500/20 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-orange-500/20 p-3 rounded-lg">
                  <Eye className="w-8 h-8 text-orange-400" />
                </div>
                <span className="text-3xl font-bold text-white">{metrics.review_payments}</span>
              </div>
              <p className="text-slate-300 text-sm font-medium">Manual Review</p>
              <p className="text-orange-400 font-semibold text-lg">Requires attention</p>
            </div>
          </div>
        )}

        {/* Risk Overview */}
        {metrics && (
          <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 mb-8 shadow-xl">
            <div className="flex items-center mb-6">
              <div className="bg-blue-500/20 p-3 rounded-lg mr-3">
                <TrendingUp className="w-6 h-6 text-blue-400" />
              </div>
              <h2 className="text-xl font-semibold text-white">Risk Overview</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-slate-900/50 rounded-xl p-4">
                <p className="text-slate-400 text-sm mb-2">Total Verifications</p>
                <p className="text-3xl font-bold text-white">{metrics.total_verifications}</p>
              </div>
              <div className="bg-slate-900/50 rounded-xl p-4">
                <p className="text-slate-400 text-sm mb-2">Verification Rate</p>
                <p className="text-3xl font-bold text-white">
                  {metrics.total_verifications > 0 
                    ? ((metrics.verified_payments / metrics.total_verifications) * 100).toFixed(1) 
                    : 0}%
                </p>
              </div>
              <div className="bg-slate-900/50 rounded-xl p-4">
                <p className="text-slate-400 text-sm mb-2">Risk Amount</p>
                <p className="text-3xl font-bold text-red-400">₹{metrics.amount_at_risk.toLocaleString()}</p>
              </div>
            </div>
          </div>
        )}

        {/* Verification History */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 shadow-xl">
          <div className="flex items-center mb-6">
            <div className="bg-blue-500/20 p-3 rounded-lg mr-3">
              <Shield className="w-6 h-6 text-blue-400" />
            </div>
            <h2 className="text-xl font-semibold text-white">Verification History</h2>
          </div>

          {verifications.length === 0 ? (
            <div className="text-center py-12 bg-slate-900/50 rounded-xl">
              <Shield className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">No verifications yet</p>
              <p className="text-slate-500 text-sm mt-2">Start verifying payments to see history here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {verifications.map((verification) => (
                <div key={verification.id} className="bg-slate-900/50 rounded-xl p-5 border border-slate-700 hover:border-slate-600 transition-colors">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-white font-semibold text-lg">Order #{verification.order_number}</p>
                      <p className="text-slate-400 text-sm">{verification.customer_name}</p>
                    </div>
                    <div className="flex items-center">
                      {getDecisionIcon(verification.decision)}
                      <span className={`ml-2 px-4 py-2 rounded-full text-sm font-semibold ${getDecisionColor(verification.decision)}`}>
                        {verification.decision}
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div className="flex items-center bg-slate-800/50 rounded-lg p-2">
                      {verification.transaction_id_match ? (
                        <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 mr-2" />
                      )}
                      <span className="text-slate-300 text-sm font-medium">ID</span>
                    </div>
                    <div className="flex items-center bg-slate-800/50 rounded-lg p-2">
                      {verification.amount_match ? (
                        <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 mr-2" />
                      )}
                      <span className="text-slate-300 text-sm font-medium">Amount</span>
                    </div>
                    <div className="flex items-center bg-slate-800/50 rounded-lg p-2">
                      {verification.status_match ? (
                        <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 mr-2" />
                      )}
                      <span className="text-slate-300 text-sm font-medium">Status</span>
                    </div>
                    <div className="flex items-center bg-slate-800/50 rounded-lg p-2">
                      {verification.transaction_exists ? (
                        <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-400 mr-2" />
                      )}
                      <span className="text-slate-300 text-sm font-medium">Exists</span>
                    </div>
                  </div>

                  {verification.ai_explanation && (
                    <div className="bg-slate-800/50 rounded-lg p-3 mb-3">
                      <p className="text-slate-300 text-sm">{verification.ai_explanation}</p>
                    </div>
                  )}

                  <p className="text-slate-500 text-xs">
                    {new Date(verification.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
