export type Vote = -1 | 0 | 1;

export type PostListItem = {
  id: number;
  title: string;
  prompt_text?: string;
  created_at?: string;
  updated_at?: string;
  verified?: boolean;
  score?: number;
  comments_count?: number;
  author?: {
    username: string;
    id: number;
  };
  models?: string[];
  domains?: string[];
  image_urls?: string[];
  user_vote?: Vote;
  can_like?: boolean;
  can_dislike?: boolean;
};

export type PostContent = {
  id: number;
  type: 'text' | 'image';
  text_body?: string;
  image_url?: string;
  image_file?: string;
  share_link?: string;
  model_name: string;
  tokens_used: number;
  cost: number;
  latency_ms: number;
};

export type Comment = {
  id: number;
  creator: string;
  text: string;
  created_at: string;
  updated_at: string;
  can_delete?: boolean;
  can_edit?: boolean;
};

export type PostDetail = {
  id: number;
  title: string;
  prompt_text?: string;
  created_at?: string;
  updated_at?: string;
  verified?: boolean;
  creator: string;
  tags: string[];
  contents: PostContent[];
  user_vote?: Vote;
  score?: number;
  likes_count?: number;
  dislikes_count?: number;
  can_edit?: boolean;
  can_delete?: boolean;
  can_like?: boolean;
  can_dislike?: boolean;
  comments?: Comment[];
};








