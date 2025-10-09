import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import PostCard from '../PostCard'

const renderWithRouter = (ui: React.ReactNode) => {
  return render(<BrowserRouter>{ui}</BrowserRouter>)
}

describe('PostCard', () => {
  it('renders title and link', () => {
    renderWithRouter(
      <PostCard
        post={{ id: 1, title: 'Test Post', prompt_text: 'desc', created_at: new Date().toISOString(), score: 3, comments_count: 2 }}
      />
    )
    expect(screen.getByText('Test Post')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Test Post' })
    expect(link).toHaveAttribute('href', '/posts/1')
  })

  it('renders score and comments', () => {
    renderWithRouter(
      <PostCard
        post={{ id: 2, title: 'P', prompt_text: '', created_at: new Date().toISOString(), score: 10, comments_count: 5 }}
      />
    )
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText(/5\s+comments/i)).toBeInTheDocument()
  })

  it('renders model and domain tags when provided', () => {
    renderWithRouter(
      <PostCard
        post={{
          id: 3,
          title: 'Tags',
          prompt_text: 't',
          created_at: new Date().toISOString(),
          models: ['gpt-4', 'llama'],
          domains: ['code', 'finance'],
        } as any}
      />
    )
    expect(screen.getByText('gpt-4')).toBeInTheDocument()
    expect(screen.getByText('llama')).toBeInTheDocument()
    expect(screen.getByText('code')).toBeInTheDocument()
    expect(screen.getByText('finance')).toBeInTheDocument()
  })

  it('renders right stats (outputs/tokens/cost)', () => {
    renderWithRouter(
      <PostCard
        post={{
          id: 4,
          title: 'Stats',
          prompt_text: 't',
          created_at: new Date().toISOString(),
          output_count: 7,
          total_tokens: 1234,
          estimated_cost: 0.456,
        } as any}
      />
    )
    expect(screen.getByText('7 outputs')).toBeInTheDocument()
    expect(screen.getByText('1234 tokens')).toBeInTheDocument()
    expect(screen.getByText('$0.456')).toBeInTheDocument()
  })
})
