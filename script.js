document.addEventListener('DOMContentLoaded', () => {
  // ========== Элементы ==========
  const html = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeIconSun = document.querySelector('.icon.sun');
  const themeIconMoon = document.querySelector('.icon.moon');

  const form = document.getElementById('note-form');
  const titleInput = document.getElementById('note-title');
  const contentInput = document.getElementById('note-content');
  const tagsInput = document.getElementById('note-tags');
  const colorCircles = document.querySelectorAll('.color-circle');
  const notesGrid = document.getElementById('notes-list');
  const searchInput = document.getElementById('search-input');

  // ========== Тема ==========
  const savedTheme = localStorage.getItem('theme') || 'light';
  html.classList.toggle('dark-theme', savedTheme === 'dark');
  if (themeIconSun) themeIconSun.style.display = savedTheme === 'dark' ? 'none' : 'block';
  if (themeIconMoon) themeIconMoon.style.display = savedTheme === 'dark' ? 'block' : 'none';

  themeToggle.addEventListener('click', () => {
    const isDark = html.classList.toggle('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    if (themeIconSun) themeIconSun.style.display = isDark ? 'none' : 'block';
    if (themeIconMoon) themeIconMoon.style.display = isDark ? 'block' : 'none';
  });

  // ========== Выбранный цвет ==========
  let selectedColor = '#fef08a';

  colorCircles.forEach(circle => {
    if (circle.classList.contains('active')) {
      selectedColor = circle.dataset.color;
    }
    circle.addEventListener('click', () => {
      colorCircles.forEach(c => c.classList.remove('active'));
      circle.classList.add('active');
      selectedColor = circle.dataset.color;
    });
  });

  // ========== Данные и сохранение ==========
  const notesKey = 'notes';
  const saveNotes = () => localStorage.setItem(notesKey, JSON.stringify(notes));

  let notes = [];

  try {
    notes = JSON.parse(localStorage.getItem(notesKey)) || [];
  } catch (e) {
    notes = [];
  }

  // Демо-заметки, если пусто
  if (notes.length === 0) {
    notes = [
      {
        id: Date.now() - 1000,
        title: 'Идея проекта',
        content: 'Разработать визуальный редактор для заметок.',
        tags: ['идея', 'проект'],
        pinned: true,
        color: '#fef08a',
        created: new Date().toISOString()
      },
      {
        id: Date.now() - 2000,
        title: 'Список покупок',
        content: 'Хлеб, молоко, яйца, сыр.',
        tags: ['покупки', 'дом'],
        pinned: false,
        color: '#a7f3d0',
        created: new Date().toISOString()
      }
    ];
    saveNotes();
  }

  // ========== Утилиты ==========
  const escapeHtml = str => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  // ========== Рендер ==========
  const renderNotes = (filter = '') => {
    notesGrid.innerHTML = '';

    const filterLower = filter.trim().toLowerCase();

    // Закреплённые сверху
    const sorted = [...notes].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

    let visibleCount = 0;

    sorted.forEach(note => {
      const matchTitle = note.title.toLowerCase().includes(filterLower);
      const matchContent = note.content.toLowerCase().includes(filterLower);
      const matchTag = (note.tags || []).some(t => t.toLowerCase().includes(filterLower));

      // Если фильтр задан — требуем совпадения
      if (filterLower && !matchTitle && !matchContent && !matchTag) return;
      visibleCount++;

      const card = document.createElement('li');
      card.className = `note-card ${note.pinned ? 'pinned' : ''}`;
      if (note.color) {
        card.style.backgroundColor = note.color;
      }

      const tagHtml = (note.tags || []).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');

      card.innerHTML = `
        <div class="card-head">
          ${note.pinned ? '<span class="pinned-badge">📌</span>' : ''}
          <div class="note-title">${escapeHtml(note.title)}</div>
        </div>
        <div class="note-content">${escapeHtml(note.content)}</div>
        <div class="note-tags">${tagHtml}</div>
        <div class="card-actions">
          <button class="btn btn-pin" data-id="${note.id}">${note.pinned ? 'Открепить' : 'Закрепить'}</button>
          <button class="btn btn-edit" data-id="${note.id}">Редактировать</button>
          <button class="btn btn-delete" data-id="${note.id}">Удалить</button>
        </div>
      `;

      notesGrid.appendChild(card);
    });

    if (visibleCount === 0) {
      notesGrid.innerHTML = '<li class="empty-msg">Заметки не найдены</li>';
    }

    attachListeners();
  };

  // ========== Слушатели кнопок на карточках ==========
  const attachListeners = () => {
    notesGrid.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        notes = notes.filter(n => n.id !== id);
        saveNotes();
        renderNotes(searchInput.value);
      });
    });

    notesGrid.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const note = notes.find(n => n.id === id);
        if (!note) return;
        const newTitle = prompt('Новое название:', note.title);
        if (newTitle === null) return;
        const newContent = prompt('Новый текст:', note.content);
        if (newContent === null) return;
        note.title = newTitle;
        note.content = newContent;
        saveNotes();
        renderNotes(searchInput.value);
      });
    });

    notesGrid.querySelectorAll('.btn-pin').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const note = notes.find(n => n.id === id);
        if (!note) return;
        note.pinned = !note.pinned;
        saveNotes();
        renderNotes(searchInput.value);
      });
    });
  };

  // ========== Поиск ==========
  searchInput.addEventListener('input', () => renderNotes(searchInput.value));

  // ========== Создание заметки ==========
  form.addEventListener('submit', e => {
    e.preventDefault();

    const title = titleInput.value.trim();
    if (!title) return;

    const content = contentInput.value.trim();
    const tagsStr = tagsInput.value.trim();
    const tags = tagsStr ? tagsStr.split(/\s+/).filter(Boolean) : [];

    const newNote = {
      id: Date.now(),
      title,
      content,
      tags,
      pinned: false,
      color: selectedColor,
      created: new Date().toISOString()
    };

    notes.unshift(newNote);
    saveNotes();
    renderNotes(searchInput.value);

    // Очищаем поля
    titleInput.value = '';
    contentInput.value = '';
    tagsInput.value = '';
  });

  // ========== Инициализация ==========
  renderNotes();
});
