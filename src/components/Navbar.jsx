import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { HelpCircle, LogOut, Plus, Search, User } from 'lucide-react'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 transition">
          <HelpCircle className="w-8 h-8 stroke-[2.5]" />
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            QueryHub
          </span>
        </Link>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative hidden md:block">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari pertanyaan, topik, atau tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100 hover:bg-slate-200/70 focus:bg-white text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2 rounded-full border border-transparent focus:border-indigo-500 focus:outline-none transition-all duration-200 text-sm"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          </div>
        </form>

        {/* Navigation Action Buttons */}
        <div className="flex items-center gap-4">
          <Link to="/search" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition md:hidden">
            <Search className="w-5 h-5" />
          </Link>
          
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition">
            Beranda
          </Link>

          {user ? (
            <div className="flex items-center gap-3 md:gap-4">
              <Link
                to="/questions/new"
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-full text-sm font-medium shadow-sm hover:shadow transition"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Tanya</span>
              </Link>

              <Link
                to={`/profile/${user.id}`}
                className="flex items-center gap-2 group"
                title="Profil Saya"
              >
                <img
                  src={profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`}
                  alt="avatar"
                  className="w-8 h-8 rounded-full border border-indigo-200 group-hover:border-indigo-500 transition object-cover"
                />
                <span className="text-sm font-medium text-slate-700 group-hover:text-indigo-600 transition hidden md:inline">
                  @{profile?.username || 'user'}
                </span>
              </Link>

              <button
                onClick={signOut}
                className="p-2 text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-full transition"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-sm font-medium text-slate-700 hover:text-indigo-600 px-3 py-2 rounded-lg transition"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-full text-sm font-medium shadow-sm hover:shadow transition"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
