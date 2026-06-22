import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ParticipantHome() {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomCode.trim() === '') {
      alert('Введите код комнаты!');
      return;
    }
    navigate(`/game/${roomCode}`);
  };

  const handleLogout = () => {
    if (window.confirm('Выйти из аккаунта?')) {
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  };

  const goToProfile = () => {
    navigate('/profile');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f1f5f9]">
      <div className="bg-card border-card rounded-custom p-8 shadow-sm w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Участник</h1>
          <div className="flex gap-2">
            <button 
              onClick={goToProfile}
              className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 transition"
            >
              Личный кабинет
            </button>
            <button 
              onClick={handleLogout}
              className="px-3 py-1.5 bg-red-500 text-white rounded text-sm hover:bg-red-600 transition"
            >
              Выйти
            </button>
          </div>
        </div>
        
        <p className="text-gray-500 text-sm mb-6">
          Введите код комнаты, чтобы присоединиться к игре.
        </p>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Код комнаты</label>
            <input 
              type="text" 
              value={roomCode} 
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())} 
              placeholder="Например: ABC123" 
              required 
              className="w-full border border-gray-300 rounded px-3 py-2 text-center font-mono uppercase"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-2 btn-success rounded-custom"
          >
            Подключиться
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            После игры ваши результаты сохранятся в истории.
          </p>
        </div>
      </div>
    </div>
  );
}