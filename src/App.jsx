import { AppProvider } from './context/AppContext'
import Navbar from './components/Navbar'
import CartDrawer from './components/CartDrawer'
import AdminPanel from './components/AdminPanel'
import AuthModal from './components/AuthModal'
import Toast from './components/Toast'
import HomePage from './pages/HomePage'

function Shell() {
  return (
    <>
      <Navbar />
      <HomePage />
      <CartDrawer />
      <AdminPanel />
      <AuthModal />
      <Toast />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
