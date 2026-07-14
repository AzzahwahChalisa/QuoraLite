import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { HelpCircle, Mail, Lock, User, AtSign, ArrowRight } from 'lucide-react'

export default function Auth() {
  const { signIn, signUp, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isRegister = location.pathname === '/register'

  // Form states
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    // If user is already logged in, redirect to home
    if (user) {
      navigate('/')
    }
  }, [user, navigate])

  // Clear messages when route changes
  useEffect(() => {
    setErrorMsg('')
    setSuccessMsg('')
  }, [location.pathname])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setLoading(true)

    try {
      if (isRegister) {
        // Validation checks
        if (!username || !fullName) {
          throw new Error('Semua field wajib diisi!')
        }
        if (username.length < 3) {
          throw new Error('Username minimal harus 3 karakter!')
        }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
          throw new Error('Username hanya boleh berisi huruf, angka, dan underscore!')
        }

        await signUp(email, password, username.toLowerCase().trim(), fullName.trim())
        setSuccessMsg('Pendaftaran berhasil! Silakan cek email Anda untuk verifikasi atau silakan masuk jika konfirmasi otomatis aktif.')
        // Clear inputs
        setEmail('')
        setPassword('')
        setUsername('')
        setFullName('')
      } else {
        await signIn(email, password)
        navigate('/')
      }
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Terjadi kesalahan sistem, silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white border border-slate-200 shadow-xl rounded-2xl w-full max-w-md p-8 relative overflow-hidden">
        {/* Background Accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-indigo-600 to-violet-600"></div>

        {/* Top Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-50 text-indigo-600 rounded-2xl mb-4">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">
            {isRegister ? 'Buat Akun QueryHub' : 'Masuk ke QueryHub'}
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            {isRegister
              ? 'Tanyakan pertanyaaanmu dan dapatkan jawaban terbaik'
              : 'Kembali berdiskusi dan temukan solusi baru'}
          </p>
        </div>

        {/* Alert Messages */}
        {errorMsg && (
          <div className="bg-red-50 text-red-600 text-xs font-semibold px-4 py-3 rounded-xl border border-red-100 mb-6">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-50 text-emerald-600 text-xs font-semibold px-4 py-3 rounded-xl border border-emerald-100 mb-6">
            {successMsg}
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Budi Setiawan"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all duration-200"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                </div>
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="budisetiawan"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all duration-200"
                  />
                  <AtSign className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                </div>
              </div>
            </>
          )}

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Alamat Email
            </label>
            <div className="relative">
              <input
                type="email"
                required
                placeholder="budi@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all duration-200"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all duration-200"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-indigo-200 hover:shadow-indigo-300 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-6 text-sm"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                {isRegister ? 'Daftar Sekarang' : 'Masuk'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Toggle link */}
        <div className="mt-8 text-center text-xs text-slate-500 font-medium">
          {isRegister ? (
            <p>
              Sudah memiliki akun?{' '}
              <Link to="/login" className="text-indigo-600 hover:underline">
                Masuk di sini
              </Link>
            </p>
          ) : (
            <p>
              Belum memiliki akun?{' '}
              <Link to="/register" className="text-indigo-600 hover:underline">
                Daftar di sini
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
