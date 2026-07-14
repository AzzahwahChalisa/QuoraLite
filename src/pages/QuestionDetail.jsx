import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import VoteButton from '../components/VoteButton'
import { Calendar, Tag, MessageSquare, Image as ImageIcon, X, ArrowLeft, Send } from 'lucide-react'

export default function QuestionDetail() {
  const { id: questionId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  // State
  const [question, setQuestion] = useState(null)
  const [answers, setAnswers] = useState([])
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)

  // Reply state
  const [replyContent, setReplyContent] = useState('')
  const [replyFile, setReplyFile] = useState(null)
  const [replyPreview, setReplyPreview] = useState(null)
  const [replyLoading, setReplyLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const fetchQuestionAndAnswers = async () => {
    try {
      // 1. Fetch question details
      const { data: qData, error: qError } = await supabase
        .from('detailed_questions')
        .select('*')
        .eq('id', questionId)
        .maybeSingle()

      if (qError) throw qError
      if (!qData) {
        setQuestion(null)
        setLoading(false)
        return
      }
      setQuestion(qData)

      // 2. Fetch tags for this question
      const { data: tagData, error: tagError } = await supabase
        .from('question_tags')
        .select('tags(name)')
        .eq('question_id', questionId)
      
      if (!tagError && tagData) {
        setTags(tagData.map((item) => item.tags?.name).filter(Boolean))
      }

      // 3. Fetch answers for this question
      const { data: aData, error: aError } = await supabase
        .from('detailed_answers')
        .select('*')
        .eq('question_id', questionId)
        .order('score', { ascending: false })
        .order('created_at', { ascending: true })

      if (aError) throw aError
      setAnswers(aData || [])
    } catch (err) {
      console.error('Error fetching question details:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuestionAndAnswers()
  }, [questionId])

  // Realtime subscription for new answers
  useEffect(() => {
    const channel = supabase
      .channel(`realtime-answers-${questionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'answers',
          filter: `question_id=eq.${questionId}`,
        },
        async (payload) => {
          const newAns = payload.new
          
          // Fetch the author's profile details to merge
          const { data: prof, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', newAns.user_id)
            .single()

          if (!error && prof) {
            const detailedAns = {
              ...newAns,
              username: prof.username,
              full_name: prof.full_name,
              avatar_url: prof.avatar_url,
              score: 0, // initially 0 votes
            }

            setAnswers((prev) => {
              if (prev.some((a) => a.id === detailedAns.id)) return prev
              const updated = [...prev, detailedAns]
              // Sort by score DESC, then by date ASC
              return updated.sort((a, b) => b.score - a.score)
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [questionId])

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Ukuran berkas gambar maksimal adalah 2MB!')
        return
      }
      setReplyFile(file)
      setReplyPreview(URL.createObjectURL(file))
    }
  }

  const handleRemoveFile = () => {
    setReplyFile(null)
    setReplyPreview(null)
  }

  const handlePostAnswer = async (e) => {
    e.preventDefault()
    if (!user) {
      alert('Anda harus masuk (login) terlebih dahulu untuk menjawab.')
      return
    }

    if (!replyContent.trim()) {
      setErrorMsg('Konten jawaban tidak boleh kosong!')
      return
    }

    setReplyLoading(true)
    setErrorMsg('')

    try {
      let uploadedImageUrl = null

      // Upload image to Storage (if any)
      if (replyFile) {
        const fileExt = replyFile.name.split('.').pop()
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`
        const filePath = `${user.id}/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('answer-images')
          .upload(filePath, replyFile)

        if (uploadError) throw uploadError

        const { data: { publicUrl } } = supabase.storage
          .from('answer-images')
          .getPublicUrl(filePath)

        uploadedImageUrl = publicUrl
      }

      // Insert answer
      const { error: insertError } = await supabase
        .from('answers')
        .insert({
          question_id: questionId,
          user_id: user.id,
          content: replyContent.trim(),
          image_url: uploadedImageUrl,
        })

      if (insertError) throw insertError

      // Clear form
      setReplyContent('')
      setReplyFile(null)
      setReplyPreview(null)
      
      // Force manual reload of answers in case Realtime delay occurs
      fetchQuestionAndAnswers()
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Gagal membagikan jawaban Anda.')
    } finally {
      setReplyLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-slate-500 text-sm font-semibold">Memuat detail diskusi...</p>
      </div>
    )
  }

  if (!question) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center bg-white border border-slate-200 rounded-3xl mt-8">
        <h3 className="text-lg font-bold text-slate-700">Diskusi Tidak Ditemukan</h3>
        <p className="text-slate-500 text-sm mt-1 mb-6">Pertanyaan ini mungkin sudah dihapus atau tautan tidak valid.</p>
        <Link to="/" className="bg-indigo-600 text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-indigo-700 transition">
          Kembali ke Beranda
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back Link */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1.5 text-slate-500 hover:text-indigo-600 text-sm font-semibold mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Beranda
      </button>

      {/* Main Question Post */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm flex gap-4 md:gap-6 mb-8 relative">
        <VoteButton targetType="question" targetId={question.id} initialScore={question.score} />

        <div className="flex-1 min-w-0">
          {/* Header Info */}
          <div className="flex items-center gap-2 mb-3">
            <img
              src={question.avatar_url}
              alt={question.username}
              className="w-8 h-8 rounded-full object-cover"
            />
            <div>
              <span className="text-sm font-bold text-slate-800 block leading-tight">
                {question.full_name || question.username}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                @{question.username} • {new Date(question.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>
          </div>

          {/* Question Title */}
          <h1 className="text-xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
            {question.title}
          </h1>

          {/* Description */}
          <div className="text-slate-700 text-sm md:text-base leading-relaxed whitespace-pre-wrap font-normal mb-6">
            {question.description}
          </div>

          {/* Support Image */}
          {question.image_url && (
            <div className="mb-6 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 max-h-96">
              <img
                src={question.image_url}
                alt={question.title}
                className="w-full h-full object-contain max-h-96"
              />
            </div>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 pt-4 border-t border-slate-100">
            {tags.map((tag) => (
              <Link
                key={tag}
                to={`/search?tag=${encodeURIComponent(tag)}`}
                className="inline-flex items-center gap-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 px-3 py-1 rounded-md text-xs font-semibold transition"
              >
                <Tag className="w-3.5 h-3.5" />
                {tag}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Answers Section */}
      <div className="mb-8">
        <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-indigo-600" />
          {answers.length} Jawaban
        </h2>

        {answers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-500 text-sm font-medium">
            Belum ada jawaban. Jadilah yang pertama memberikan solusi!
          </div>
        ) : (
          <div className="space-y-6">
            {answers.map((answer) => (
              <div
                key={answer.id}
                className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex gap-4 md:gap-6"
              >
                {/* Voting for Answer */}
                <VoteButton
                  targetType="answer"
                  targetId={answer.id}
                  initialScore={answer.score}
                />

                <div className="flex-1 min-w-0">
                  {/* Author Header */}
                  <div className="flex items-center gap-2 mb-3">
                    <img
                      src={answer.avatar_url}
                      alt={answer.username}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        {answer.full_name || answer.username}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        @{answer.username} • {new Date(answer.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Answer Content */}
                  <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-normal mb-4">
                    {answer.content}
                  </div>

                  {/* Answer Image Attachment (Optional) */}
                  {answer.image_url && (
                    <div className="mb-4 rounded-xl overflow-hidden border border-slate-100 bg-slate-50 max-h-72">
                      <img
                        src={answer.image_url}
                        alt="attachment"
                        className="w-full h-full object-contain max-h-72"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Answer Form Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
        <h3 className="font-bold text-slate-800 text-base md:text-lg mb-4">Jawaban Anda</h3>
        
        {errorMsg && (
          <div className="bg-red-50 text-red-600 text-xs font-semibold px-4 py-3 rounded-xl border border-red-100 mb-4">
            {errorMsg}
          </div>
        )}

        {user ? (
          <form onSubmit={handlePostAnswer} className="space-y-4">
            {/* Answer textarea */}
            <textarea
              required
              rows={5}
              placeholder="Tulis solusi, penjelasan, atau saran Anda secara rinci di sini..."
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all font-normal leading-relaxed resize-y"
            />

            {/* Answer Image Preview & Input */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1">
                {replyPreview ? (
                  <div className="relative inline-block rounded-xl border border-slate-200 overflow-hidden bg-slate-50 max-h-40">
                    <img
                      src={replyPreview}
                      alt="reply preview"
                      className="w-auto h-auto object-contain max-h-40"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="absolute top-2 right-2 bg-slate-900/70 hover:bg-slate-900 text-white p-1 rounded-full transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="relative inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2.5 rounded-xl cursor-pointer transition text-xs font-semibold">
                    <ImageIcon className="w-4 h-4" />
                    Lampirkan Gambar
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Submit btn */}
              <button
                type="submit"
                disabled={replyLoading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow shadow-indigo-100 hover:shadow-indigo-200 disabled:opacity-50 transition flex items-center gap-2 text-sm ml-auto"
              >
                {replyLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Mengirim...
                  </>
                ) : (
                  <>
                    Kirim Jawaban
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-500 text-sm font-medium mb-3">
              Anda harus masuk untuk membagikan jawaban Anda.
            </p>
            <Link
              to="/login"
              className="inline-flex bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-full text-xs font-semibold shadow-sm transition"
            >
              Masuk Sekarang
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
