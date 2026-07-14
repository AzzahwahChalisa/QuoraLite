import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { User, MessageSquare, HelpCircle, Award, Calendar } from 'lucide-react'

export default function Profile() {
  const { id: userId } = useParams()
  const { user: currentUser } = useAuth()
  const isOwnProfile = currentUser?.id === userId

  // Profile data state
  const [profileData, setProfileData] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState([])
  const [totalScore, setTotalScore] = useState(0)
  
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('questions') // 'questions' or 'answers'

  const fetchProfileAndPosts = async () => {
    setLoading(true)
    try {
      // 1. Fetch Profile Info
      const { data: prof, error: pError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (pError) throw pError
      if (!prof) {
        setProfileData(null)
        setLoading(false)
        return
      }
      setProfileData(prof)

      // 2. Fetch User's Questions
      const { data: qData, error: qError } = await supabase
        .from('detailed_questions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (qError) throw qError
      setQuestions(qData || [])

      // 3. Fetch User's Answers
      // We will join detailed_answers view to show details of questions they replied to
      const { data: aData, error: aError } = await supabase
        .from('detailed_answers')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (aError) throw aError
      setAnswers(aData || [])

      // 4. Calculate total score earned (Sum of scores on their questions & answers)
      const qScoreSum = qData?.reduce((acc, item) => acc + (item.score || 0), 0) || 0
      const aScoreSum = aData?.reduce((acc, item) => acc + (item.score || 0), 0) || 0
      setTotalScore(qScoreSum + aScoreSum)
    } catch (err) {
      console.error('Error fetching profile details:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfileAndPosts()
  }, [userId])

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-slate-500 text-sm font-semibold">Memuat profil...</p>
      </div>
    )
  }

  if (!profileData) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center bg-white border border-slate-200 rounded-3xl mt-8">
        <h3 className="text-lg font-bold text-slate-700">Profil Tidak Ditemukan</h3>
        <p className="text-slate-500 text-sm mt-1 mb-6">User ini mungkin tidak terdaftar atau telah dinonaktifkan.</p>
        <Link to="/" className="bg-indigo-600 text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-indigo-700 transition">
          Kembali ke Beranda
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile Info Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-6 mb-8 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-2xl -mr-10 -mt-10"></div>
        
        {/* Avatar */}
        <div className="relative shrink-0">
          <img
            src={profileData.avatar_url}
            alt={profileData.username}
            className="w-24 h-24 rounded-full border-4 border-slate-50 shadow-md object-cover bg-slate-100"
          />
        </div>

        {/* Details */}
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight leading-snug">
            {profileData.full_name || 'QueryHub User'}
          </h1>
          <span className="text-slate-500 text-sm font-medium block mt-0.5">
            @{profileData.username}
          </span>
          
          <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-slate-400 mt-3 font-semibold">
            <Calendar className="w-3.5 h-3.5" />
            Terdaftar sejak {new Date(profileData.created_at).toLocaleDateString('id-ID', {
              month: 'long',
              year: 'numeric',
            })}
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 gap-4 mt-6 max-w-sm mx-auto md:mx-0">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-center">
              <Award className="w-5 h-5 text-amber-500 mx-auto mb-1" />
              <span className="text-sm font-extrabold text-slate-700 block leading-tight">{totalScore}</span>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Reputasi</span>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-center">
              <HelpCircle className="w-5 h-5 text-indigo-600 mx-auto mb-1" />
              <span className="text-sm font-extrabold text-slate-700 block leading-tight">{questions.length}</span>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Tanya</span>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-center">
              <MessageSquare className="w-5 h-5 text-violet-600 mx-auto mb-1" />
              <span className="text-sm font-extrabold text-slate-700 block leading-tight">{answers.length}</span>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Jawab</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 mb-6">
        <button
          onClick={() => setActiveTab('questions')}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 font-bold text-sm transition ${
            activeTab === 'questions'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Pertanyaan ({questions.length})
        </button>
        <button
          onClick={() => setActiveTab('answers')}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 font-bold text-sm transition ${
            activeTab === 'answers'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Jawaban ({answers.length})
        </button>
      </div>

      {/* Feed Area */}
      {activeTab === 'questions' ? (
        questions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500 text-sm font-medium">
            {isOwnProfile
              ? 'Anda belum menulis pertanyaan apa pun.'
              : 'User ini belum menulis pertanyaan apa pun.'}
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((question) => (
              <div
                key={question.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 shadow-sm hover:shadow transition"
              >
                <div className="flex justify-between items-start gap-4 mb-2">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                    <Calendar className="w-3 h-3" />
                    {new Date(question.created_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                    question.score >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                  }`}>
                    {question.score > 0 ? `+${question.score}` : question.score} vote
                  </span>
                </div>
                
                <Link to={`/questions/${question.id}`} className="group block">
                  <h3 className="text-base font-bold text-slate-800 group-hover:text-indigo-600 transition leading-snug">
                    {question.title}
                  </h3>
                  <p className="text-slate-600 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                    {question.description}
                  </p>
                </Link>
              </div>
            ))}
          </div>
        )
      ) : answers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-500 text-sm font-medium">
          {isOwnProfile
            ? 'Anda belum menjawab pertanyaan apa pun.'
            : 'User ini belum menjawab pertanyaan apa pun.'}
        </div>
      ) : (
        <div className="space-y-4">
          {answers.map((answer) => (
            <div
              key={answer.id}
              className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 shadow-sm hover:shadow transition"
            >
              <div className="flex justify-between items-start gap-4 mb-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <Calendar className="w-3 h-3" />
                  {new Date(answer.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  answer.score >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                }`}>
                  {answer.score > 0 ? `+${answer.score}` : answer.score} vote
                </span>
              </div>

              <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-normal mb-3">
                {answer.content}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/questions/${answer.question_id}`}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold transition flex items-center gap-1"
                >
                  Lihat Diskusi Lengkap
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
