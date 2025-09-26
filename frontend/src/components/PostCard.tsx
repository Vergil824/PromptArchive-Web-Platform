import { Link } from 'react-router-dom';
import type { PostListItem } from '../lib/types';

type PostCardProps = {
  post: PostListItem;
};

export default function PostCard({ post }: PostCardProps) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <Link to={`/posts/${post.id}`} className="text-lg font-semibold hover:underline">
        {post.title}
      </Link>
      <div className="mt-2 text-sm text-gray-500">
        <span>{post.created_at ? new Date(post.created_at).toLocaleString() : ''}</span>
        {typeof post.score === 'number' && (
          <span className="ml-3">Score: {post.score}</span>
        )}
        {typeof post.comments_count === 'number' && (
          <span className="ml-3">Comments: {post.comments_count}</span>
        )}
      </div>
    </div>
  );
}


