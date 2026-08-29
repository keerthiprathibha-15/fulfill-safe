import { useState } from 'react'
import {
  ArrowLeft,
  Upload,
  Shield,
  AlertTriangle,
  Clock,
  Eye,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import axios from 'axios'

interface VerificationProps {
  onNavigate: (view: string) => void
}

interface VerificationResult {
  verification_id: number

  order: any | null

  extracted_data: {
    amount?: number
    transaction_id?: string
    status?: string
    date?: string
    currency?: string
  }

  razorpay_payment: {
    id?: string
    amount?: number
    status?: string
    currency?: string
  } | null

  verification_result: {
    decision: string
    verification_status: string

    evidence: {
      amount_match: boolean | null
      transaction_id_match: boolean | null
      status_match: boolean | null
      transaction_exists: boolean | null
    }

    details?: {
      reason?: string
      explanation?: string
      extracted_amount?: number | null
      razorpay_amount?: number | null
      extracted_transaction_id?: string | null
      razorpay_transaction_id?: string | null
      extracted_status?: string | null
      razorpay_status?: string | null
    }
  }

  ai_explanation: string

  data_source: string

  search_performed?: boolean
}

function Verification({ onNavigate }: VerificationProps) {
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const [verifying, setVerifying] = useState(false)

  const [result, setResult] =
    useState<VerificationResult | null>(null)

  const [error, setError] =
    useState<string | null>(null)

  const API_URL = '/api'

  // ============================================================
  // FILE SELECTION
  // ============================================================

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]

    if (!file) {
      return
    }

    // Basic validation
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10MB.')
      return
    }

    setScreenshot(file)
    setError(null)
    setResult(null)

    const reader = new FileReader()

    reader.onloadend = () => {
      setPreview(reader.result as string)
    }

    reader.readAsDataURL(file)
  }

  // ============================================================
  // VERIFY PAYMENT
  // ============================================================

  const handleVerify = async () => {
    if (!screenshot) {
      setError('Please upload a payment screenshot.')
      return
    }

    setVerifying(true)
    setError(null)
    setResult(null)

    try {
      const formData = new FormData()

      /*
       * IMPORTANT:
       *
       * We deliberately DO NOT send order_id.
       *
       * FulfillSafe should identify the payment from the
       * screenshot and verify it against the merchant's
       * connected Razorpay account.
       */

      formData.append(
        'screenshot',
        screenshot
      )

      // Real OCR
      formData.append(
        'use_mock_ocr',
        'false'
      )

      // Real Razorpay verification
      formData.append(
        'use_mock_payment',
        'false'
      )

      const response = await axios.post(
        `${API_URL}/verify`,
        formData,
        {
          headers: {
            'Content-Type':
              'multipart/form-data',
          },
        }
      )

      setResult(response.data)

    } catch (err: any) {
      console.error(
        'Payment verification failed:',
        err
      )

      setError(
        err.response?.data?.detail ||
        'Payment verification failed. Please try again.'
      )

    } finally {
      setVerifying(false)
    }
  }

  // ============================================================
  // DECISION ICON
  // ============================================================

  const getDecisionIcon = (
    decision: string
  ) => {
    switch (decision) {
      case 'RELEASE':
        return (
          <CheckCircle
            className="w-12 h-12 text-green-500"
          />
        )

      case 'HOLD':
        return (
          <XCircle
            className="w-12 h-12 text-red-500"
          />
        )

      case 'WAIT':
        return (
          <Clock
            className="w-12 h-12 text-yellow-500"
          />
        )

      case 'REVIEW':
        return (
          <Eye
            className="w-12 h-12 text-orange-500"
          />
        )

      default:
        return (
          <AlertTriangle
            className="w-12 h-12 text-gray-500"
          />
        )
    }
  }

  // ============================================================
  // DECISION COLOR
  // ============================================================

  const getDecisionColor = (
    decision: string
  ) => {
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

  // ============================================================
  // RESET
  // ============================================================

  const resetForm = () => {
    setScreenshot(null)
    setPreview(null)
    setResult(null)
    setError(null)
  }

  // ============================================================
  // RESULT SCREEN
  // ============================================================

  if (result) {
    const evidence =
      result.verification_result.evidence

    const decision =
      result.verification_result.decision

    return (
      <div className="min-h-screen bg-slate-900 p-4">

        <div className="max-w-6xl mx-auto">

          {/* Back */}

          <button
            onClick={() => {
              resetForm()
              onNavigate('home')
            }}
            className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Home
          </button>

          {/* Header */}

          <div className="flex items-center mb-8">

            <div className="bg-blue-500/20 p-3 rounded-xl mr-4">

              <Shield
                className="w-8 h-8 text-blue-400"
              />

            </div>

            <div>

              <h1 className="text-3xl font-bold text-white">
                Payment Verification Result
              </h1>

              <p className="text-slate-400 mt-1">
                FulfillSafe compared the customer claim
                with Razorpay transaction data.
              </p>

            </div>

          </div>

          {/* Data Source */}

          <div className="bg-slate-800 rounded-xl p-4 mb-6 border border-slate-700">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-slate-400 text-sm">
                  Verification Source
                </p>

                <p className="text-white font-semibold">
                  Connected Razorpay Account
                </p>

              </div>

              <div className="bg-green-500/20 px-4 py-2 rounded-full">

                <span className="text-green-400 text-sm font-semibold">
                  LIVE VERIFICATION
                </span>

              </div>

            </div>

          </div>

          {/* Comparison Panels */}

          <div className="grid md:grid-cols-2 gap-6 mb-6">

            {/* CUSTOMER CLAIM */}

            <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 shadow-xl">

              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">

                <div className="bg-blue-500/20 p-2 rounded-lg mr-3">

                  <Shield
                    className="w-5 h-5 text-blue-400"
                  />

                </div>

                CUSTOMER PAYMENT CLAIM

              </h3>

              {preview && (

                <div className="mb-4 rounded-lg overflow-hidden bg-slate-900 border border-slate-600">

                  <img
                    src={preview}
                    alt="Payment screenshot"
                    className="w-full h-48 object-contain"
                  />

                </div>

              )}

              <div className="space-y-3">

                <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                  <span className="text-slate-400 text-sm">
                    Amount
                  </span>

                  <span className="text-white font-semibold">

                    {result.extracted_data.amount
                      ? `₹${result.extracted_data.amount.toLocaleString()}`
                      : 'Not detected'}

                  </span>

                </div>

                <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                  <span className="text-slate-400 text-sm">
                    Transaction ID
                  </span>

                  <span className="text-white font-semibold text-sm">

                    {result.extracted_data.transaction_id ||
                      'Not detected'}

                  </span>

                </div>

                <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                  <span className="text-slate-400 text-sm">
                    Status
                  </span>

                  <span className="text-white font-semibold capitalize">

                    {result.extracted_data.status ||
                      'Not detected'}

                  </span>

                </div>

                <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                  <span className="text-slate-400 text-sm">
                    Date
                  </span>

                  <span className="text-white font-semibold">

                    {result.extracted_data.date ||
                      'Not detected'}

                  </span>

                </div>

              </div>

            </div>

            {/* RAZORPAY */}

            <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl p-6 border border-slate-600 shadow-xl">

              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">

                <div className="bg-green-500/20 p-2 rounded-lg mr-3">

                  <CheckCircle
                    className="w-5 h-5 text-green-400"
                  />

                </div>

                ACTUAL RAZORPAY TRANSACTION

              </h3>

              {result.razorpay_payment ? (

                <div className="space-y-3">

                  <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                    <span className="text-slate-400 text-sm">
                      Amount
                    </span>

                    <span className="text-white font-semibold">

                      {result.razorpay_payment.amount
                        ? `₹${(
                            result.razorpay_payment.amount /
                            100
                          ).toLocaleString()}`
                        : 'N/A'}

                    </span>

                  </div>

                  <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                    <span className="text-slate-400 text-sm">
                      Transaction ID
                    </span>

                    <span className="text-white font-semibold text-sm">

                      {result.razorpay_payment.id ||
                        'N/A'}

                    </span>

                  </div>

                  <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                    <span className="text-slate-400 text-sm">
                      Status
                    </span>

                    <span className="text-white font-semibold capitalize">

                      {result.razorpay_payment.status ||
                        'N/A'}

                    </span>

                  </div>

                  <div className="bg-slate-900/50 rounded-lg p-3 flex justify-between items-center">

                    <span className="text-slate-400 text-sm">
                      Currency
                    </span>

                    <span className="text-white font-semibold">

                      {result.razorpay_payment.currency ||
                        'INR'}

                    </span>

                  </div>

                </div>

              ) : (

                <div className="text-center py-8 bg-red-500/10 rounded-lg border border-red-500/30">

                  <AlertTriangle
                    className="w-12 h-12 text-red-400 mx-auto mb-2"
                  />

                  <p className="text-red-400 font-semibold">
                    Transaction not found
                  </p>

                  <p className="text-slate-400 text-sm">
                    No matching payment was found in
                    the connected Razorpay account.
                  </p>

                </div>

              )}

            </div>

          </div>

          {/* DECISION */}

          <div
            className={`rounded-2xl p-8 border-2 mb-6 shadow-2xl ${getDecisionColor(
              decision
            )}`}
          >

            <div className="flex items-center justify-center mb-6">

              <div className="bg-white/10 p-4 rounded-full">

                {getDecisionIcon(decision)}

              </div>

            </div>

            <h2 className="text-4xl font-bold text-center text-white mb-3">

              {result.verification_result.verification_status
                .replace(/_/g, ' ')}

            </h2>

            <p className="text-2xl text-center text-white/90 mb-8 font-semibold">

              {decision}

            </p>

            {/* Evidence */}

            <div className="bg-black/30 rounded-xl p-6 mb-6 backdrop-blur-sm">

              <h3 className="text-lg font-semibold text-white/80 mb-4 flex items-center">

                <div className="bg-white/10 p-2 rounded-lg mr-3">

                  <Eye
                    className="w-5 h-5 text-white"
                  />

                </div>

                VERIFICATION EVIDENCE

              </h3>

              <div className="space-y-3">

                {/* Transaction ID */}

                <EvidenceRow
                  passed={evidence.transaction_id_match}
                  label={
                    evidence.transaction_id_match
                      ? 'Transaction ID matches'
                      : 'Transaction ID does not match'
                  }
                />

                {/* Amount */}

                <EvidenceRow
                  passed={evidence.amount_match}
                  label={
                    evidence.amount_match
                      ? 'Amount matches'
                      : 'Amount does not match'
                  }
                />

                {/* Status */}

                <EvidenceRow
                  passed={evidence.status_match}
                  label={
                    evidence.status_match
                      ? 'Payment status matches'
                      : 'Payment status does not match'
                  }
                />

                {/* Transaction exists */}

                <EvidenceRow
                  passed={evidence.transaction_exists}
                  label={
                    evidence.transaction_exists
                      ? 'Transaction exists in Razorpay'
                      : 'Transaction was not found in Razorpay'
                  }
                />

              </div>

            </div>

            {/* AI */}

            <div className="bg-black/30 rounded-xl p-6 backdrop-blur-sm">

              <h3 className="text-lg font-semibold text-white/80 mb-3 flex items-center">

                <div className="bg-white/10 p-2 rounded-lg mr-3">

                  <AlertTriangle
                    className="w-5 h-5 text-white"
                  />

                </div>

                AI RECOMMENDED ACTION

              </h3>

              <p className="text-white text-lg leading-relaxed">

                {result.ai_explanation}

              </p>

            </div>

          </div>

          {/* VERIFY AGAIN */}

          <button
            onClick={resetForm}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl text-lg"
          >
            Verify Another Payment
          </button>

        </div>

      </div>
    )
  }

  // ============================================================
  // UPLOAD SCREEN
  // ============================================================

  return (
    <div className="min-h-screen bg-slate-900 p-4">

      <div className="max-w-4xl mx-auto">

        {/* Back */}

        <button
          onClick={() => onNavigate('home')}
          className="flex items-center text-slate-400 hover:text-white mb-8 transition-colors"
        >

          <ArrowLeft className="w-5 h-5 mr-2" />

          Back to Home

        </button>

        {/* Header */}

        <div className="flex items-center mb-8">

          <div className="bg-blue-500/20 p-3 rounded-xl mr-4">

            <Shield
              className="w-8 h-8 text-blue-400"
            />

          </div>

          <div>

            <h1 className="text-3xl font-bold text-white">
              Verify Customer Payment
            </h1>

            <p className="text-slate-400 mt-1">
              Upload the payment screenshot sent by your customer.
            </p>

          </div>

        </div>

        {/* Explanation */}

        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-5 mb-6">

          <div className="flex items-start">

            <Shield
              className="w-6 h-6 text-blue-400 mr-3 mt-1 flex-shrink-0"
            />

            <div>

              <h3 className="text-blue-300 font-semibold mb-2">
                How FulfillSafe verifies the payment
              </h3>

              <p className="text-slate-300 text-sm leading-relaxed">

                Upload the screenshot received from your customer.
                FulfillSafe extracts the payment details and checks
                them against your connected Razorpay account.
                It then gives you a verification decision and AI explanation.

              </p>

            </div>

          </div>

        </div>

        {/* Error */}

        {error && (

          <div className="bg-red-500/20 border border-red-500 rounded-xl p-4 mb-6">

            <p className="text-red-400">
              {error}
            </p>

          </div>

        )}

        {/* Upload Card */}

        <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl p-8 border border-slate-600 shadow-2xl">

          <div className="mb-6">

            <label className="block text-slate-300 mb-2 font-semibold text-lg">

              Customer Payment Screenshot

            </label>

            <p className="text-slate-400 text-sm mb-4">

              Upload the screenshot your customer sent through
              WhatsApp, Instagram, or another channel.

            </p>

            <div className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center hover:border-blue-500 hover:bg-blue-500/5 transition-all">

              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id="screenshot-upload"
              />

              <label
                htmlFor="screenshot-upload"
                className="cursor-pointer"
              >

                <div className="bg-blue-500/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">

                  <Upload
                    className="w-8 h-8 text-blue-400"
                  />

                </div>

                <p className="text-slate-300 mb-2 text-lg font-medium">

                  Click to upload payment screenshot

                </p>

                <p className="text-slate-500 text-sm">

                  PNG, JPG, JPEG up to 10MB

                </p>

              </label>

            </div>

          </div>

          {/* Preview */}

          {preview && (

            <div className="mb-6">

              <div className="flex items-center justify-between mb-2">

                <p className="text-slate-300 font-semibold text-lg">
                  Screenshot Preview
                </p>

                <p className="text-green-400 text-sm">
                  Screenshot selected ✓
                </p>

              </div>

              <div className="rounded-xl overflow-hidden bg-slate-900 border border-slate-600">

                <img
                  src={preview}
                  alt="Payment screenshot preview"
                  className="w-full max-h-96 object-contain"
                />

              </div>

            </div>

          )}

          {/* Verify */}

          <button
            onClick={handleVerify}
            disabled={!screenshot || verifying}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center text-lg"
          >

            {verifying ? (

              <>

                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>

                Checking Razorpay Transaction...

              </>

            ) : (

              <>

                <Shield
                  className="w-6 h-6 mr-3"
                />

                Verify Payment

              </>

            )}

          </button>

        </div>

        {/* Process */}

        <div className="mt-8 bg-slate-800/60 rounded-xl p-6 border border-slate-700">

          <h3 className="text-white font-semibold text-lg mb-4">
            Verification process
          </h3>

          <div className="space-y-4">

            <ProcessStep
              number="1"
              text="Upload the customer's payment screenshot."
            />

            <ProcessStep
              number="2"
              text="AI/OCR extracts the amount and transaction details."
            />

            <ProcessStep
              number="3"
              text="FulfillSafe checks the connected merchant Razorpay account."
            />

            <ProcessStep
              number="4"
              text="The payment details are compared with the actual transaction."
            />

            <ProcessStep
              number="5"
              text="You receive a RELEASE, HOLD, WAIT, or REVIEW decision with an AI explanation."
            />

          </div>

        </div>

      </div>

    </div>
  )
}

// ============================================================
// EVIDENCE ROW
// ============================================================

function EvidenceRow({
  passed,
  label,
}: {
  passed: boolean | null
  label: string
}) {
  return (
    <div className="flex items-center bg-white/5 rounded-lg p-3">

      {passed ? (

        <CheckCircle
          className="w-6 h-6 text-green-400 mr-3"
        />

      ) : (

        <XCircle
          className="w-6 h-6 text-red-400 mr-3"
        />

      )}

      <span className="text-white font-medium">
        {label}
      </span>

    </div>
  )
}

// ============================================================
// PROCESS STEP
// ============================================================

function ProcessStep({
  number,
  text,
}: {
  number: string
  text: string
}) {
  return (
    <div className="flex items-start">

      <div className="bg-blue-500/20 text-blue-400 rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3 flex-shrink-0">

        {number}

      </div>

      <p className="text-slate-300 pt-1">
        {text}
      </p>

    </div>
  )
}

export default Verification