import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import VoteButton from '../components/VoteButton'
import { MessageSquare, Calendar, Tag, ChevronRight, TrendingUp, Clock } from 'lucide-react'

export default function Home() {
  const { user } = useAuth()
  const [questions, setQuestions] = useState([])
  const [tagsMap, setTagsMap] = useState({})
  const [popularTags, setPopularTags] = useState([])
  const [activeTab, setActiveTab] = useState('latest') // 'latest' or 'trending'
  const [loading, setLoading] = useState(true)

  const fetchQuestionsAndTags = async (tab) => {
    setLoading(true)
    try {
      // 1. Fetch questions from detailed_questions view
      let query = supabase.from('detailed_questions').select('*')
      
      if (tab === 'latest') {
        query = query.order('created_at', { ascending: false })
      } else {
        query = query.order('score', { ascending: false }).order('created_at', { ascending: false })
      }

      const { data: questionsData, error: qError } = await query
      if (qError) throw qError

      // 2. Fetch all question tags
      const { data: qTagsData, error: tError } = await supabase
        .from('question_tags')
        .select('question_id, tags(name)')
      
      if (tError) throw tError

      // Group tags by question_id
      const tempTagsMap = {}
      qTagsData?.forEach((item) => {
        if (!tempTagsMap[item.question_id]) {
          tempTagsMap[item.question_id] = []
        }
        if (item.tags?.name) {
          tempTagsMap[item.question_id].push(item.tags.name)
        }
      })

      setQuestions(questionsData || [])
      setTagsMap(tempTagsMap)
    } catch (err) {
      console.error('Error fetching homepage data:', err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchPopularTags = async () => {
    try {
      const { data, error } = await supabase
        .from('tags')
        .select('*')
        .limit(10)
      if (!error && data) {
        setPopularTags(data)
      }
    } catch (err) {
      console.error('Error fetching popular tags:', err)
    }
  }

  useEffect(() => {
    fetchQuestionsAndTags(activeTab)
  }, [activeTab])

  useEffect(() => {
    fetchPopularTags()
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 rounded-3xl p-8 md:p-12 text-white mb-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -ml-20 -mb-20"></div>
        
        <div className="relative z-10 max-w-2xl">
          <span className="bg-indigo-500/30 text-indigo-100 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
            Komunitas Diskusi & Solusi
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mt-4 leading-tight">
            Temukan Jawaban Atas Pertanyaan Teknismu
          </h1>
          <p className="text-indigo-100 text-base md:text-lg mt-4 font-normal">
            QueryHub adalah tempat bertukar pengetahuan, membagikan keahlian, dan memecahkan tantangan pemrograman bersama developer lainnya.
          </p>
          {user ? (
            <Link
              to="/questions/new"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-indigo-600 font-semibold px-6 py-3 rounded-full mt-6 transition shadow"
            >
              Tanyakan Sekarang
              <ChevronRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-indigo-600 font-semibold px-6 py-3 rounded-full mt-6 transition shadow"
            >
              Bergabung Sekarang
              <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Feed */}
        <div className="lg:col-span-3">
          {/* Feed Switch Tabs */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('latest')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                  activeTab === 'latest'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Clock className="w-4 h-4" />
                Terbaru
              </button>
              <button
                onClick={() => setActiveTab('trending')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                  activeTab === 'trending'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                Trending
              </button>
            </div>
            
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              Menampilkan {questions.length} pertanyaan
            </span>
          </div>

          {/* Questions Feed */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-slate-100 rounded-2xl p-6 animate-pulse">
                  <div className="flex gap-4">
                    <div className="w-12 h-16 bg-slate-100 rounded-lg"></div>
                    <div className="flex-1 space-y-3">
                      <div className="h-4 bg-slate-100 rounded w-1/4"></div>
                      <div className="h-6 bg-slate-100 rounded w-3/4"></div>
                      <div className="h-4 bg-slate-100 rounded w-5/6"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : questions.length === 0 ? (
            <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl shadow-sm">
              <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-700">Belum Ada Pertanyaan</h3>
              <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
                Jadilah orang pertama yang menanyakan sesuatu di QueryHub!
              </p>
              {user && (
                <Link
                  to="/questions/new"
                  className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-full mt-4 text-sm font-medium transition"
                >
                  Tulis Pertanyaan
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((question) => (
                <div
                  key={question.id}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 md:p-6 shadow-sm hover:shadow transition-all duration-200 flex gap-4 md:gap-6"
                >
                  {/* Voting Area */}
                  <VoteButton
                    targetType="question"
                    targetId={question.id}
                    initialScore={question.score}
                  />

                  {/* Content Area */}
                  <div className="flex-1 min-w-0">
                    {/* User Info */}
                    <div className="flex items-center gap-2 mb-2">
                      <img
                        src={question.avatar_url}
                        alt={question.username}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                      <span className="text-xs font-semibold text-slate-700">
                        {question.full_name || question.username}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                        <Calendar className="w-3 h-3" />
                        {new Date(question.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>

                    {/* Question Title & Description */}
                    <Link to={`/questions/${question.id}`} className="group block">
                      <h2 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition line-clamp-2 leading-snug">
                        {question.title}
                      </h2>
                      <p className="text-slate-600 text-sm mt-1.5 mb-3 line-clamp-2 font-normal leading-relaxed">
                        {question.description}
                      </p>
                    </Link>

                    {/* Image Preview (Optional) */}
                    {question.image_url && (
                      <div className="mb-3 max-h-40 rounded-lg overflow-hidden border border-slate-100 bg-slate-50">
                        <img
                          src={question.image_url}
                          alt="support info"
                          className="object-cover w-full h-full max-h-40 hover:scale-[1.02] transition duration-200"
                        />
                      </div>
                    )}

                    {/* Footer Info (Tags, Comments Count) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        {tagsMap[question.id]?.map((tag) => (
                          <Link
                            key={tag}
                            to={`/search?tag=${encodeURIComponent(tag)}`}
                            className="inline-flex items-center gap-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 px-2.5 py-1 rounded-md text-xs font-medium transition"
                          >
                            <Tag className="w-3 h-3" />
                            {tag}
                          </Link>
                        )) || (
                          <span className="text-xs text-slate-400 font-normal">Tidak ada tag</span>
                        )}
                      </div>

                      <Link
                        to={`/questions/${question.id}`}
                        className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Lihat Jawaban
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* Rules Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-slate-800 text-base mb-3">Aturan Komunitas</h3>
            <ul className="text-xs text-slate-600 space-y-2.5 list-disc pl-4 font-normal leading-relaxed">
              <li>Berperilaku sopan dan saling menghormati.</li>
              <li>Pastikan pertanyaan jelas dan deskriptif.</li>
              <li>Gunakan tag yang relevan dengan topik Anda.</li>
              <li>Jangan melakukan spamming atau memposting konten SARA.</li>
            </ul>
          </div>

          {/* Popular Tags */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-slate-800 text-base mb-3">Topik Terpopuler</h3>
            {popularTags.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada tag yang tersedia</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {popularTags.map((tag) => (
                  <Link
                    key={tag.id}
                    to={`/search?tag=${encodeURIComponent(tag.name)}`}
                    className="bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
