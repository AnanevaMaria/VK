import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function CreateQuiz() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState([
    { text: '', type: 'single', image: null, options: ['', ''], correct: 0, timeLimit: 30 }
  ]);

  const addQuestion = () => {
    setQuestions([...questions, {
      text: '', type: 'single', image: null, options: ['', ''], correct: 0, timeLimit: 30
    }]);
  };

  const removeQuestion = (index) => {
    const newQ = [...questions];
    newQ.splice(index, 1);
    setQuestions(newQ);
  };

  const updateQuestion = (index, field, value) => {
    const newQ = [...questions];
    newQ[index][field] = value;
    setQuestions(newQ);
  };

  const addOption = (qIndex) => {
    const newQ = [...questions];
    newQ[qIndex].options.push('');
    setQuestions(newQ);
  };

  const removeOption = (qIndex, oIndex) => {
    const newQ = [...questions];
    newQ[qIndex].options.splice(oIndex, 1);
    setQuestions(newQ);
  };

    const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Проверка, есть ли хоть один вопрос
    if (questions.length === 0 || !title.trim()) {
      alert('Пожалуйста, заполните название и добавьте хотя бы один вопрос!');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/quizzes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title, questions }),
      });

      const data = await response.json();

      if (response.ok) {
        alert(`✅ Квиз "${title}" успешно сохранён в базу данных! ID: ${data.quizId}`);
        navigate('/dashboard');
      } else {
        alert(`❌ Ошибка: ${data.error || 'Неизвестная ошибка'}`);
      }
    } catch (err) {
      console.error('Ошибка сети:', err);
      alert('❌ Не удалось подключиться к серверу. Проверьте, запущен ли бэкенд.');
    }
  };

  return (
    <div className="min-h-screen p-8 max-w-3xl mx-auto bg-[#f1f5f9]">
      <div className="bg-card border-card rounded-custom p-8 shadow-sm">
        <h1 className="section-title mb-6">Создать квиз</h1>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Название квиза</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: История Древнего Рима"
              required
              className="w-full"
            />
          </div>

          <div className="space-y-6">
            <div className="flex justify-between items-center border-b pb-3 border-gray-200">
              <h2 className="text-lg font-medium text-gray-800">Вопросы</h2>
              <button
                type="button"
                onClick={addQuestion}
                className="text-sm px-4 py-2 btn-primary rounded-custom"
              >
                + Добавить вопрос
              </button>
            </div>

            {questions.map((q, qIndex) => (
              <div key={qIndex} className="border border-gray-200 rounded-custom p-5 bg-white shadow-sm">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-sm font-semibold text-gray-700">Вопрос #{qIndex + 1}</span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIndex)}
                      className="btn-danger text-sm font-medium"
                    >
                      ✕ Удалить
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={q.text}
                  onChange={(e) => updateQuestion(qIndex, 'text', e.target.value)}
                  placeholder="Введите текст вопроса"
                  required
                  className="w-full mb-3"
                />

                <div className="flex gap-4 mb-4 flex-wrap">
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Тип</label>
                    <select
                      value={q.type}
                      onChange={(e) => updateQuestion(qIndex, 'type', e.target.value)}
                      className="border border-gray-300 rounded px-3 py-2 text-sm w-full"
                    >
                      <option value="single">Один ответ</option>
                      <option value="multiple">Несколько</option>
                      <option value="text">Текст</option>
                    </select>
                  </div>
                  <div className="w-24">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Время (сек)</label>
                    <input
                      type="number"
                      value={q.timeLimit}
                      onChange={(e) => updateQuestion(qIndex, 'timeLimit', parseInt(e.target.value))}
                      className="border border-gray-300 rounded px-3 py-2 text-sm w-full"
                      min="5"
                      max="120"
                    />
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Изображение</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => updateQuestion(qIndex, 'image', e.target.files[0])}
                      className="text-sm w-full file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                </div>

                {q.type !== 'text' && (
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <label className="block text-xs font-semibold text-gray-600 mb-2">Варианты ответов</label>
                    {q.options.map((opt, oIndex) => (
                      <div key={oIndex} className="flex gap-3 mb-2 items-center">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const newQ = [...questions];
                            newQ[qIndex].options[oIndex] = e.target.value;
                            setQuestions(newQ);
                          }}
                          placeholder={`Вариант ${oIndex + 1}`}
                          required
                          className="flex-1 py-1.5 px-3 text-sm"
                        />
                        <label className="flex items-center gap-1 text-xs text-gray-600 cursor-pointer">
                          <input
                            type="radio"
                            name={`correct_${qIndex}`}
                            checked={q.correct === oIndex}
                            onChange={() => updateQuestion(qIndex, 'correct', oIndex)}
                            className="w-4 h-4 accent-blue-600"
                          />
                          верный
                        </label>
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(qIndex, oIndex)}
                            className="text-red-400 hover:text-red-600 text-sm font-bold"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addOption(qIndex)}
                      className="text-sm text-blue-600 hover:underline font-medium mt-2"
                    >
                      + Добавить вариант
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3 btn-success rounded-custom text-base font-semibold"
          >
            Сохранить квиз
          </button>
        </form>
      </div>
    </div>
  );
}