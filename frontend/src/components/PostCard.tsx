import { Link } from 'react-router-dom';
import { useState } from 'react';
import type { PostListItem } from '../lib/types';
import type { Vote } from '../lib/types';
import { MessageCircle, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { VoteButtons } from './VoteButon';

type PostCardProps = {
  post: PostListItem;
};

export default function PostCard({ post }: PostCardProps) {
  const score = post.score ?? 0;
  const commentsCount = post.comments_count ?? 0;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isImageCollapsed, setIsImageCollapsed] = useState(true);
  
  const hasImages = post.image_urls && post.image_urls.length > 0;
  const imageCount = post.image_urls?.length ?? 0;
  
  const handlePrevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === 0 ? imageCount - 1 : prev - 1));
  };
  
  const handleNextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev === imageCount - 1 ? 0 : prev + 1));
  };
  
  const handleDotClick = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(index);
  };

  const toggleImageCollapse = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsImageCollapsed((prev) => !prev);
  };

  // Relative time formatter (minutes/hours/days/months)
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Unknown';
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const minutes = Math.round(diffMs / (1000 * 60));
    const hours = Math.round(minutes / 60);
    const days = Math.round(hours / 24);
    const months = Math.round(days / 30);
    if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
    if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
    if (Math.abs(days) < 30) return rtf.format(days, 'day');
    return rtf.format(months, 'month');
  };

  return (
    <Link to={`/posts/${post.id}`} className="block">
      <Card className="rounded-[14px] border border-border transition-all duration-200 ease-in-out hover:scale-[1.01]">
        <CardContent className="p-6 flex flex-col gap-4 relative">
      {/* Top: Main Content */}
      <div className="flex-1 min-w-0">
        {/* Title with External Link Icon */}
        <span
            className="inline-flex items-center gap-2 text-2xl font-semibold text-neutral-950 mb-4 line-clamp-1"
        >
          {post.title}
          {post.verified ? (
            <ShieldCheck className="w-5 h-5 text-emerald-500" aria-label="verified" />
          ) : null}
        </span>

        {/* Description */}
        <p className="text-base text-muted-foreground line-clamp-3 mb-3">
          {post.prompt_text}
        </p>

        {/* Image Collapse Button */}
        {hasImages && (
          <Button
            variant="ghost"
            size="sm"
            className="w-fit mx-auto mb-4 bg-muted hover:bg-secondary"
            onClick={toggleImageCollapse}
          >
            {isImageCollapsed ? (
              <>
                <Eye className="w-4 h-4" />
                Show Images
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                Hide Images
              </>
            )}
          </Button>
        )}

        {/* Image Carousel - Only show if images exist and not collapsed */}
        {hasImages && !isImageCollapsed && (
          <div className="w-1/2 mx-auto mb-4 relative">
            <div className="relative rounded-lg overflow-hidden bg-muted">
              {/* Current Image */}
              <img
                src={post.image_urls![currentImageIndex]}
                alt={`Output ${currentImageIndex + 1}`}
                className="w-full h-auto object-contain max-h-[50vh]"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
              
              {/* Navigation Buttons - Only show if more than 1 image */}
              {imageCount > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background/90 rounded-full w-8 h-8"
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background/90 rounded-full w-8 h-8"
                    onClick={handleNextImage}
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Button>
                </>
              )}
            </div>
            
            {/* Pagination Dots - Only show if more than 1 image */}
            {imageCount > 1 && (
              <div className="flex justify-center items-center gap-1.5 mt-2">
                {post.image_urls!.map((_, index) => (
                  <button
                    key={index}
                    onClick={(e) => handleDotClick(index, e)}
                    className={`h-2 rounded-full transition-all ${
                      index === currentImageIndex
                        ? 'w-6 bg-neutral-950'
                        : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                    }`}
                    aria-label={`Go to image ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Metadata Row */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
          <span>@<span className="font-bold">{post.author?.username || 'anonymous'}</span></span>
          <span>{formatDate(post.created_at)}</span>
        </div>

      </div>

      {/* Tags Row (includes voting chip and all tags) */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Voting chip styled like a tag and aligned with tags row */}
        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-2 text-sm">
            <VoteButtons 
              postId={post.id} 
              initialScore={score} 
              initialUserVote={post.user_vote as Vote}
              disabled={!post.can_like && !post.can_dislike}
            />
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-2 text-sm">
          <MessageCircle className="w-4 h-4 mr-1" />
          <span>{commentsCount}</span>
        </div>

        {/* Model Tags (filled background) */}
        {post.models && post.models.length > 0 && post.models.map((model: string, idx: number) => (
          <Badge
            key={`model-${idx}`}
            variant="secondary"
            className="bg-secondary text-neutral-950 border-0 text-sm font-medium rounded-full px-3 py-2"
          >
            {model}
          </Badge>
        ))}
        {/* Domain Tags (outlined) */}
        {post.domains && post.domains.length > 0 && post.domains.map((domain: string, idx: number) => (
          <Badge
            key={`domain-${idx}`}
            variant="outline"
            className="border-border text-neutral-950 text-sm font-medium rounded-full px-3 py-2"
          >
            {domain}
          </Badge>
        ))}
      </div>
      </CardContent>
    </Card>
    </Link>
  );
}
