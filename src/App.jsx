import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Auth from './pages/Auth'
import AskQuestion from './pages/AskQuestion'
import QuestionDetail from './pages/QuestionDetail'
import Search from './pages/Search'
import Profile from './pages/Profile'

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-slate-50 flex flex-col">
          {/* Global Header */}
          <Navbar />

          {/* Main App Content */}
          <main className="flex-1">
            <Routes>
              {/* Home Page */}
              <Route path="/" element={<Home />} />

              {/* Authentication Routes */}
              <Route path="/login" element={<Auth />} />
              <Route path="/register" element={<Auth />} />

              {/* Questions */}
              <Route path="/questions/new" element={<AskQuestion />} />
              <Route path="/questions/:id" element={<QuestionDetail />} />

              {/* Search & Filtering */}
              <Route path="/search" element={<Search />} />

              {/* Profiles */}
              <Route path="/profile/:id" element={<Profile />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App
