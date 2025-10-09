import { render, screen } from '@testing-library/react'
import { Badge } from '../badge'

describe('Badge', () => {
  it('renders children', () => {
    render(<Badge>Tag</Badge>)
    expect(screen.getByText('Tag')).toBeInTheDocument()
  })

  it('applies default variant styles', () => {
    const { container } = render(<Badge>Default</Badge>)
    const el = container.firstChild as HTMLElement
    expect(el.className).toContain('bg-primary')
    expect(el.className).toContain('text-primary-foreground')
  })

  it('applies secondary variant styles', () => {
    const { container } = render(<Badge variant="secondary">S</Badge>)
    const el = container.firstChild as HTMLElement
    expect(el.className).toContain('bg-secondary')
  })

  it('applies outline variant styles', () => {
    const { container } = render(<Badge variant="outline">O</Badge>)
    const el = container.firstChild as HTMLElement
    expect(el.className).toContain('border-border')
  })
})
