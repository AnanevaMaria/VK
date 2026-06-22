import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

const socket = io('http://localhost:5000');

export default function GamePage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [playerName, setPlayerName] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [question, setQuestion] = useState(null);
  const [timer, setTimer] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [gameEnded, setGameEnded] = useState(false);
  const [players, setPlayers] = useState([]);
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      alert('Вы не авторизованы!');
      navigate('/login');
      return;
    }

    const user = JSON.parse(storedUser);
    setPlayerName(user.name);
    setUserRole(user.role);
    
    socket.emit('join_room', { roomCode: code, playerName: user.name });
    setIsConnected(true);

    socket.on('players_update', (updatedPlayers) => {
      setPlayers(updatedPlayers);
    });

    socket.on('new_question', (data) => {
      setQuestion(data);
      setTimer(data.timeLimit);
      setSelectedOption(null);
    });

    socket.on('leaderboard_update', (updatedPlayers) => {
      setLeaderboard(updatedPlayers);
    });

    socket.on('game_ended', (finalPlayers) => {
      setLeaderboard(finalPlayers);
      setGameEnded(true);
    });

    return () => {
      socket.off('players_update');
      socket.off('new_question');
      socket.off('leaderboard_update');
      socket.off('game_ended');
    };
  }, [code, navigate]);

  useEffect(() => {
    if (!question || timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [question, timer]);

  const handleAnswer = (index) => {
    if (selectedOption !== null) return;
    setSelectedOption(index);
    socket.emit('submit_answer', { roomCode: code, answerIndex: index });
  };

  if (!isConnected) {
    return <div className="min-h-screen game-container flex items-center justify-center text-white">Подключение к комнате {code}...</div>;
  }

  if (gameEnded) {
    const sortedPlayers = [...leaderboard].sort((a, b) => b.score - a.score);
    return (
      <div className="min-h-screen game-container text-white p-6 flex flex-col items-center justify-center">
        <h1 className="text-3xl font-bold mb-2 text-yellow-400">🏆 Игра завершена!</h1>
        <p className="text-gray-400 mb-8">Финальный рейтинг участников</p>
        <div className="border border-gray-700 rounded-custom p-6 w-full max-w-md bg-gray-800">
          <div className="flex justify-between items-center mb-4 border-b border-gray-600 pb-2 text-sm text-gray-400">
            <span>Место</span>
            <span className="flex-1 text-center">Никнейм</span>
            <span>Баллы</span>
          </div>
          <div className="space-y-3">
            {sortedPlayers.map((user, i) => {
              let medal = '';
              let highlight = '';
              if (i === 0) { medal = '🥇'; highlight = 'text-yellow-400'; }
              else if (i === 1) { medal = '🥈'; highlight = 'text-gray-300'; }
              else if (i === 2) { medal = '🥉'; highlight = 'text-orange-400'; }
              return (
                <div key={i} className={`flex justify-between items-center p-3 rounded-lg ${i === 0 ? 'bg-yellow-900/20' : 'bg-gray-700/40'}`}>
                  <span className="w-12 font-mono text-sm">{medal || `${i + 1}.`}</span>
                  <span className={`flex-1 text-center font-medium ${highlight}`}>{user.name}</span>
                  <span className="w-12 text-right font-bold text-green-400">{user.score}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen game-container text-white p-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-xl">
        <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
          <div>
            <span className="text-sm text-gray-400">Код: {code}</span>
            <span className="ml-4 text-xs text-gray-500">Игроков: {players.length}</span>
          </div>
          <span className="text-xl font-mono text-yellow-400">{timer}с</span>
        </div>

        {question ? (
          <div className="game-question-box rounded-custom p-6">
            <div className="mb-2 text-xs text-gray-400">Вопрос {question.currentIndex + 1} из {question.total}</div>
            <h2 className="text-lg font-medium mb-4">{question.text}</h2>
            <div className="space-y-2">
              {question.options.map((opt, index) => (
                <button key={index} onClick={() => handleAnswer(index)} disabled={selectedOption !== null || timer === 0} 
                  className={`w-full text-left px-4 py-2 game-option-btn ${
                    selectedOption === index ? 'game-option-selected' : selectedOption !== null ? 'game-option-disabled' : ''
                  }`}>
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-400 py-10">Ожидание начала игры...</div>
        )}

        {/* Кнопки для Организатора */}
        {userRole === 'organizer' && (
          <div className="mt-6 flex flex-col gap-3 items-center">
            {!question && (
              <button onClick={() => socket.emit('start_game', { roomCode: code })} 
                className="px-6 py-3 btn-success rounded-custom text-sm font-medium">
                🚀 Начать игру
              </button>
            )}
            {question && (
              <button onClick={() => socket.emit('next_question', { roomCode: code })} 
                className="px-6 py-3 bg-blue-600 text-white rounded-custom text-sm font-medium hover:bg-blue-700">
                ➡️ Следующий вопрос
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}