import { CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react'

interface DemoScreenshotProps {
  amount: number
  transactionId: string
  status: string
  date: string
}

function DemoScreenshot({ amount, transactionId, status, date }: DemoScreenshotProps) {
  const getStatusIcon = () => {
    switch (status.toLowerCase()) {
      case 'success':
      case 'captured':
        return <CheckCircle className="w-8 h-8 text-green-500" />
      case 'failed':
        return <XCircle className="w-8 h-8 text-red-500" />
      case 'authorized':
      case 'pending':
        return <Clock className="w-8 h-8 text-yellow-500" />
      default:
        return <AlertTriangle className="w-8 h-8 text-gray-500" />
    }
  }

  const getStatusColor = () => {
    switch (status.toLowerCase()) {
      case 'success':
      case 'captured':
        return 'text-green-500'
      case 'failed':
        return 'text-red-500'
      case 'authorized':
      case 'pending':
        return 'text-yellow-500'
      default:
        return 'text-gray-500'
    }
  }

  return (
    <div className="bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl p-6 border-4 border-slate-300 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b-2 border-slate-300">
        <div className="flex items-center">
          <div className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold text-lg">
            Razorpay
          </div>
        </div>
        <div className="text-slate-600 text-sm font-medium">
          Payment Receipt
        </div>
      </div>

      {/* Amount */}
      <div className="text-center mb-6">
        <div className="text-slate-600 text-sm mb-1">Amount Paid</div>
        <div className="text-4xl font-bold text-slate-800">
          ₹{amount.toLocaleString()}
        </div>
        <div className="text-slate-500 text-sm">INR</div>
      </div>

      {/* Status */}
      <div className="flex items-center justify-center mb-6">
        <div className="flex items-center bg-white rounded-full px-6 py-3 shadow-md">
          {getStatusIcon()}
          <span className={`ml-3 font-bold text-lg ${getStatusColor()}`}>
            {status.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Details */}
      <div className="space-y-3 mb-6">
        <div className="flex justify-between items-center bg-white rounded-lg p-3">
          <span className="text-slate-600 text-sm">Transaction ID</span>
          <span className="text-slate-800 font-mono font-medium">{transactionId}</span>
        </div>
        <div className="flex justify-between items-center bg-white rounded-lg p-3">
          <span className="text-slate-600 text-sm">Date</span>
          <span className="text-slate-800 font-medium">{date}</span>
        </div>
        <div className="flex justify-between items-center bg-white rounded-lg p-3">
          <span className="text-slate-600 text-sm">Payment Method</span>
          <span className="text-slate-800 font-medium">UPI</span>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-slate-500 text-xs pt-4 border-t-2 border-slate-300">
        This is a simulated payment screenshot for demo purposes
      </div>
    </div>
  )
}

export default DemoScreenshot