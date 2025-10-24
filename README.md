# PromptArchive Frontend

A modern forum frontend application built with React 19 + Vite 7 + TypeScript, featuring user authentication, post browsing, creation, and voting.

## 📋 Table of Contents

- [System Requirements](#system-requirements)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Running the Project](#running-the-project)
- [Building for Production](#building-for-production)
- [Testing](#testing)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Common Issues](#common-issues)

## 🔧 System Requirements

- **Node.js**: 18.0.0 or higher
- **npm**: 9.0.0 or higher (or use yarn/pnpm)
- **Operating System**: macOS, Linux, or Windows

Check your versions:

```bash
node --version  # Should show v18.x.x or higher
npm --version   # Should show 9.x.x or higher
```

## 🚀 Quick Start

### 1. Navigate to Frontend Directory

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

This will install all dependencies listed in `package.json`, including:

- React 19
- React Router DOM 7
- TypeScript
- Vite 7
- TanStack Query (React Query)
- Axios
- Tailwind CSS 4
- Radix UI components
- Lucide React icons

### 3. Environment Configuration

Create a `.env` file in the `frontend` directory:

```bash
# .env
VITE_API_URL=http://localhost:8000
```

> **Note**: Vite requires environment variables to be prefixed with `VITE_` to be accessible in frontend code.

### 4. Start Development Server

```bash
npm run dev
```

The application will start at `http://localhost:5173`.

## ⚙️ Environment Configuration

### Development Environment

Create a `.env` file:

```env
# API backend URL
VITE_API_URL=http://localhost:8000

# Other optional configurations
VITE_APP_NAME=PromptArchive
```

### Production Environment

Create a `.env.production` file:

```env
VITE_API_URL=https://your-production-api.com
```

## 🏃 Running the Project

### Development Mode

```bash
npm run dev
```

- Starts Vite development server
- Supports Hot Module Replacement (HMR)
- Automatically opens browser to `http://localhost:5173`

### Preview Production Build

```bash
npm run build
npm run preview
```

- Builds production version
- Previews production build locally

## 🏗️ Building for Production

### Build Production Version

```bash
npm run build
```

Build output will be in the `dist/` directory, containing:

- Optimized JavaScript bundles
- Minified CSS
- Static assets

### Deploy to Django Backend

After building, files are automatically output to the `dist/` directory. The Django backend will automatically serve these files in production mode.

### Deploy to Other Platforms

**Vercel:**

```bash
npm install -g vercel
vercel
```

**Netlify:**

```bash
npm install -g netlify-cli
netlify deploy --prod
```

**Nginx:**

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## 🧪 Testing

This project uses Vitest for testing.

### Run Tests

```bash
# Run all tests (watch mode)
npm run test

# Run tests (single run)
npm run test:run

# View test coverage
npm run test:cov

# Run tests with UI interface
npm run test:ui
```

### Writing Tests

Test files should be placed in `src/test/` directory or co-located with components, named as `*.test.tsx` or `*.spec.tsx`.

Example test:

```typescript
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "../components/Header";

describe("Header", () => {
  it("renders navigation links", () => {
    render(<Header />);
    expect(screen.getByText("Home")).toBeInTheDocument();
  });
});
```

## 📜 Available Scripts

| Script             | Description                          |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Start development server (port 5173) |
| `npm run build`    | Build for production                 |
| `npm run preview`  | Preview production build             |
| `npm run lint`     | Run ESLint to check code             |
| `npm run test`     | Run tests (watch mode)               |
| `npm run test:run` | Run tests (single run)               |
| `npm run test:cov` | Generate test coverage report        |
| `npm run test:ui`  | Open Vitest UI                       |

## 📁 Project Structure

```
frontend/
├── public/                  # Static assets
│   └── vite.svg
├── src/
│   ├── assets/              # Images, fonts, etc.
│   │   └── react.svg
│   ├── components/          # React components
│   │   ├── ui/              # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   ├── Header.tsx       # Top navigation bar
│   │   ├── PostCard.tsx     # Post card component
│   │   ├── VoteButton.tsx   # Vote button component
│   │   └── RequireAuth.tsx  # Auth route guard
│   ├── lib/                 # Utilities and configs
│   │   ├── api.ts           # API client configuration
│   │   ├── auth.ts          # Authentication utilities
│   │   ├── config.ts        # App configuration
│   │   ├── types.ts         # TypeScript type definitions
│   │   ├── utils.ts         # General utilities
│   │   └── hooks/           # Custom React Hooks
│   │       └── useUserProfile.ts
│   ├── pages/               # Page components
│   │   ├── Home.tsx         # Home page
│   │   ├── Login.tsx        # Login page
│   │   ├── Register.tsx     # Register page
│   │   ├── Profile.tsx      # User profile page
│   │   ├── CreatePost.tsx   # Create post page
│   │   ├── PostDetail.tsx   # Post detail page
│   │   └── ...
│   ├── test/                # Test configuration
│   │   └── setup.ts
│   ├── App.tsx              # Root component
│   ├── main.tsx             # Application entry
│   ├── App.css              # Global styles
│   └── index.css            # Tailwind CSS entry
├── dist/                    # Build output (auto-generated)
├── node_modules/            # Dependencies (auto-generated)
├── .env                     # Environment variables (not committed to Git)
├── .env.example             # Environment variable template
├── components.json          # shadcn/ui configuration
├── eslint.config.js         # ESLint configuration
├── index.html               # HTML template
├── package.json             # Project configuration and dependencies
├── postcss.config.js        # PostCSS configuration
├── tailwind.config.js       # Tailwind CSS configuration
├── tsconfig.json            # TypeScript configuration
├── tsconfig.app.json        # App TypeScript configuration
├── tsconfig.node.json       # Node TypeScript configuration
├── vite.config.ts           # Vite configuration
└── README.md                # This file
```

## 🎨 Tech Stack

### Core Framework

- **React 19** - UI library
- **TypeScript 5.8** - Type safety
- **Vite 7** - Build tool
- **React Router DOM 7** - Routing

### State Management & Data Fetching

- **TanStack Query (React Query) 5** - Server state management
- **Axios 1.12** - HTTP client

### UI Component Library

- **Tailwind CSS 4** - Styling framework
- **Radix UI** - Unstyled component library
- **Lucide React** - Icon library
- **shadcn/ui** - Pre-built components

### Development Tools

- **ESLint** - Code linting
- **Vitest** - Testing framework
- **Testing Library** - React component testing

## 🔌 API Integration

### API Client Configuration

The API client is configured in `src/lib/api.ts`:

```typescript
import axios from "axios";
import { API_BASE_URL } from "./config";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Send cookies
});

// Request interceptor - Add Access Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - Handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Try to refresh token
      // ...
    }
    return Promise.reject(error);
  }
);
```

### Authentication Flow

1. **Login**: Get Access Token (stored in memory/localStorage) and Refresh Token (httpOnly Cookie)
2. **API Requests**: Include Access Token in request headers
3. **Token Refresh**: When Access Token expires, automatically refresh using Refresh Token

See `src/lib/auth.ts` for detailed implementation.

## ❓ Common Issues

### 1. Dependency Installation Fails

**Issue**: `npm install` fails

**Solution**:

```bash
# Clear cache
npm cache clean --force

# Delete node_modules and lock file
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

### 2. Node Version Incompatible

**Issue**: `error: unsupported engine`

**Solution**:

```bash
# Use nvm to switch Node version
nvm install 18
nvm use 18

# Or upgrade Node.js
# Visit https://nodejs.org/
```

### 3. Port Already in Use

**Issue**: `Port 5173 is already in use`

**Solution**:

```bash
# Method 1: Kill process using the port
# macOS/Linux
lsof -ti:5173 | xargs kill -9

# Windows
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Method 2: Use different port
npm run dev -- --port 3000
```

### 4. CORS Error

**Issue**: `Access to fetch at 'http://localhost:8000' has been blocked by CORS policy`

**Solution**:

1. Ensure backend `.env` has correct CORS settings
2. Check if `VITE_API_URL` is correct
3. Ensure `withCredentials: true` is enabled in API client configuration

### 5. API Request Fails

**Issue**: Cannot connect to backend

**Solution**:

1. Check if backend is running (`http://localhost:8000`)
2. Check if `VITE_API_URL` in `.env` is correct
3. Open browser dev tools to check network request details

### 6. Styles Missing After Build

**Issue**: Tailwind styles not working in production build

**Solution**:
Ensure `tailwind.config.js` includes all content paths:

```javascript
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  // ...
};
```

### 7. TypeScript Type Errors

**Issue**: Type checking errors

**Solution**:

```bash
# Check TypeScript configuration
npx tsc --noEmit

# Update type definitions
npm install --save-dev @types/react @types/react-dom
```

## 🔗 Related Documentation

- [Backend README](../README.md)
- [Vite Documentation](https://vite.dev/)
- [React Documentation](https://react.dev/)
- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [Tailwind CSS Documentation](https://tailwindcss.com/)
- [shadcn/ui Documentation](https://ui.shadcn.com/)

## 📝 Development Guidelines

### Code Style

- Use ESLint to maintain code consistency
- Follow React best practices
- Use TypeScript for type checking
- Component files use PascalCase, other files use camelCase

### Git Commit Convention

```bash
# Feature
git commit -m "feat: add user profile page"

# Fix
git commit -m "fix: resolve token refresh issue"

# Style
git commit -m "style: update button hover effect"

# Refactor
git commit -m "refactor: extract API logic to hooks"
```

### Performance Optimization

- Use `React.lazy()` for code splitting
- Use `React.memo()` to avoid unnecessary re-renders
- Leverage TanStack Query's caching features
- Optimize image sizes and formats

## 🤝 Contributing

Issues and Pull Requests are welcome!

Before submitting a PR, please ensure:

- [ ] Code passes `npm run lint`
- [ ] Tests pass `npm run test:run`
- [ ] Build succeeds `npm run build`

## 📄 License

[Add your license information]

---

**Need Help?** Check [Issues](../../../issues) or contact the maintainers.
