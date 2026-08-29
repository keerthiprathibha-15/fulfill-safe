import { useState } from 'react'
import Home from './components/Home'
import Verification from './components/Verification'
import Dashboard from './components/Dashboard'
import Demo from './components/Demo'
import Evaluation from './components/Evaluation'
import OrderManager from './components/OrderManager'
import RazorpayConfig from './components/RazorpayConfig'

function App() {
  const [currentView, setCurrentView] = useState('home')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)

  const handleNavigate = (view: string) => {
    // Clear selected order when navigating to home, dashboard, evaluation, demo, or config
    if (['home', 'dashboard', 'evaluation', 'demo', 'config'].includes(view)) {
      setSelectedOrder(null)
    }
    setCurrentView(view)
  }

  const renderView = () => {
    switch (currentView) {
      case 'home':
        return <Home onNavigate={handleNavigate} />
      case 'verification':
        return <Verification onNavigate={handleNavigate} preselectedOrder={selectedOrder} />
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />
      case 'demo':
        return <Demo onNavigate={handleNavigate} />
      case 'evaluation':
        return <Evaluation onNavigate={handleNavigate} />
      case 'orders':
        return <OrderManager onNavigate={handleNavigate} onSelectOrder={setSelectedOrder} />
      case 'config':
        return <RazorpayConfig onNavigate={handleNavigate} />
      default:
        return <Home onNavigate={handleNavigate} />
    }
  }

  return (
    <div className="App">
      {renderView()}
    </div>
  )
}

export default App
