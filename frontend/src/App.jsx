import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useState, useEffect } from 'react'
import './App.css'

// Componentes principais
import Home from './components/Home'
import PublicPage from './components/PublicPage'
import Dashboard from './components/Dashboard'
import Inbox from './components/Inbox'
import Login from './components/Login'
import Register from './components/Register'
import AdminPanel from './components/AdminPanel'

// Context para autenticação
import { AuthProvider } from './contexts/AuthContext'

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/:slug" element={<PublicPage />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App
