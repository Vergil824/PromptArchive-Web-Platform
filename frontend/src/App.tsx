import { Route, Routes } from 'react-router-dom';
// import './App.css'; // Removed as styles are handled by Tailwind CSS
import RequireAuth from './components/RequireAuth';
import AdminPanel from './pages/AdminPanel';
import CreatePost from './pages/CreatePost';
import EditPost from './pages/EditPost';
import Home from './pages/Home';
import Login from './pages/Login';
import PostView from './pages/PostView';
import Profile from './pages/Profile';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';

function App() {
  return (
    <div className="min-h-screen bg-neutral-100">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<Home />} />
          <Route path="/create-post" element={<CreatePost />} />\
          <Route path="/create" element={<CreatePost />} /> 
          <Route path="/posts/:id" element={<PostView />} />
          <Route path="/posts/:id/edit" element={<EditPost />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<AdminPanel />} />
        </Route>
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
    </div>
  );
}

export default App
