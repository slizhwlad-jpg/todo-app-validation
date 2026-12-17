/*
 * server.js — сервер To-Do List на Express.js з шаблонізатором Pug
 * і серверною валідацією даних через бібліотеку Joi.
 * Практична робота 6. Запуск: node server.js
 */

const express = require('express');
const path = require('path');
const Joi = require('joi');

const app = express();
const PORT = 3000;

// --- Налаштування шаблонізатора Pug ---
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// --- Парсинг тіла JSON-запитів (обов'язково для POST і PUT) ---
app.use(express.json());

// --- Статичні файли: клієнтський JavaScript ---
app.use(express.static(path.join(__dirname, 'public')));

/* =======================  Схема валідації Joi  ======================= */

// Схема описує, яким має бути об'єкт задачі, що приходить від клієнта.
// Повідомлення задані українською, щоб користувач бачив зрозумілий текст.
const taskSchema = Joi.object({
  title: Joi.string().min(3).max(100).required().messages({
    'string.base': 'Назва задачі має бути рядком',
    'string.empty': 'Назва задачі не може бути порожньою',
    'string.min': 'Назва задачі має містити щонайменше 3 символи',
    'string.max': 'Назва задачі не може бути довшою за 100 символів',
    'any.required': 'Поле title є обов\'язковим'
  })
});

// --- Сховище даних: імітація бази даних у пам'яті ---
let tasks = [
  { id: 1, title: 'Прочитати документацію Express', completed: true },
  { id: 2, title: 'Налаштувати шаблонізатор Pug', completed: true },
  { id: 3, title: 'Реалізувати валідацію через Joi', completed: false }
];
let nextId = 4;

/* =======================  API-маршрути  ======================= */

// READ ALL — повернути весь список задач
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

// CREATE — створити нову задачу з перевіркою через Joi
app.post('/api/tasks', (req, res) => {
  // validate повертає об'єкт { error, value }.
  // Якщо error існує — дані не пройшли перевірку.
  const { error, value } = taskSchema.validate(req.body);

  if (error) {
    return res.status(400).json({
      message: error.details[0].message,
      field: error.details[0].path[0]
    });
  }

  const task = { id: nextId++, title: value.title.trim(), completed: false };
  tasks.push(task);

  res.status(201).json({
    message: `Задачу "${task.title}" створено`,
    task: task
  });
});

// UPDATE STATUS — перемкнути статус виконання задачі
app.put('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find((item) => item.id === id);

  if (!task) {
    return res.status(404).json({ message: `Задачу з id ${id} не знайдено` });
  }

  task.completed = !task.completed;

  res.status(200).json({
    message: task.completed
      ? `Задачу "${task.title}" позначено виконаною`
      : `Задачу "${task.title}" повернуто в роботу`,
    task: task
  });
});

// DELETE — видалити задачу
app.delete('/api/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = tasks.findIndex((item) => item.id === id);

  if (index === -1) {
    return res.status(404).json({ message: `Задачу з id ${id} не знайдено` });
  }

  const [removed] = tasks.splice(index, 1);

  // 200 замість 204: клієнту потрібне тіло з текстом для сповіщення.
  res.status(200).json({ message: `Задачу "${removed.title}" видалено` });
});

/* =======================  Сторінки (Pug)  ======================= */

app.get('/tasks', (req, res) => {
  res.render('tasks', {
    title: 'Список справ',
    tasks: tasks,
    done: tasks.filter((t) => t.completed).length
  });
});

app.get('/', (req, res) => res.redirect('/tasks'));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Список справ: http://localhost:${PORT}/tasks`);
});
