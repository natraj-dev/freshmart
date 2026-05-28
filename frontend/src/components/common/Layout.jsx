import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import ChatWidget from '../common/ChatWidget'
import { useAuth } from '../../context/AuthContext'

export default function Layout() {
  const { user } = useAuth()
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="bg-gray-800 text-gray-400 text-center py-4 text-sm mt-8">
        FreshMart – Fresh Groceries Free Delivery
      </footer>
      {user && <ChatWidget />}
    </div>
  )
}
