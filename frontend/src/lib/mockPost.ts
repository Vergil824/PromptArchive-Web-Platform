    // frontend/src/lib/mockPost.ts
    import type { PostListItem } from './types';

    export const mockPosts: PostListItem[] = [
      {
        id: 42,
        title: 'Code Review Assistant Performance',
        prompt_text:
          'Review this Python function for potential security vulnerabilities and suggest improvements: def process_user_input(user_data): exec(user_data) return "processed"If there are any security vulnerabilities, suggest improvements and provide a code example.If there are no security vulnerabilities, suggest improvements and provide a code example. If there are any security vulnerabilities, suggest improvements and provide a code example.',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), // 3 days ago
        updated_at: new Date().toISOString(),
        score: 27,
        comments_count: 8,
        author: { username: 'dev_sec_guru', id: 7 },
        models: ['GPT-4'],
        domains: ['Security', 'Code Review', 'Python'],
        image_urls: [
          'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&h=600&fit=crop',
          'https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=800&h=600&fit=crop',
          'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=600&fit=crop',
        ],
      },
      {
        id: 43,
        title: 'New Feature Idea: AI-powered Code Generation',
        prompt_text:
          'Generate a new feature idea for an AI coding assistant that can automatically generate code based on natural language descriptions. Consider integration with existing IDEs and version control systems.',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(), // 1 day ago
        updated_at: new Date().toISOString(),
        score: 15,
        comments_count: 3,
        author: { username: 'product_innovator', id: 12 },
        models: ['GPT-4', 'Claude 3'],
        domains: ['AI', 'Product Management', 'Software Development'],
      },
      {
        id: 44,
        title: 'Refactoring Legacy Frontend: React to Vue Migration',
        prompt_text:
          'Plan a migration strategy for a large React frontend application to Vue.js. Outline key challenges, potential tools, and a phased rollout approach. Focus on minimizing downtime and ensuring data integrity.',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), // 7 days ago
        updated_at: new Date().toISOString(),
        score: 5,
        comments_count: 1,
        author: { username: 'frontend_master', id: 21 },
        models: ['ChatGPT-3.5'],
        domains: ['Frontend', 'Refactoring', 'React', 'Vue'],
        image_urls: [
          'https://images.unsplash.com/photo-1523800506307-ba218b8555e7?q=80&w=1935&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
        ],
      },
    ];