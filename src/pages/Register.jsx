import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('participant'); // 'organizer' или 'participant'
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        alert(`✅ Регистрация успешна! Вы зарегистрированы как ${role === 'organizer' ? 'Организатор' : 'Участник'}. Теперь войдите.`);
        navigate('/login');
      } else {
        setError(data.error || 'Ошибка регистрации');
      }
    } catch (err) {
      setError('Не удалось подключиться к серверу');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f1f5f9]">
      <div className="bg-card border-card rounded-custom p-8 shadow-sm w-full max-w-sm">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Регистрация</h1>
        
        {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
        
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Имя</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="Ваше имя" 
              required 
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="mail@example.com" 
              required 
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">Пароль</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="******" 
              required 
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-2">Кто вы?</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  value="organizer" 
                  checked={role === 'organizer'} 
                  onChange={() => setRole('organizer')} 
                  className="w-4 h-4 accent-blue-600"
                />
                <span className="text-sm">Организатор</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  value="participant" 
                  checked={role === 'participant'} 
                  onChange={() => setRole('participant')} 
                  className="w-4 h-4 accent-blue-600"
                />
                <span className="text-sm">Участник</span>
              </label>
            </div>
          </div>
          <button 
            type="submit" 
            className="w-full py-2 btn-primary rounded-custom"
          >
            Зарегистрироваться
          </button>
        </form>
        
        <p className="mt-4 text-sm text-center text-gray-600">
          Уже есть аккаунт? <Link to="/login" className="text-blue-600 hover:underline">Войти</Link>
        </p>
      </div>
    </div>
  );
}