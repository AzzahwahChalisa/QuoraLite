import React, { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import VoteButton from '../components/VoteButton'
import { Search as SearchIcon, Tag, Calendar, MessageSquare, ArrowLeft } from 'lucide-react'

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const tagParam = searchParams.get('tag') || ''

  const [questions, setQuestions] = useState([])
  const [tagsMap, setTagsMap] = useState({})
  const [loading, setLoading] = useState(false)
  const [searchInput, setSearchInput] = useState(q)

  const performSearch = async () => {
    setLoading(true)
    try {
      let filteredQuestions = []
      
      if (tagParam) {
        // Search by Tag
        // 1. Get tag details
        const { data: tagData, error: tagErr } = await supabase
          .from('tags')
          .select('id')
          .eq('name', tagParam.toLowerCase().trim())
          .maybeSingle()

        if (!tagErr && tagData) {
          // 2. Get question_ids linked to this tag
          const { data: qtData, error: qtErr } = await supabase
            .from('question_tags')
            .select('question_id')
            .eq('tag_id', tagData.id)

          if (!qtErr && qtData && qtData.length > 0) {
            const questionIds = qtData.map((item) => item.question_id)
            
            // 3. Fetch full question info
            const { data: qData, error: qErr } = await supabase
              .from('detailed_questions')
              .select('*')
              .in('id', questionIds)
              .order('created_at', { ascending: false })

            if (!qErr) {
              filteredQuestions = qData || []
            }
          }
        }
      } else if (q) {
        // Search by Keyword
        const { data: qData, error: qErr } = await supabase
          .from('detailed_questions')
          .select('*')
          .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
          .order('created_at', { ascending: false })

        if (!qErr) {
          filteredQuestions = qData || []
        }
      } else {
        // Default: Fetch latest questions
        const { data: qData, error: qErr } = await supabase
          .from('detailed_questions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20)

        if (!qErr) {
          filteredQuestions = qData || []
        }
      }

      // Fetch tags for all retrieved questions
      if (filteredQuestions.length > 0) {
        const questionIds = filteredQuestions.map((q) => q.id)
        const { data: qTagsData, error: tError } = await supabase
          .from('question_tags')
          .select('question_id, tags(name)')
          .in('question_id', questionIds)

        if (!tError && qTagsData) {
          const tempTagsMap = {}
          qTagsData.forEach((item) => {
            if (!tempTagsMap[item.question_id]) {
              tempTagsMap[item.question_id] = []
            }
            if (item.tags?.name) {
              tempTagsMap[item.question_id].push(item.tags.name)
            }
          })
          setTagsMap(tempTagsMap)
        }
      }

      setQuestions(filteredQuestions)
    } catch (err) {
      console.error('Pencarian gagal:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    performSearch()
  }, [q, tagParam])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setSearchParams({ q: searchInput.trim() })
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Search Input Area */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm mb-8">
        <form onSubmit={handleSearchSubmit} className="flex gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Ketik kata kunci pencarian..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all font-medium"
            />
            <SearchIcon className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
          </div>
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-2xl shadow shadow-indigo-100 hover:shadow-indigo-200 transition text-sm shrink-0"
          >
            Cari
          </button>
        </form>
        
        {tagParam && (
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Menyaring berdasarkan tag:</span>
            <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-semibold border border-indigo-100">
              <Tag className="w-3 h-3" />
              #{tagParam}
            </span>
            <button
              onClick={() => setSearchParams({})}
              className="text-xs text-slate-400 hover:text-red-500 transition font-medium"
            >
              Hapus saringan
            </button>
          </div>
        )}
      </div>

      {/* Results Header */}
      <h2 className="text-lg font-bold text-slate-800 mb-6">
        {loading
          ? 'Sedang mencari...'
          : tagParam
          ? `Menampilkan hasil untuk tag "#${tagParam}" (${questions.length})`
          : q
          ? `Menampilkan hasil pencarian untuk "${q}" (${questions.length})`
          : `Pertanyaan Terbaru (${questions.length})`}
      </h2>

      {/* Results Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white border border-slate-100 rounded-2xl p-6 animate-pulse">
              <div className="h-4 bg-slate-100 rounded w-1/4 mb-3"></div>
              <div className="h-6 bg-slate-100 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-slate-100 rounded w-5/6"></div>
            </div>
          ))}
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center">
          <SearchIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">Pencarian Tidak Ditemukan</h3>
          <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
            Kami tidak menemukan hasil untuk kueri Anda. Coba periksa ejaan atau gunakan tag lain.
          </p>
          <button
            onClick={() => {
              setSearchParams({})
              setSearchInput('')
            }}
            className="mt-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-semibold px-4 py-2 rounded-full text-xs transition"
          >
            Lihat Semua Pertanyaan
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((question) => (
            <div
              key={question.id}
              className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 md:p-6 shadow-sm hover:shadow transition-all flex gap-4 md:gap-6"
            >
              <VoteButton
                targetType="question"
                targetId={question.id}
                initialScore={question.score}
              />

              <div className="flex-1 min-w-0">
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

                <Link to={`/questions/${question.id}`} className="group block">
                  <h2 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition line-clamp-2 leading-snug">
                    {question.title}
                  </h2>
                  <p className="text-slate-600 text-sm mt-1.5 mb-3 line-clamp-2 font-normal leading-relaxed">
                    {question.description}
                  </p>
                </Link>

                {question.image_url && (
                  <div className="mb-3 max-h-40 rounded-lg overflow-hidden border border-slate-100 bg-slate-50">
                    <img
                      src={question.image_url}
                      alt="preview"
                      className="object-cover w-full h-full max-h-40"
                    />
                  </div>
                )}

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
                    )) || <span className="text-xs text-slate-400 font-normal">Tidak ada tag</span>}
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
  )
}
