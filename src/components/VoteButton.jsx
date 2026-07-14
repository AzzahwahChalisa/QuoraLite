import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { ChevronDown, ChevronUp } from 'lucide-react'

export default function VoteButton({ targetType, targetId, initialScore = 0 }) {
  const { user } = useAuth()
  const [score, setScore] = useState(initialScore)
  const [myVote, setMyVote] = useState(0) // 1 = upvote, -1 = downvote, 0 = no vote
  const [loading, setLoading] = useState(false)

  // Fetch initial vote state of the current user
  useEffect(() => {
    setScore(initialScore)
    
    if (user) {
      const fetchMyVote = async () => {
        const { data, error } = await supabase
          .from('votes')
          .select('vote_value')
          .eq('target_type', targetType)
          .eq('target_id', targetId)
          .eq('user_id', user.id)
          .maybeSingle()

        if (!error && data) {
          setMyVote(data.vote_value)
        }
      }
      fetchMyVote()
    } else {
      setMyVote(0)
    }
  }, [targetId, targetType, user, initialScore])

  // Listen to realtime vote changes for this target
  useEffect(() => {
    const channel = supabase
      .channel(`realtime-votes-${targetId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'votes',
          filter: `target_id=eq.${targetId}`,
        },
        async (payload) => {
          // Re-fetch scores from the respective score view
          const viewName = targetType === 'question' ? 'question_scores' : 'answer_scores'
          const filterCol = targetType === 'question' ? 'question_id' : 'answer_id'
          
          const { data, error } = await supabase
            .from(viewName)
            .select('score')
            .eq(filterCol, targetId)
            .maybeSingle()

          if (!error && data) {
            setScore(data.score)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [targetId, targetType])

  const handleVote = async (value) => {
    if (!user) {
      alert('Anda harus masuk (login) terlebih dahulu untuk memberikan suara.')
      return
    }

    if (loading) return
    setLoading(true)

    const prevVote = myVote
    let newVote = 0
    let scoreDiff = 0

    if (prevVote === value) {
      // Toggle off (undo vote)
      newVote = 0
      scoreDiff = -value
    } else {
      // Vote or change vote
      newVote = value
      scoreDiff = value - prevVote
    }

    // Optimistic update
    setMyVote(newVote)
    setScore(prev => prev + scoreDiff)

    try {
      if (newVote === 0) {
        // Delete vote
        const { error } = await supabase
          .from('votes')
          .delete()
          .eq('target_type', targetType)
          .eq('target_id', targetId)
          .eq('user_id', user.id)

        if (error) throw error
      } else {
        // Upsert vote
        const { error } = await supabase
          .from('votes')
          .upsert(
            {
              target_type: targetType,
              target_id: targetId,
              user_id: user.id,
              vote_value: newVote,
            },
            { onConflict: 'target_type,target_id,user_id' }
          )

        if (error) throw error
      }
    } catch (err) {
      console.error('Gagal memproses vote:', err)
      // Rollback on failure
      setMyVote(prevVote)
      setScore(prev => prev - scoreDiff)
      alert('Ada kesalahan saat mengirimkan suara Anda.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center bg-slate-50 border border-slate-200 rounded-lg p-1.5 w-11 shadow-sm shrink-0">
      <button
        onClick={() => handleVote(1)}
        className={`p-1 rounded hover:bg-slate-200 transition ${
          myVote === 1 ? 'text-emerald-600 bg-emerald-50' : 'text-slate-500'
        }`}
        aria-label="Upvote"
      >
        <ChevronUp className="w-6 h-6 stroke-[2.5]" />
      </button>

      <span className={`text-sm font-bold my-1 ${
        score > 0 ? 'text-emerald-600' : score < 0 ? 'text-red-500' : 'text-slate-600'
      }`}>
        {score}
      </span>

      <button
        onClick={() => handleVote(-1)}
        className={`p-1 rounded hover:bg-slate-200 transition ${
          myVote === -1 ? 'text-red-500 bg-red-50' : 'text-slate-500'
        }`}
        aria-label="Downvote"
      >
        <ChevronDown className="w-6 h-6 stroke-[2.5]" />
      </button>
    </div>
  )
}
