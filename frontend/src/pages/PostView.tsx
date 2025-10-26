import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AutoResizeTextarea } from '@/components/ui/auto-resize-textarea';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Edit,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header';
import { VoteButtons } from '../components/VoteButon';
import { api } from '../lib/api';
import { useUserProfile } from '../lib/hooks/useUserProfile';
import type { PostDetail, Vote } from '../lib/types';

export default function PostView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteCommentId, setDeleteCommentId] = useState<number | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');

  const { data: userProfile } = useUserProfile();

  const { data: post, isLoading, isError } = useQuery({
    queryKey: ['post', id],
    queryFn: async (): Promise<PostDetail> => {
      const res = await api.get(`/post/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });

  // Delete post mutation
  const deletePostMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/post/${id}/delete/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      navigate('/');
    }
  });

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async (text: string) => {
      await api.post(`/post/${id}/comments/`, { text });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      setNewComment('');
    }
  });

  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: number) => {
      await api.delete(`/comment/${commentId}/delete/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      setDeleteCommentId(null);
    }
  });

  // Edit comment mutation
  const editCommentMutation = useMutation({
    mutationFn: async ({ commentId, text }: { commentId: number; text: string }) => {
      await api.patch(`/comment/${commentId}/`, { text });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      setEditingCommentId(null);
      setEditText('');
    }
  });

  // Verify post mutation
  const verifyPostMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/post/${id}/verify`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    }
  });

  const handleDeletePost = () => {
    deletePostMutation.mutate();
    setShowDeleteConfirm(false);
  };

  const handleAddComment = () => {
    if (newComment.trim()) {
      addCommentMutation.mutate(newComment.trim());
    }
  };

  const handleDeleteComment = (commentId: number) => {
    deleteCommentMutation.mutate(commentId);
  };

  const handleStartEditComment = (commentId: number, currentText: string) => {
    setEditingCommentId(commentId);
    setEditText(currentText);
  };

  const handleSaveEditComment = (commentId: number) => {
    if (editText.trim()) {
      editCommentMutation.mutate({ commentId, text: editText.trim() });
    }
  };

  const handleCancelEditComment = () => {
    setEditingCommentId(null);
    setEditText('');
  };

  const handleVerifyPost = () => {
    verifyPostMutation.mutate();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Header sticky withSearch withUserMenu />
        <main className="max-w-[1504px] mx-auto px-6 py-6">
          <div className="text-center py-12 text-muted-foreground">Loading post...</div>
        </main>
      </div>
    );
  }

  if (isError || !post) {
    return (
      <div className="min-h-screen bg-white">
        <Header sticky withSearch withUserMenu />
        <main className="max-w-[1504px] mx-auto px-6 py-6">
          <div className="text-center py-12 text-destructive">Failed to load post.</div>
        </main>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-white">
      <Header sticky withSearch withUserMenu />
      
      <main className="max-w-[1504px] mx-auto px-6 py-6">
        {/* Back to Forum Link */}
        <div className="mb-6">
          <Button 
            asChild
            variant="ghost" 
            className="rounded-lg h-9 px-3 text-sm font-medium text-neutral-950 hover:bg-secondary"
          >
            <Link to="/" className="flex items-center gap-3">
              <ArrowLeft className="w-4 h-4" />
              Back to Forum
            </Link>
          </Button>
        </div>

        {/* Post Header */}
        <div className="flex items-start justify-between mb-6">
          {/* Left: Post Info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-[30px] font-bold leading-9 text-neutral-950 mb-2 flex items-center gap-2">
              {post.title}
              {post.verified && (
                <ShieldCheck className="w-5 h-5 text-emerald-500" aria-label="verified" />
              )}
            </h1>
            
            <div className="flex items-center gap-4 text-base text-[#717182] mb-4">
              <span>by <span className="font-bold">{post.creator}</span></span>
              <span>{formatDate(post.created_at || '')}</span>
              <div className="flex items-center gap-1">
                <MessageCircle className="w-4 h-4" />
                <span>{post.comments?.length || 0} comments</span>
              </div>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-4">
            {/* Vote Buttons */}
            <div className="flex items-center gap-2">
              <VoteButtons 
                postId={post.id} 
                initialScore={post.score || 0}
                initialUserVote={(post.user_vote as Vote) || 0}
                disabled={!post.can_like && !post.can_dislike}
              />
            </div>

            {/* Edit/Delete/Verify Buttons - Only show for owners/admins */}
            {(post.can_edit || post.can_delete || userProfile?.is_admin) && (
              <div className="flex items-center gap-2">
                {post.can_edit && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 rounded-lg border-border text-neutral-950 hover:bg-secondary"
                    onClick={() => navigate(`/posts/${id}/edit`)}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                )}
                {post.can_delete && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 rounded-lg border-border text-neutral-950 hover:bg-secondary"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                )}
                {userProfile?.is_admin && (
                  <Button
                    variant="outline"
                    size="sm"
                    className={`h-8 px-3 rounded-lg border-border text-neutral-950 hover:bg-secondary ${
                      post.verified ? 'bg-emerald-50' : ''
                    }`}
                    onClick={handleVerifyPost}
                    disabled={verifyPostMutation.isPending}
                  >
                    <ShieldCheck className={`w-4 h-4 mr-2 ${
                      post.verified ? 'text-emerald-500' : ''
                    }`} />
                    {verifyPostMutation.isPending
                      ? 'Processing...'
                      : post.verified
                      ? 'Unverify Post'
                      : 'Verify Post'
                    }
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex items-center gap-2 mb-6">
            {post.contents.map(content => content.model_name).filter((name, idx, arr) => arr.indexOf(name) === idx).map((model, idx) => (
              <Badge
                key={`model-${idx}`}
                className="bg-[#eceef2] text-[#030213] border-0 text-xs font-medium rounded-lg px-[9px] py-[3px]"
              >
                {model}
              </Badge>
            ))}
            {post.tags.map((tag, idx) => (
              <Badge
                key={`tag-${idx}`}
                variant="outline"
                className="border-border text-neutral-950 text-xs font-medium rounded-lg px-[9px] py-[3px]"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Prompt Section */}
        <Card className="rounded-[14px] border-border mb-6">
          <CardContent className="p-6">
            <h2 className="text-base font-normal text-neutral-950 mb-[30px]">Prompt</h2>
            <div className="bg-[#ececf0] rounded-[10px] p-4">
              <p className="text-sm leading-5 text-neutral-950">
                {post.prompt_text}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Output Comparison Section */}
        <Card className="rounded-[14px] border-border mb-6">
          <CardContent className="p-6">
            <h2 className="text-base font-normal text-neutral-950 mb-[30px]">Output Comparison</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {post.contents.map((content) => (
                <div key={content.id} className="border border-border rounded-[10px] p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-medium text-neutral-950">
                      {content.model_name} (Type: {content.type === 'text' ? 'Text' : 'Image'})
                    </h3>
                  </div>
                  
                  <p className="text-sm text-[#717182] mb-4">
                    Tokens: {content.tokens_used} • Cost: ${content.cost.toFixed(3)} • Generation Time: {(content.latency_ms / 1000).toFixed(1)}s
                  </p>
                  
                  {/* Share Link */}
                  {content.share_link && (
                    <div className="mb-4">
                      <a
                        href={content.share_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-neutral-950 hover:opacity-70 hover:underline transition-all"
                      >
                        <ExternalLink className="w-4 h-4" />
                        View original output
                      </a>
                    </div>
                  )}
                  
                  <div className="bg-[#ececf0] rounded-[10px] p-4">
                    {content.type === 'text' ? (
                      <p className="text-sm leading-5 text-neutral-950 whitespace-pre-wrap">
                        {content.text_body}
                      </p>
                    ) : (
                      content.image_url ? (
                        <div className="text-center">
                          <img 
                            src={content.image_url} 
                            alt="Generated content"
                            className="max-w-full h-auto rounded-lg mx-auto"
                            onClick={() => {
                              // Open in new tab for full size
                              window.open(content.image_url, '_blank');
                            }}
                            style={{ cursor: 'pointer' }}
                          />
                          <p className="text-xs text-[#717182] mt-2">
                            Click to view full size
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-[#717182] italic">Image not available</p>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Comments Section */}
        <Card className="rounded-[14px] border-border">
          <CardContent className="p-6">
            <h2 className="text-base font-normal text-neutral-950 mb-6">
              Comments ({post.comments?.length || 0})
            </h2>
            
            {/* Add Comment Form */}
            <div className="mb-6">
              <div className="bg-[#f3f3f5] rounded-lg p-3 mb-3">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Share your thoughts on this prompt comparison..."
                  className="w-full bg-transparent border-0 resize-none text-sm text-neutral-950 placeholder-[#717182] focus:outline-none"
                  rows={3}
                />
              </div>
              <Button
                onClick={handleAddComment}
                disabled={!newComment.trim() || addCommentMutation.isPending}
                className="bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 px-4 rounded-lg text-sm font-medium disabled:opacity-50"
              >
                Add Comment
              </Button>
            </div>

            {/* Comments List */}
            <div className="space-y-4">
              {post.comments?.map((comment) => (
                <Card key={comment.id} className="border-border rounded-[14px]">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-medium text-neutral-950">
                          {comment.creator}
                        </span>
                        <span className="text-sm text-[#717182]">
                          {formatDate(comment.created_at)}
                          {new Date(comment.updated_at).getTime() - new Date(comment.created_at).getTime() > 1000 && (
                            <span className="ml-1 italic">(edited)</span>
                          )}
                        </span>
                      </div>

                      {/* Edit and Delete Comment Buttons */}
                      {editingCommentId !== comment.id && (
                        <div className="flex gap-1">
                          {comment.can_edit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 hover:bg-primary/10"
                              onClick={() => handleStartEditComment(comment.id, comment.text)}
                            >
                              <Edit className="w-3 h-3 text-primary" />
                            </Button>
                          )}
                          {comment.can_delete && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 hover:bg-destructive/10"
                              onClick={() => setDeleteCommentId(comment.id)}
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Comment Text or Edit Form */}
                    {editingCommentId === comment.id ? (
                      <div className="space-y-2">
                        <AutoResizeTextarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full p-2 border border-border rounded-md text-base text-neutral-950 focus:outline-none focus:ring-2 focus:ring-primary"
                          autoFocus
                        />
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancelEditComment}
                            disabled={editCommentMutation.isPending}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleSaveEditComment(comment.id)}
                            disabled={editCommentMutation.isPending || !editText.trim()}
                          >
                            {editCommentMutation.isPending ? 'Saving...' : 'Save'}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-base text-neutral-950">
                        {comment.text}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
              
              {(!post.comments || post.comments.length === 0) && (
                <p className="text-center text-[#717182] py-6">
                  No comments yet. Be the first to share your thoughts!
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Delete Post Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Post</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this post? This action cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeletePost}
                disabled={deletePostMutation.isPending}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Comment Confirmation Dialog */}
      {deleteCommentId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Comment</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this comment? This action cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setDeleteCommentId(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleDeleteComment(deleteCommentId)}
                disabled={deleteCommentMutation.isPending}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}