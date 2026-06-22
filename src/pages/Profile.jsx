import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setUser(parsed);
      
      // Загружаем историю из базы
      fetch('http://localhost:5000/api/quizzes')
        .then(res => res.json())
        .then(data => {
          setHistory(data);
          setLoading(false);
        })
        .catch(err => {
          console.error('Ошибка загрузки истории:', err);
          setLoading(false);
        });
    }
  }, []);

  const handleLogout = () => {
    if (window.confirm('Выйти?')) {
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Загрузка...</div>;
  }

  return (
    <div className="min-h-screen p-8 max-w-6xl mx-auto bg-[#f1f5f9]">
      <div className="flex justify-between items-center mb-8">
        <h1 className="section-title">Личный кабинет</h1>
        <div className="flex gap-3">
          <button onClick={handleLogout} className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600">
            Выйти
          </button>
          <Link to={user?.role === 'organizer' ? '/dashboard' : '/participant'} className="btn-outline rounded-custom px-4 py-2 text-sm">
            ← Назад
          </Link>
        </div>
      </div>

      <div className="bg-card border-card rounded-custom p-6 shadow-sm mb-8">
        <h2 className="text-2xl font-bold text-gray-800">{user?.name || 'Пользователь'}</h2>
        <p className="text-gray-500">Email: {user?.email}</p>
        <p className="text-gray-500 mt-2">Роль: <span className="badge badge-active">{user?.role === 'organizer' ? 'Организатор' : 'Участник'}</span></p>
      </div>

      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          {user?.role === 'organizer' ? 'Мои созданные квизы' : 'Моя история игр'}
        </h3>
        {history.length === 0 ? (
          <p className="text-gray-500 text-sm">История пуста.</p>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="bg-white border border-gray-200 rounded-custom p-4 flex justify-between items-center">
                <div>
                  <div className="font-medium text-gray-800">{item.title}</div>
                  <div className="text-xs text-gray-500">
                    {user?.role === 'organizer' ? `Вопросов: ${item.questions_count}` : 'Пройдено'}
                  </div>
                </div>
                <div className="text-sm">
                  <span className={`badge ${item.status === 'draft' ? 'badge-draft' : 'badge-active'}`}>
                    {item.status === 'draft' ? 'Черновик' : 'Активен'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}