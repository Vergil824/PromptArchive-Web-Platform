import { render, screen } from '@testing-library/react'
import { Button } from '../button'
import { Link, MemoryRouter } from 'react-router-dom'

describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByText('Click me')).toBeInTheDocument()
  })

  it('supports variant and size classes', () => {
    const { container } = render(<Button variant="secondary" size="sm">A</Button>)
    const btn = container.querySelector('button')!
    expect(btn.className).toContain('bg-secondary')
    expect(btn.className).toContain('h-8')
  })

  it('renders as child (e.g., Link)', () => {
    render(
      <MemoryRouter>
        <Button asChild>
          <Link to="/">Home</Link>
        </Button>
      </MemoryRouter>
    )
    const link = screen.getByRole('link', { name: 'Home' })
    expect(link).toBeInTheDocument()
  })
})
