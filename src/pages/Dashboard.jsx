import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:5000/api/quizzes')
      .then(res => res.json())
      .then(data => {
        setQuizzes(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Ошибка загрузки квизов:', err);
        setLoading(false);
      });
  }, []);

  const handleLogout = () => {
    if (window.confirm('Вы уверены, что хотите выйти?')) {
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-8 max-w-6xl mx-auto bg-[#f1f5f9] flex justify-center items-center">
        <p className="text-gray-500">Загрузка квизов...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8 max-w-6xl mx-auto bg-[#f1f5f9]">
      <div className="flex justify-between items-center mb-8">
        <h1 className="section-title">Мои квизы</h1>
        <div className="flex gap-3 items-center">
          <Link
            to="/profile"
            className="px-4 py-2.5 btn-outline rounded-custom text-sm"
          >
            Личный кабинет
          </Link>
          <Link
            to="/create"
            className="px-6 py-2.5 btn-primary rounded-custom text-sm"
          >
            + Создать квиз
          </Link>
          <button
            onClick={handleLogout}
            className="px-4 py-2.5 bg-red-500 text-white rounded-custom text-sm hover:bg-red-600 transition"
          >
            Выйти
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {quizzes.length === 0 ? (
          <p className="text-gray-500 col-span-3 text-center">У вас пока нет созданных квизов.</p>
        ) : (
          quizzes.map((quiz) => (
            <div 
              key={quiz.id} 
              className={`bg-card rounded-custom p-6 shadow-sm hover:shadow-md transition-shadow ${
                quiz.status === 'draft' ? 'border-draft' : 'border-active'
              }`}
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="card-title">{quiz.title}</h3>
                <span className={`badge ${quiz.status === 'draft' ? 'badge-draft' : 'badge-active'}`}>
                  {quiz.status === 'draft' ? 'Черновик' : 'Активен'}
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-3">Вопросов: {quiz.questions_count}</p>
              
              {quiz.room_code && (
                <div className="bg-gray-50 inline-block px-3 py-1 rounded text-xs font-mono text-gray-600 border border-gray-200 mb-4">
                  Код: {quiz.room_code}
                </div>
              )}

              <div className="flex gap-3 mt-4">
                <button className="flex-1 py-2 rounded-custom text-sm font-medium btn-outline">
                  Ред.
                </button>
                
                <button 
                  className="flex-1 py-2 btn-success rounded-custom text-sm font-medium"
                  onClick={async () => {
                    const confirmStart = window.confirm(`Запустить квиз "${quiz.title}"?`);
                    if (!confirmStart) return;
                    
                    try {
                      const response = await fetch(`http://localhost:5000/api/quizzes/${quiz.id}/start`, {
                        method: 'POST'
                      });
                      const data = await response.json();
                      if (response.ok) {
                        alert(`✅ Квиз запущен! Код комнаты: ${data.roomCode}`);
                        window.location.reload();
                      } else {
                        alert(`❌ Ошибка: ${data.error}`);
                      }
                    } catch (err) {
                      alert('❌ Не удалось подключиться к серверу');
                    }
                  }}
                >
                  Старт
                </button>

                {/* Кнопка "Войти в игру" */}
{quiz.status === 'active' && quiz.room_code && (
  <button 
    className="flex-1 py-2 bg-blue-500 text-white rounded-custom text-sm font-medium hover:bg-blue-600 transition"
    onClick={() => {
      // Сохраняем quizId в localStorage, чтобы GamePage могла его прочитать
      localStorage.setItem('currentQuizId', quiz.id);
      navigate(`/game/${quiz.room_code}`);
    }}
  >
    Войти в игру
  </button>
)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}