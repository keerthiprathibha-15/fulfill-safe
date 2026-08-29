import { useState, useEffect } from 'react'
import { ArrowLeft, Shield, CheckCircle, AlertCircle, LogOut } from 'lucide-react'
import axios from 'axios'

interface RazorpayConfigProps {
  onNavigate: (view: string) => void
}

interface RazorpayStatus {
  connected: boolean
  razorpay_account_id: string | null
}

function RazorpayConfig({ onNavigate }: RazorpayConfigProps) {
  const [loading, setLoading] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const [connection, setConnection] = useState<RazorpayStatus | null>(null)

  const API_URL = '/api'

  useEffect(() => {
    fetchConnectionStatus()
  }, [])

  const fetchConnectionStatus = async () => {
    try {
      setStatus('loading')

      const response = await axios.get(
        `${API_URL}/razorpay/status`
      )

      setConnection(response.data)
      setStatus('idle')
    } catch (err) {
      console.error('Failed to fetch Razorpay connection status')

      setStatus('error')
      setMessage(
        'Could not check Razorpay connection status.'
      )
    }
  }

  const handleConnect = async () => {
    try {
      setLoading(true)
      setStatus('loading')
      setMessage('')

      const response = await axios.get(
        `${API_URL}/razorpay/connect`
      )

      const authorizationUrl =
        response.data.authorization_url

      if (!authorizationUrl) {
        throw new Error(
          'Razorpay authorization URL was not returned'
        )
      }

      // Redirect merchant to Razorpay
      window.location.href = authorizationUrl

    } catch (err: any) {
      console.error('Failed to start Razorpay connection:', err)

      setLoading(false)
      setStatus('error')

      setMessage(
        err.response?.data?.detail ||
        'Unable to connect to Razorpay.'
      )
    }
  }

  const handleDisconnect = async () => {
    try {
      setDisconnecting(true)
      setMessage('')

      await axios.delete(
        `${API_URL}/razorpay/disconnect`
      )

      setConnection({
        connected: false,
        razorpay_account_id: null
      })

      setStatus('success')
      setMessage(
        'Razorpay account disconnected successfully.'
      )

    } catch (err: any) {
      console.error(
        'Failed to disconnect Razorpay:',
        err
      )

      setStatus('error')

      setMessage(
        err.response?.data?.detail ||
        'Failed to disconnect Razorpay.'
      )
    } finally {
      setDisconnecting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4">
      <div className="max-w-4xl mx-auto">

        {/* Back button */}

        <button
          onClick={() => onNavigate('home')}
          className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Home
        </button>

        {/* Page Header */}

        <div className="flex items-center mb-8">

          <div className="bg-blue-500/20 p-3 rounded-xl mr-4">
            <Shield className="w-8 h-8 text-blue-400" />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-white">
              Connect Razorpay
            </h1>

            <p className="text-slate-400 mt-1">
              Securely connect your Razorpay merchant account
            </p>
          </div>

        </div>

        {/* Current Status */}

        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 mb-8 shadow-xl">

          <h2 className="text-xl font-semibold text-white mb-4">
            Connection Status
          </h2>

          {status === 'loading' && !connection ? (

            <div className="text-slate-400">
              Checking Razorpay connection...
            </div>

          ) : connection?.connected ? (

            <div className="flex items-start">

              <CheckCircle className="w-7 h-7 text-green-400 mr-3 mt-1" />

              <div>

                <p className="text-white font-medium text-lg">
                  Razorpay Connected
                </p>

                <p className="text-slate-400 text-sm mt-1">
                  Your Razorpay account is connected to FulfillSafe.
                </p>

                {connection.razorpay_account_id && (

                  <p className="text-slate-500 text-xs mt-2 font-mono">
                    Account ID: {connection.razorpay_account_id}
                  </p>

                )}

              </div>

            </div>

          ) : (

            <div className="flex items-start">

              <AlertCircle className="w-7 h-7 text-yellow-400 mr-3 mt-1" />

              <div>

                <p className="text-white font-medium text-lg">
                  Razorpay Not Connected
                </p>

                <p className="text-slate-400 text-sm mt-1">
                  Connect your Razorpay merchant account to verify
                  customer payment screenshots.
                </p>

              </div>

            </div>

          )}

        </div>

        {/* Message */}

        {message && (

          <div
            className={`rounded-lg p-4 mb-6 ${
              status === 'success'
                ? 'bg-green-500/20 border border-green-500/30'
                : 'bg-red-500/20 border border-red-500/30'
            }`}
          >

            <p
              className={
                status === 'success'
                  ? 'text-green-400'
                  : 'text-red-400'
              }
            >
              {message}
            </p>

          </div>

        )}

        {/* Main Connection Card */}

        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 shadow-xl">

          <div className="flex items-center mb-6">

            <div className="bg-blue-500/20 p-3 rounded-lg mr-4">
              <Shield className="w-6 h-6 text-blue-400" />
            </div>

            <div>

              <h2 className="text-xl font-semibold text-white">
                {connection?.connected
                  ? 'Razorpay Account Connected'
                  : 'Connect Your Razorpay Account'}
              </h2>

              <p className="text-slate-400 text-sm mt-1">
                {connection?.connected
                  ? 'FulfillSafe can now use your connected Razorpay account for payment verification.'
                  : 'Authorize FulfillSafe to securely access your Razorpay payment data.'}
              </p>

            </div>

          </div>

          {/* Security Information */}

          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-5 mb-6">

            <h3 className="text-blue-300 font-semibold mb-3">
              🔐 Secure Connection
            </h3>

            <ul className="text-slate-300 text-sm space-y-2">

              <li>
                • You don't enter your Razorpay Key ID here.
              </li>

              <li>
                • You don't enter your Razorpay Key Secret here.
              </li>

              <li>
                • You'll be redirected to Razorpay for authorization.
              </li>

              <li>
                • FulfillSafe uses the authorized connection to verify payments.
              </li>

            </ul>

          </div>

          {/* Connected State */}

          {connection?.connected ? (

            <div className="space-y-4">

              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">

                <div className="flex items-center">

                  <CheckCircle className="w-5 h-5 text-green-400 mr-3" />

                  <p className="text-green-300 text-sm">
                    Your Razorpay account is ready for payment verification.
                  </p>

                </div>

              </div>

              <button
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="w-full bg-slate-600 hover:bg-slate-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all flex items-center justify-center"
              >

                {disconnecting ? (

                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Disconnecting...
                  </>

                ) : (

                  <>
                    <LogOut className="w-5 h-5 mr-3" />
                    Disconnect Razorpay
                  </>

                )}

              </button>

              <button
                onClick={() => onNavigate('verification')}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl"
              >
                Verify Customer Payment
              </button>

            </div>

          ) : (

            /* Not Connected State */

            <button
              onClick={handleConnect}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center text-lg"
            >

              {loading ? (

                <>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                  Connecting to Razorpay...
                </>

              ) : (

                <>
                  <Shield className="w-6 h-6 mr-3" />
                  Connect Razorpay Account
                </>

              )}

            </button>

          )}

        </div>

        {/* How it works */}

        <div className="mt-8 bg-slate-800/60 rounded-xl p-6 border border-slate-700">

          <h3 className="text-white font-semibold text-lg mb-4">
            How FulfillSafe works
          </h3>

          <div className="space-y-4 text-sm">

            <div className="flex items-start">

              <div className="bg-blue-500/20 text-blue-400 rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3 flex-shrink-0">
                1
              </div>

              <p className="text-slate-300 pt-1">
                Connect your Razorpay merchant account.
              </p>

            </div>

            <div className="flex items-start">

              <div className="bg-blue-500/20 text-blue-400 rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3 flex-shrink-0">
                2
              </div>

              <p className="text-slate-300 pt-1">
                Upload the payment screenshot sent by your customer.
              </p>

            </div>

            <div className="flex items-start">

              <div className="bg-blue-500/20 text-blue-400 rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3 flex-shrink-0">
                3
              </div>

              <p className="text-slate-300 pt-1">
                FulfillSafe extracts the payment details from the screenshot.
              </p>

            </div>

            <div className="flex items-start">

              <div className="bg-blue-500/20 text-blue-400 rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3 flex-shrink-0">
                4
              </div>

              <p className="text-slate-300 pt-1">
                The extracted payment is checked against the connected Razorpay account.
              </p>

            </div>

            <div className="flex items-start">

              <div className="bg-green-500/20 text-green-400 rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3 flex-shrink-0">
                5
              </div>

              <p className="text-slate-300 pt-1">
                FulfillSafe gives a verification decision and AI explanation.
              </p>

            </div>

          </div>

        </div>

      </div>
    </div>
  )
}

export default RazorpayConfig