import { Shield, Zap, BarChart3, Target, Package, Upload, Key } from 'lucide-react'

interface HomeProps {
  onNavigate: (view: string) => void
}

function Home({ onNavigate }: HomeProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-6">
            <div className="bg-blue-500/20 p-4 rounded-full mr-4">
              <Shield className="w-12 h-12 text-blue-400" />
            </div>
            <h1 className="text-5xl font-bold text-white">FulfillSafe</h1>
          </div>
          <p className="text-3xl text-blue-200 mb-4 font-semibold">Verify before you fulfill.</p>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Verify customer payment claims against the actual transaction before releasing an order.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div 
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 hover:bg-white/15 transition-all cursor-pointer group hover:scale-105 transform duration-200"
            onClick={() => onNavigate('verification')}
          >
            <div className="flex items-center mb-4">
              <div className="bg-blue-500/20 p-3 rounded-lg mr-4 group-hover:bg-blue-500/30 transition-colors">
                <Upload className="w-8 h-8 text-blue-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">Verify Payment Screenshot</h2>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Upload a customer's payment screenshot and verify it against your Razorpay account
            </p>
          </div>

          <div 
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 hover:bg-white/15 transition-all cursor-pointer group hover:scale-105 transform duration-200"
            onClick={() => onNavigate('config')}
          >
            <div className="flex items-center mb-4">
              <div className="bg-purple-500/20 p-3 rounded-lg mr-4 group-hover:bg-purple-500/30 transition-colors">
                <Key className="w-8 h-8 text-purple-400" />
              </div>
              <h2 className="text-2xl font-semibold text-white">Configure Razorpay</h2>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Connect your Razorpay Test Mode account for real payment verification
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          <div 
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all cursor-pointer group hover:scale-105 transform duration-200"
            onClick={() => onNavigate('demo')}
          >
            <div className="flex items-center mb-3">
              <div className="bg-yellow-500/20 p-3 rounded-lg mr-4 group-hover:bg-yellow-500/30 transition-colors">
                <Zap className="w-8 h-8 text-yellow-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Try Demo</h2>
            </div>
            <p className="text-slate-300 text-sm">
              Test with demo cases
            </p>
          </div>

          <div 
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all cursor-pointer group hover:scale-105 transform duration-200"
            onClick={() => onNavigate('orders')}
          >
            <div className="flex items-center mb-3">
              <div className="bg-cyan-500/20 p-3 rounded-lg mr-4 group-hover:bg-cyan-500/30 transition-colors">
                <Package className="w-8 h-8 text-cyan-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Orders</h2>
            </div>
            <p className="text-slate-300 text-sm">
              Manage orders (optional)
            </p>
          </div>

          <div 
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all cursor-pointer group hover:scale-105 transform duration-200"
            onClick={() => onNavigate('dashboard')}
          >
            <div className="flex items-center mb-3">
              <div className="bg-green-500/20 p-3 rounded-lg mr-4 group-hover:bg-green-500/30 transition-colors">
                <BarChart3 className="w-8 h-8 text-green-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Dashboard</h2>
            </div>
            <p className="text-slate-300 text-sm">
              View metrics
            </p>
          </div>

          <div 
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all cursor-pointer group hover:scale-105 transform duration-200"
            onClick={() => onNavigate('evaluation')}
          >
            <div className="flex items-center mb-3">
              <div className="bg-pink-500/20 p-3 rounded-lg mr-4 group-hover:bg-pink-500/30 transition-colors">
                <Target className="w-8 h-8 text-pink-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Evaluation</h2>
            </div>
            <p className="text-slate-300 text-sm">
              AI metrics
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home
