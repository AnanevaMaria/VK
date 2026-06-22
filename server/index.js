const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors({
  origin: "http://localhost:5173"
}));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// --- СОЗДАЕМ ТАБЛИЦЫ ПРИ ЗАПУСКЕ ---
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE,
        password_hash VARCHAR(200),
        role VARCHAR(20)
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS quizzes (
        id SERIAL PRIMARY KEY,
        title VARCHAR(200),
        creator_id INTEGER REFERENCES users(id),
        status VARCHAR(20) DEFAULT 'draft',
        room_code VARCHAR(10) UNIQUE
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id SERIAL PRIMARY KEY,
        quiz_id INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
        text TEXT,
        image_url VARCHAR(300),
        question_type VARCHAR(20),
        time_limit INTEGER
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS options (
        id SERIAL PRIMARY KEY,
        question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
        text VARCHAR(200),
        is_correct BOOLEAN
      );
    `);
    console.log('✅ Таблицы созданы или уже существуют');
  } catch (err) {
    console.error('Ошибка при создании таблиц:', err);
  }
}
initDB();

// --- ТЕСТОВЫЙ МАРШРУТ ---
app.get('/db-check', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', time: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- СОХРАНЕНИЕ КВИЗА ---
app.post('/api/quizzes', async (req, res) => {
  try {
    const { title, questions } = req.body;
    const quizResult = await pool.query(
      'INSERT INTO quizzes (title, creator_id, status, room_code) VALUES ($1, $2, $3, $4) RETURNING id',
      [title, 1, 'draft', Math.random().toString(36).substring(2, 8).toUpperCase()]
    );
    const quizId = quizResult.rows[0].id;

    for (const q of questions) {
      const questionResult = await pool.query(
        'INSERT INTO questions (quiz_id, text, image_url, question_type, time_limit) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [quizId, q.text, null, q.type, q.timeLimit]
      );
      const questionId = questionResult.rows[0].id;
      if (q.type !== 'text' && q.options && q.options.length > 0) {
        for (let i = 0; i < q.options.length; i++) {
          const optText = q.options[i];
          if (!optText.trim()) continue;
          await pool.query(
            'INSERT INTO options (question_id, text, is_correct) VALUES ($1, $2, $3)',
            [questionId, optText, i === q.correct]
          );
        }
      }
    }
    res.status(201).json({ message: 'Квиз успешно создан!', quizId });
  } catch (err) {
    console.error('Ошибка при создании квиза:', err);
    res.status(500).json({ error: 'Ошибка сервера при создании квиза' });
  }
});

// --- ПОЛУЧИТЬ ВСЕ КВИЗЫ ---
app.get('/api/quizzes', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        q.id, q.title, q.status, q.room_code,
        (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as questions_count
      FROM quizzes q ORDER BY q.id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Ошибка при получении квизов:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// --- ЗАПУСТИТЬ ИГРУ ---
app.post('/api/quizzes/:id/start', async (req, res) => {
  try {
    const { id } = req.params;
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    await pool.query(
      'UPDATE quizzes SET status = $1, room_code = $2 WHERE id = $3',
      ['active', roomCode, id]
    );
    // ЗАГРУЖАЕМ ВОПРОСЫ И СОЗДАЕМ КОМНАТУ ПРЯМО ЗДЕСЬ
    const questionsResult = await pool.query('SELECT * FROM questions WHERE quiz_id = $1', [id]);
    activeRooms[roomCode] = {
      quizId: id,
      players: [],
      currentQuestionIndex: 0,
      questions: questionsResult.rows,
      isActive: false
    };
    res.json({ success: true, roomCode, message: 'Квиз запущен!' });
  } catch (err) {
    console.error('Ошибка при запуске квиза:', err);
    res.status(500).json({ error: 'Не удалось запустить квиз' });
  }
});

// --- РЕГИСТРАЦИЯ ---
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existing = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    }
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
      [name, email, password, role]
    );
    res.status(201).json({ message: 'Регистрация успешна!', user: result.rows[0] });
  } catch (err) {
    console.error('Ошибка регистрации:', err);
    res.status(500).json({ error: 'Ошибка сервера при регистрации' });
  }
});

// --- ЛОГИН ---
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }
    const user = result.rows[0];
    if (user.password_hash !== password) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }
    res.json({ message: 'Вход выполнен', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error('Ошибка входа:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// --- ЛОГИКА КОМНАТ И ИГРЫ (SOCKET.IO) ---
const activeRooms = {};

io.on('connection', (socket) => {
  console.log('🔗 Новый клиент подключился:', socket.id);

  // Принудительное создание комнаты при подключении
  socket.on('join_room', ({ roomCode, playerName }) => {
    // Если комнаты нет, создаем её прямо сейчас
    if (!activeRooms[roomCode]) {
      activeRooms[roomCode] = {
        quizId: null,
        players: [],
        currentQuestionIndex: 0,
        questions: [],
        isActive: false
      };
      console.log(`🆕 Комната ${roomCode} создана автоматически`);
    }
    const room = activeRooms[roomCode];
    socket.join(roomCode);
    // Добавляем игрока
    const existing = room.players.find(p => p.id === socket.id);
    if (!existing) {
      room.players.push({ id: socket.id, name: playerName, score: 0 });
      console.log(`👤 ${playerName} присоединился к комнате ${roomCode}`);
    }
    io.to(roomCode).emit('players_update', room.players);
  });

  socket.on('start_game', ({ roomCode }) => {
    console.log(`▶️ Получена команда start_game для комнаты ${roomCode}`);
    const room = activeRooms[roomCode];
    if (!room || !room.quizId) {
      socket.emit('error', 'Ошибка: квиз не найден');
      return;
    }
    if (room.questions.length === 0) {
      socket.emit('error', 'Ошибка: нет вопросов');
      return;
    }
    room.currentQuestionIndex = 0;
    room.isActive = true;
    sendQuestionToRoom(roomCode);
  });

  socket.on('next_question', ({ roomCode }) => {
    const room = activeRooms[roomCode];
    if (!room) return;
    room.currentQuestionIndex++;
    if (room.currentQuestionIndex >= room.questions.length) {
      io.to(roomCode).emit('game_ended', room.players);
      return;
    }
    sendQuestionToRoom(roomCode);
  });

  socket.on('submit_answer', async ({ roomCode, answerIndex }) => {
    const room = activeRooms[roomCode];
    if (!room || !room.isActive) return;
    const currentQ = room.questions[room.currentQuestionIndex];
    if (!currentQ) return;
    const optionsResult = await pool.query('SELECT is_correct FROM options WHERE question_id = $1', [currentQ.id]);
    const isCorrect = optionsResult.rows[answerIndex]?.is_correct || false;
    const player = room.players.find(p => p.id === socket.id);
    if (player && isCorrect) {
      player.score += 10;
    }
    io.to(roomCode).emit('leaderboard_update', room.players);
  });

  socket.on('disconnect', () => {
    for (const code in activeRooms) {
      const room = activeRooms[code];
      room.players = room.players.filter(p => p.id !== socket.id);
      io.to(code).emit('players_update', room.players);
    }
  });
});

// --- ФУНКЦИЯ ОТПРАВКИ ВОПРОСА ---
function sendQuestionToRoom(roomCode) {
  const room = activeRooms[roomCode];
  if (!room || room.currentQuestionIndex >= room.questions.length) {
    console.log(`⚠️ Не удалось отправить вопрос для комнаты ${roomCode}`);
    return;
  }
  const q = room.questions[room.currentQuestionIndex];
  pool.query('SELECT text, id FROM options WHERE question_id = $1', [q.id])
    .then(result => {
      const questionData = {
        id: q.id,
        text: q.text,
        options: result.rows.map(r => r.text),
        timeLimit: q.time_limit || 30,
        currentIndex: room.currentQuestionIndex,
        total: room.questions.length
      };
      io.to(roomCode).emit('new_question', questionData);
      console.log(`📤 Отправлен вопрос ${room.currentQuestionIndex + 1} в комнату ${roomCode}`);
    });
}

// --- ЗАПУСК СЕРВЕРА ---
const PORT = 5000;
server.listen(PORT, () => {
  console.log(`✅ Сервер запущен на порту ${PORT}`);
});