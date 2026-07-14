import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { HelpCircle, Image as ImageIcon, X, Tag as TagIcon, ArrowLeft } from 'lucide-react'

export default function AskQuestion() {
  const { user } = useAuth()
  const navigate = useNavigate()

  // Form states
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    // Redirect if guest
    if (!user) {
      navigate('/login')
    }
  }, [user, navigate])

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Ukuran berkas gambar maksimal adalah 2MB!')
        return
      }
      setImageFile(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const handleRemoveImage = () => {
    setImageFile(null)
    setImagePreview(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim() || !description.trim()) {
      setErrorMsg('Judul dan Deskripsi wajib diisi!')
      return
    }

    setLoading(true)
    setErrorMsg('')

    try {
      let uploadedImageUrl = null

      // 1. Upload image to Storage (if any)
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop()
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`
        const filePath = `${user.id}/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('question-images')
          .upload(filePath, imageFile)

        if (uploadError) throw uploadError

        const { data: { publicUrl } } = supabase.storage
          .from('question-images')
          .getPublicUrl(filePath)

        uploadedImageUrl = publicUrl
      }

      // 2. Insert question
      const { data: questionData, error: qError } = await supabase
        .from('questions')
        .insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          image_url: uploadedImageUrl,
        })
        .select()
        .single()

      if (qError) throw qError
      const questionId = questionData.id

      // 3. Process Tags
      if (tagsInput.trim()) {
        // Parse and clean tags
        const rawTags = tagsInput
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length > 0)
        
        // Remove duplicates
        const uniqueTags = [...new Set(rawTags)]

        if (uniqueTags.length > 0) {
          // Upsert all tags
          const tagsPayload = uniqueTags.map((name) => ({ name }))
          const { data: upsertedTags, error: tagUpsertError } = await supabase
            .from('tags')
            .upsert(tagsPayload, { onConflict: 'name' })
            .select()

          if (tagUpsertError) throw tagUpsertError

          // Link tags to this question
          const qTagsPayload = upsertedTags.map((t) => ({
            question_id: questionId,
            tag_id: t.id,
          }))

          const { error: linkError } = await supabase
            .from('question_tags')
            .insert(qTagsPayload)

          if (linkError) throw linkError
        }
      }

      // Redirect to detailed question view
      navigate(`/questions/${questionId}`)
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Gagal membagikan pertanyaan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm font-semibold mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali
      </button>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden">
        <div className="flex items-center gap-3 pb-6 border-b border-slate-100 mb-6">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 tracking-tight">
              Tulis Pertanyaan Baru
            </h1>
            <p className="text-slate-500 text-xs md:text-sm mt-0.5 font-normal">
              Bagikan detail kendalamu secara jelas untuk mempermudah developer lain membantu.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 text-xs font-semibold px-4 py-3 rounded-xl border border-red-100 mb-6">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Judul Pertanyaan
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Bagaimana cara handle subscribe Realtime di Supabase menggunakan React?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all font-medium"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Tulis judul singkat yang mewakili pokok masalah Anda secara spesifik.
            </span>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Deskripsi / Detail Masalah
            </label>
            <textarea
              required
              rows={8}
              placeholder="Jelaskan masalah Anda, sertakan error log, snippet code yang bermasalah, serta apa saja yang sudah Anda coba..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all font-normal leading-relaxed resize-y"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <TagIcon className="w-4 h-4 text-slate-400" />
              Tag (Dipisahkan koma)
            </label>
            <input
              type="text"
              placeholder="Contoh: react, supabase, javascript"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:outline-none text-sm transition-all font-normal"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Gunakan tag yang menggambarkan bahasa pemrograman, library, atau platform (max 5 tag).
            </span>
          </div>

          {/* Image Upload Option */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Gambar Pendukung (Opsional)
            </label>

            {imagePreview ? (
              <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50 max-h-72">
                <img
                  src={imagePreview}
                  alt="preview"
                  className="w-full h-full object-contain max-h-72"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-3 right-3 bg-slate-900/70 hover:bg-slate-900 text-white p-1.5 rounded-full transition"
                  title="Hapus gambar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:bg-slate-50 hover:border-slate-300 transition duration-200 relative cursor-pointer group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="p-3 bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 rounded-full transition">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-indigo-600 block">
                      Klik untuk unggah gambar
                    </span>
                    <span className="text-xs text-slate-400 mt-0.5 block">
                      PNG, JPG, JPEG (Max. 2MB)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 text-slate-600 hover:text-slate-800 text-sm font-semibold hover:bg-slate-100 rounded-xl transition"
            >
              Batalkan
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-indigo-100 hover:shadow-indigo-200 disabled:opacity-50 transition flex items-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Mengirimkan...
                </>
              ) : (
                'Kirim Pertanyaan'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
