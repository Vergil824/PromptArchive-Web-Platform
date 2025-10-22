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
};








