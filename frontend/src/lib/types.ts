export type PostListItem = {
  id: number;
  title: string;
  prompt_text?: string;
  created_at?: string;
  updated_at?: string;
  score?: number;
  comments_count?: number;
  author?: {
    username: string;
    id: number;
  };
  models?: string[];
  domains?: string[];
  output_count?: number;
  total_tokens?: number;
  estimated_cost?: number;
  image_urls?: string[];
};








