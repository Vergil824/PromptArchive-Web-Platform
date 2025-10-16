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
        post={{ id: 1, title: 'Test Post', prompt_text: 'desc', created_at: new Date().toISOString(), score: 3, comments_count: 2 } as any}
      />
    )
    expect(screen.getByText('Test Post')).toBeInTheDocument()
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/posts/1')
  })

  it('renders score and comments count number', () => {
    renderWithRouter(
      <PostCard
        post={{ id: 2, title: 'P', prompt_text: '', created_at: new Date().toISOString(), score: 10, comments_count: 5 } as any}
      />
    )
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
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
})
