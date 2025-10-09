import { Link } from 'react-router-dom';
import type { PostListItem } from '../lib/types';
import { ArrowUp, ArrowDown, ExternalLink, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type PostCardProps = {
  post: PostListItem;
};

export default function PostCard({ post }: PostCardProps) {
  const score = post.score ?? 0;
  const commentsCount = post.comments_count ?? 0;
  
  // Format date (e.g., "629d ago")
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return `${diffDays}d ago`;
  };

  return (
    <div className="bg-white border border-border rounded-[14px] p-6 flex gap-4">
      {/* Left: Voting Section */}
      <div className="flex flex-col items-center gap-1 pt-1">
        <Button
          variant="ghost"
          size="icon"
          className="w-8 h-8 rounded-lg hover:bg-secondary"
        >
          <ArrowUp className="w-4 h-4" />
        </Button>
        <span className="text-sm font-medium text-neutral-950">{score}</span>
        <Button
          variant="ghost"
          size="icon"
          className="w-8 h-8 rounded-lg hover:bg-secondary"
        >
          <ArrowDown className="w-4 h-4" />
        </Button>
      </div>

      {/* Middle: Main Content */}
      <div className="flex-1 min-w-0">
        {/* Title with External Link Icon */}
        <Link
          to={`/posts/${post.id}`}
          className="inline-flex items-center gap-2 text-lg font-medium text-neutral-950 hover:underline mb-2"
        >
          {post.title}
          <ExternalLink className="w-4 h-4 flex-shrink-0" />
        </Link>

        {/* Description */}
        <p className="text-base text-muted-foreground line-clamp-1 mb-3">
          {post.prompt_text || 'No description available'}
        </p>

        {/* Metadata Row */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
          <span>by {post.author?.username || 'anonymous'}</span>
          <span>{formatDate(post.created_at)}</span>
          <div className="flex items-center gap-1">
            <MessageCircle className="w-3 h-3" />
            <span>{commentsCount} comments</span>
          </div>
        </div>

        {/* Tags Row */}
        <div className="flex flex-wrap gap-2">
          {/* Model Tags (filled background) */}
          {post.models && post.models.length > 0 && post.models.map((model: string, idx: number) => (
            <Badge
              key={`model-${idx}`}
              variant="secondary"
              className="bg-secondary text-primary border-0 text-xs font-medium"
            >
              {model}
            </Badge>
          ))}
          
          {/* Domain Tags (outlined) */}
          {post.domains && post.domains.length > 0 && post.domains.map((domain: string, idx: number) => (
            <Badge
              key={`domain-${idx}`}
              variant="outline"
              className="border-border text-neutral-950 text-xs font-medium"
            >
              {domain}
            </Badge>
          ))}
        </div>
      </div>

      {/* Right: Stats Section */}
      <div className="flex flex-col items-end text-sm text-muted-foreground pt-1 min-w-[80px]">
        <div className="text-right">
          {post.output_count ? `${post.output_count} outputs` : '0 outputs'}
        </div>
        <div className="text-right">
          {post.total_tokens ? `${post.total_tokens} tokens` : '0 tokens'}
        </div>
        <div className="text-right">
          {post.estimated_cost ? `$${post.estimated_cost.toFixed(3)}` : '$0.000'}
        </div>
      </div>
    </div>
  );
}
