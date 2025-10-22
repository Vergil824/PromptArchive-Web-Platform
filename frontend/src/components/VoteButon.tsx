// frontend/src/components/ui/vote-buttons.tsx
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { ArrowBigDown, ArrowBigUp } from 'lucide-react'
import { useState } from 'react'

type Vote = -1 | 0 | 1

type Props = {
  postId: number
  initialScore?: number
  initialUserVote?: Vote
  className?: string
  onChange?: (v: { score: number; userVote: Vote }) => void
  disabled?: boolean
}

export function VoteButtons({
  postId,
  initialScore = 0,
  initialUserVote = 0,
  className,
  onChange,
  disabled = false,
}: Props) {
  const [score, setScore] = useState(initialScore)
  const [userVote, setUserVote] = useState<Vote>(initialUserVote)
  const [loading, setLoading] = useState(false)

  const apply = (next: Vote) => {
    const nextScore = score - userVote + next
    setScore(nextScore)
    setUserVote(next)
    onChange?.({ score: nextScore, userVote: next })
  }

  const revert = (prevVote: Vote, prevScore: number) => {
    setUserVote(prevVote)
    setScore(prevScore)
  }

  const handleUp = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (loading || disabled) return
    const prevVote = userVote
    const prevScore = score
    const nextVote: Vote = prevVote === 1 ? 0 : 1
    apply(nextVote)
    setLoading(true)
    try {
      if (nextVote === 1) {
        await api.post(`/post/${postId}/upvote`)
      } else {
        await api.delete(`/post/${postId}/upvote`)
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        // Unauthorised
      }
      revert(prevVote, prevScore)
    } finally {
      setLoading(false)
    }
  }

  const handleDown = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (loading || disabled) return
    const prevVote = userVote
    const prevScore = score
    const nextVote: Vote = prevVote === -1 ? 0 : -1
    apply(nextVote)
    setLoading(true)
    try {
      if (nextVote === -1) {
        await api.post(`/post/${postId}/downvote`)
      } else {
        await api.delete(`/post/${postId}/downvote`)
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        // Unauthorised
      }
      revert(prevVote, prevScore)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 bg-background text-sm',
        className
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          'w-7 h-5 rounded-full hover:bg-secondary transition-all duration-200 ease-in-out hover:scale-125',
          userVote === 1 && 'text-neutral-950'
        )}
        aria-label="Upvote"
        onClick={handleUp}
        disabled={loading || disabled}
      >
        <ArrowBigUp
          className={cn('w-5 h-5', userVote === 1 && 'fill-current')}
          fill={userVote === 1 ? 'currentColor' : 'none'}
          stroke={userVote === 1 ? 'currentColor' : 'currentColor'}
        />
      </Button>
      <span className="text-sm font-medium text-neutral-950">{score}</span>
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          'w-7 h-5 rounded-full hover:bg-secondary transition-all duration-200 ease-in-out hover:scale-125',
          userVote === -1 && 'text-neutral-950'
        )}
        aria-label="Downvote"
        onClick={handleDown}
        disabled={loading || disabled}
      >
        <ArrowBigDown
          className={cn('w-5 h-5', userVote === -1 && 'fill-current')}
          fill={userVote === -1 ? 'currentColor' : 'none'}
          stroke={userVote === -1 ? 'currentColor' : 'currentColor'}
        />
      </Button>
    </div>
  )
}