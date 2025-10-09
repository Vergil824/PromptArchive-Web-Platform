import { render, screen } from '@testing-library/react'
import { Card, CardContent, CardHeader, CardTitle } from '../card'

describe('Card', () => {
  it('renders header, title and content', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent>Content</CardContent>
      </Card>
    )
    expect(screen.getByText('Profile')).toBeInTheDocument()
    expect(screen.getByText('Content')).toBeInTheDocument()
  })
})
