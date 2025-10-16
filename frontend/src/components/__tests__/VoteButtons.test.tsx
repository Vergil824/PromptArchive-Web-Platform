import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'

// Mock API module used inside the component
vi.mock('@/lib/api', () => ({
  api: {
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

import { api } from '@/lib/api'
import { VoteButtons } from '../VoteButon'

describe('VoteButtons', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with initial score and toggles upvote on/off with API calls', async () => {
    ;(api.post as any).mockResolvedValueOnce({})
    render(<VoteButtons postId={123} initialScore={10} initialUserVote={0} />)

    const up = screen.getByRole('button', { name: /upvote/i })
    const down = screen.getByRole('button', { name: /downvote/i })

    // Initial score
    expect(screen.getByText('10')).toBeInTheDocument()

    // Upvote -> +1, API POST /like
    await userEvent.click(up)
    expect(api.post).toHaveBeenCalledWith('/post/123/vote/like')
    expect(screen.getByText('11')).toBeInTheDocument()
    expect(up).toHaveClass('bg-black')
    expect(down).not.toHaveClass('bg-black')

    // Un-upvote -> back to 10, API DELETE /like
    ;(api.delete as any).mockResolvedValueOnce({})
    await userEvent.click(up)
    expect(api.delete).toHaveBeenCalledWith('/post/123/vote/like')
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(up).not.toHaveClass('bg-black')
  })

  it('toggles downvote on/off with API calls', async () => {
    ;(api.post as any).mockResolvedValueOnce({})
    render(<VoteButtons postId={1} initialScore={5} initialUserVote={0} />)

    const down = screen.getByRole('button', { name: /downvote/i })

    // Downvote -> -1, API POST /dislike
    await userEvent.click(down)
    expect(api.post).toHaveBeenCalledWith('/post/1/vote/dislike')
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(down).toHaveClass('bg-black')

    // Un-downvote -> back to 5, API DELETE /dislike
    ;(api.delete as any).mockResolvedValueOnce({})
    await userEvent.click(down)
    expect(api.delete).toHaveBeenCalledWith('/post/1/vote/dislike')
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(down).not.toHaveClass('bg-black')
  })

  it('reverts optimistic update on API error', async () => {
    ;(api.post as any).mockRejectedValueOnce({ response: { status: 500 } })
    render(<VoteButtons postId={9} initialScore={2} initialUserVote={0} />)

    const up = screen.getByRole('button', { name: /upvote/i })

    await userEvent.click(up)

    // After failure, component reverts back to previous score (2)
    // Use findByText to wait for revert
    expect(await screen.findByText('2')).toBeInTheDocument()
  })

  it('calls onChange with latest score and userVote', async () => {
    ;(api.post as any).mockResolvedValueOnce({})
    const onChange = vi.fn()
    render(<VoteButtons postId={7} initialScore={0} onChange={onChange} />)

    const up = screen.getByRole('button', { name: /upvote/i })
    await userEvent.click(up)

    expect(onChange).toHaveBeenCalledWith({ score: 1, userVote: 1 })
  })
})
