import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CreateQuiz from './pages/CreateQuiz';
import GamePage from './pages/GamePage';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import ParticipantHome from './pages/ParticipantHome';

function App() {
  const user = localStorage.getItem('user');

  if (!user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const parsedUser = JSON.parse(user);

  return (
    <BrowserRouter>
      <Routes>
        {/* Маршруты, общие для всех ролей */}
        <Route path="/profile" element={<Profile />} />
        <Route path="/game/:code" element={<GamePage />} />

        {/* Если роль - Организатор */}
        {parsedUser.role === 'organizer' ? (
          <>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/create" element={<CreateQuiz />} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </>
        ) : (
          /* Если роль - Участник */
          <>
            <Route path="/" element={<Navigate to="/participant" />} />
            <Route path="/participant" element={<ParticipantHome />} />
            <Route path="*" element={<Navigate to="/participant" />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;