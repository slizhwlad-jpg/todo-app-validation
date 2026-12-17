/*
 * main.js — клієнтський скрипт: надсилає дані через Fetch API (AJAX)
 * і показує сповіщення Notyf залежно від коду відповіді сервера.
 * Сторінка не перезавантажується: список оновлюється прямо в DOM.
 */

// Налаштування бібліотеки сповіщень: позиція і час показу.
const notyf = new Notyf({
  duration: 4000,
  position: { x: 'right', y: 'top' },
  dismissible: true
});

const form = document.getElementById('add-form');
const input = document.getElementById('title');
const list = document.getElementById('list');
const totalEl = document.getElementById('total');
const doneEl = document.getElementById('done');

/**
 * Єдине місце, де розбирається відповідь сервера.
 * Зелене сповіщення для 200 і 201, червоне — для 400 і 404.
 */
function notify(status, message) {
  if (status === 200 || status === 201) {
    notyf.success(message);
  } else {
    notyf.error(message);
  }
}

/** Перераховує лічильники під заголовком. */
function refreshCounters() {
  const items = list.querySelectorAll('li[data-id]');
  totalEl.textContent = items.length;
  doneEl.textContent = list.querySelectorAll('.badge-done').length;
}

/** Малює новий рядок списку без перезавантаження сторінки. */
function addRow(task) {
  const li = document.createElement('li');
  li.dataset.id = task.id;
  li.innerHTML =
    `<span class="id">#${task.id}</span>` +
    `<span class="title"></span>` +
    `<span class="badge badge-todo">В роботі</span>` +
    `<button class="act" data-action="toggle">Статус</button>` +
    `<button class="act" data-action="delete">Видалити</button>`;
  // textContent, а не innerHTML: назва задачі приходить від користувача.
  li.querySelector('.title').textContent = task.title;
  list.appendChild(li);
}

// ---------- Створення задачі (POST) ----------
form.addEventListener('submit', async (event) => {
  // Скасовуємо звичайне надсилання форми, щоб сторінка не перезавантажувалась.
  event.preventDefault();

  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: input.value })
    });

    const data = await response.json();
    notify(response.status, data.message);

    if (response.status === 201) {
      addRow(data.task);
      refreshCounters();
      input.value = '';
    }
  } catch (err) {
    notyf.error('Не вдалося зв\'язатися з сервером');
  }
});

// ---------- Зміна статусу (PUT) і видалення (DELETE) ----------
list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const li = button.closest('li');
  const id = li.dataset.id;
  const action = button.dataset.action;
  const method = action === 'toggle' ? 'PUT' : 'DELETE';

  try {
    const response = await fetch(`/api/tasks/${id}`, { method });
    const data = await response.json();
    notify(response.status, data.message);

    if (response.status !== 200) return;

    if (action === 'delete') {
      li.remove();
    } else {
      const titleEl = li.querySelector('.title');
      const badge = li.querySelector('.badge');
      titleEl.classList.toggle('done', data.task.completed);
      badge.className = 'badge ' + (data.task.completed ? 'badge-done' : 'badge-todo');
      badge.textContent = data.task.completed ? 'Виконано' : 'В роботі';
    }
    refreshCounters();
  } catch (err) {
    notyf.error('Не вдалося зв\'язатися з сервером');
  }
});
