/* =====================================================================
   Life Dashboard — script.js
   Vanilla JS only. No frameworks, no external libraries.
   ===================================================================== */

'use strict';

/* ── Storage Keys ── */
const KEYS = {
  tasks:  'dashboard_tasks',
  links:  'dashboard_links',
  name:   'dashboard_name',
  theme:  'dashboard_theme',
};

/* ═══════════════════════════════════════════════════════════════════
   1. THEME
   ═══════════════════════════════════════════════════════════════════ */
(function initTheme() {
  const btn  = document.getElementById('themeToggle');
  const body = document.body;

  function applyTheme(theme) {
    if (theme === 'dark') {
      body.classList.add('dark');
      body.classList.remove('light');
      btn.textContent = 'Light';
    } else {
      body.classList.add('light');
      body.classList.remove('dark');
      btn.textContent = 'Dark';
    }
  }

  // Load saved preference (default: light)
  applyTheme(localStorage.getItem(KEYS.theme) || 'light');

  btn.addEventListener('click', function () {
    const isDark = body.classList.contains('dark');
    const next   = isDark ? 'light' : 'dark';
    localStorage.setItem(KEYS.theme, next);
    applyTheme(next);
  });
})();


/* ═══════════════════════════════════════════════════════════════════
   2. CLOCK & GREETING
   ═══════════════════════════════════════════════════════════════════ */
(function initClock() {
  const clockEl    = document.getElementById('clock');
  const dateEl     = document.getElementById('date');
  const greetingEl = document.getElementById('greeting');
  const nameInput  = document.getElementById('nameInput');

  const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  function getGreetingWord(hour) {
    if (hour >= 5  && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Good night';
  }

  function updateGreeting() {
    const name = localStorage.getItem(KEYS.name) || '';
    const hour = new Date().getHours();
    greetingEl.textContent = name
      ? `${getGreetingWord(hour)}, ${name}!`
      : `${getGreetingWord(hour)}!`;
  }

  function tick() {
    const now = new Date();

    // Clock
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    clockEl.textContent = `${hh}:${mm}:${ss}`;

    // Date
    dateEl.textContent =
      `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;

    // Greeting (re-checks hour each second so it flips automatically)
    updateGreeting();
  }

  // Load saved name
  nameInput.value = localStorage.getItem(KEYS.name) || '';

  // Save name on Enter or blur
  function saveName() {
    const trimmed = nameInput.value.trim();
    if (trimmed) {
      localStorage.setItem(KEYS.name, trimmed);
    } else {
      localStorage.removeItem(KEYS.name);
    }
    updateGreeting();
  }

  nameInput.addEventListener('blur',  saveName);
  nameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { nameInput.blur(); }
  });

  tick();
  setInterval(tick, 1000);
})();


/* ═══════════════════════════════════════════════════════════════════
   3. FOCUS TIMER  (Challenge: Change Pomodoro time)
   ═══════════════════════════════════════════════════════════════════ */
(function initTimer() {
  const KEYS_TIMER = 'dashboard_timer_minutes';
  const DEFAULT_MIN = 25;

  // Load saved duration or fall back to 25
  function loadMinutes() {
    const saved = parseInt(localStorage.getItem(KEYS_TIMER), 10);
    return (saved && saved >= 1 && saved <= 120) ? saved : DEFAULT_MIN;
  }

  let totalSeconds = loadMinutes() * 60;
  let remaining    = totalSeconds;
  let intervalId   = null;
  let running      = false;

  const display        = document.getElementById('timerDisplay');
  const btnStart       = document.getElementById('timerStart');
  const btnStop        = document.getElementById('timerStop');
  const btnReset       = document.getElementById('timerReset');
  const durationInput  = document.getElementById('timerDuration');
  const btnSetDuration = document.getElementById('timerSetDuration');

  // Reflect saved duration in the input field
  durationInput.value = loadMinutes();

  function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function render() {
    display.textContent = formatTime(remaining);
  }

  function start() {
    if (running) return;
    if (remaining === 0) remaining = totalSeconds;
    running = true;

    intervalId = setInterval(function () {
      remaining--;
      render();

      if (remaining === 0) {
        clearInterval(intervalId);
        running = false;
        setTimeout(function () {
          alert('Focus session complete! Take a break.');
          remaining = totalSeconds;
          render();
        }, 300);
      }
    }, 1000);
  }

  function stop() {
    if (!running) return;
    clearInterval(intervalId);
    running = false;
  }

  function reset() {
    clearInterval(intervalId);
    running   = false;
    remaining = totalSeconds;
    render();
  }

  // Set custom Pomodoro duration
  function setDuration() {
    if (running) {
      alert('Stop the timer before changing the duration.');
      return;
    }
    const mins = parseInt(durationInput.value, 10);
    if (!mins || mins < 1 || mins > 120) {
      alert('Please enter a duration between 1 and 120 minutes.');
      durationInput.value = loadMinutes();
      return;
    }
    localStorage.setItem(KEYS_TIMER, mins);
    totalSeconds = mins * 60;
    remaining    = totalSeconds;
    render();
  }

  btnStart.addEventListener('click', start);
  btnStop.addEventListener('click',  stop);
  btnReset.addEventListener('click', reset);
  btnSetDuration.addEventListener('click', setDuration);
  durationInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') setDuration();
  });

  render();
})();


/* ═══════════════════════════════════════════════════════════════════
   4. TO-DO LIST  (Challenges: Prevent Duplicates + Sort Tasks)
   ═══════════════════════════════════════════════════════════════════ */
(function initTodo() {
  const taskInput  = document.getElementById('taskInput');
  const taskAdd    = document.getElementById('taskAdd');
  const taskList   = document.getElementById('taskList');
  const taskError  = document.getElementById('taskError');

  // Sort buttons
  const sortBtns   = document.querySelectorAll('.sort-btn');
  let   currentSort = 'default';

  /* ── Helpers ── */
  function loadTasks() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.tasks)) || [];
    } catch {
      return [];
    }
  }

  function saveTasks(tasks) {
    localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
  }

  function showError(msg) {
    taskError.textContent = msg;
    taskError.classList.remove('hidden');
    setTimeout(function () { taskError.classList.add('hidden'); }, 3000);
  }

  function isDuplicate(tasks, text, excludeId) {
    const lower = text.toLowerCase();
    return tasks.some(function (t) {
      return t.text.toLowerCase() === lower && t.id !== excludeId;
    });
  }

  /* ── Sort ── */
  function sortedTasks(tasks) {
    const copy = tasks.slice();
    if (currentSort === 'az') {
      return copy.sort(function (a, b) { return a.text.localeCompare(b.text); });
    }
    if (currentSort === 'za') {
      return copy.sort(function (a, b) { return b.text.localeCompare(a.text); });
    }
    if (currentSort === 'done') {
      return copy.sort(function (a, b) { return Number(a.completed) - Number(b.completed); });
    }
    return copy; // default: insertion order
  }

  /* ── Render ── */
  function renderTasks() {
    const tasks = sortedTasks(loadTasks());
    taskList.innerHTML = '';

    if (tasks.length === 0) {
      taskList.innerHTML = '<li class="task-empty" style="color:var(--text-secondary);font-size:0.85rem;padding:0.5rem 0;">No tasks yet. Add one above!</li>';
      return;
    }

    tasks.forEach(function (task) {
      const li = document.createElement('li');
      li.className = 'task-item' + (task.completed ? ' completed' : '');
      li.dataset.id = task.id;

      // Checkbox
      const checkbox = document.createElement('input');
      checkbox.type      = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked   = task.completed;
      checkbox.addEventListener('change', function () { toggleTask(task.id); });

      // Text
      const span = document.createElement('span');
      span.className   = 'task-text';
      span.textContent = task.text;

      // Actions
      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const editBtn = document.createElement('button');
      editBtn.className   = 'btn btn--icon';
      editBtn.textContent = '✎';
      editBtn.title       = 'Edit task';
      editBtn.addEventListener('click', function () { startEdit(li, task); });

      const delBtn = document.createElement('button');
      delBtn.className   = 'btn btn--danger';
      delBtn.textContent = 'Delete';
      delBtn.title       = 'Delete task';
      delBtn.addEventListener('click', function () { deleteTask(task.id); });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(actions);
      taskList.appendChild(li);
    });
  }

  /* ── Inline Edit ── */
  function startEdit(li, task) {
    const tasks = loadTasks();

    const span    = li.querySelector('.task-text');
    const actions = li.querySelector('.task-actions');

    const editInput = document.createElement('input');
    editInput.type      = 'text';
    editInput.className = 'task-edit-input';
    editInput.value     = task.text;
    editInput.maxLength = 120;

    li.replaceChild(editInput, span);
    editInput.focus();
    editInput.select();

    actions.style.display = 'none';

    function commitEdit() {
      const newText = editInput.value.trim();
      actions.style.display = '';

      if (!newText) {
        renderTasks();
        return;
      }

      if (newText === task.text) {
        renderTasks();
        return;
      }

      if (isDuplicate(tasks, newText, task.id)) {
        showError(`"${newText}" already exists in your list.`);
        renderTasks();
        return;
      }

      const updated = tasks.map(function (t) {
        return t.id === task.id ? Object.assign({}, t, { text: newText }) : t;
      });
      saveTasks(updated);
      renderTasks();
    }

    editInput.addEventListener('blur',    commitEdit);
    editInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter')  { editInput.blur(); }
      if (e.key === 'Escape') { renderTasks(); }
    });
  }

  /* ── CRUD Operations ── */
  function addTask() {
    const text  = taskInput.value.trim();
    const tasks = loadTasks();

    if (!text) {
      showError('Please enter a task.');
      return;
    }

    if (isDuplicate(tasks, text, null)) {
      showError(`"${text}" is already in your list.`);
      return;
    }

    tasks.push({
      id:        Date.now(),
      text:      text,
      completed: false,
      createdAt: new Date().toISOString(),
    });

    saveTasks(tasks);
    renderTasks();
    taskInput.value = '';
    taskInput.focus();
  }

  function toggleTask(id) {
    const tasks   = loadTasks();
    const updated = tasks.map(function (t) {
      return t.id === id ? Object.assign({}, t, { completed: !t.completed }) : t;
    });
    saveTasks(updated);
    renderTasks();
  }

  function deleteTask(id) {
    const tasks   = loadTasks();
    const updated = tasks.filter(function (t) { return t.id !== id; });
    saveTasks(updated);
    renderTasks();
  }

  /* ── Sort Button Listeners ── */
  sortBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentSort = btn.dataset.sort;
      sortBtns.forEach(function (b) { b.classList.remove('active-sort'); });
      btn.classList.add('active-sort');
      renderTasks();
    });
  });

  /* ── Add Listener ── */
  taskAdd.addEventListener('click', addTask);
  taskInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') addTask();
  });

  /* ── Init ── */
  renderTasks();
})();


/* ═══════════════════════════════════════════════════════════════════
   5. QUICK LINKS
   ═══════════════════════════════════════════════════════════════════ */
(function initLinks() {
  const linkLabel  = document.getElementById('linkLabel');
  const linkUrl    = document.getElementById('linkUrl');
  const linkAdd    = document.getElementById('linkAdd');
  const linksGrid  = document.getElementById('linksGrid');
  const linkError  = document.getElementById('linkError');

  /* ── Helpers ── */
  function loadLinks() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.links)) || [];
    } catch {
      return [];
    }
  }

  function saveLinks(links) {
    localStorage.setItem(KEYS.links, JSON.stringify(links));
  }

  function showError(msg) {
    linkError.textContent = msg;
    linkError.classList.remove('hidden');
    setTimeout(function () { linkError.classList.add('hidden'); }, 3000);
  }

  function extractHostname(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  function normalizeUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    // Auto-prepend https:// if no protocol given
    if (!/^https?:\/\//i.test(trimmed)) {
      return 'https://' + trimmed;
    }
    return trimmed;
  }

  /* ── Render ── */
  function renderLinks() {
    const links = loadLinks();
    linksGrid.innerHTML = '';

    if (links.length === 0) {
      linksGrid.innerHTML = '<p style="color:var(--text-secondary);font-size:0.85rem;">No links yet. Add one above!</p>';
      return;
    }

    links.forEach(function (link) {
      const card = document.createElement('div');
      card.className = 'link-card';

      const anchor = document.createElement('a');
      anchor.href            = link.url;
      anchor.target          = '_blank';
      anchor.rel             = 'noopener noreferrer';
      anchor.className       = 'link-anchor';
      anchor.textContent     = link.label;
      anchor.title           = link.url;

      const delBtn = document.createElement('button');
      delBtn.className   = 'btn btn--danger';
      delBtn.textContent = '✕';
      delBtn.title       = 'Remove link';
      delBtn.addEventListener('click', function () { deleteLink(link.id); });

      card.appendChild(anchor);
      card.appendChild(delBtn);
      linksGrid.appendChild(card);
    });
  }

  /* ── Add / Delete ── */
  function addLink() {
    const rawUrl  = linkUrl.value.trim();
    const url     = normalizeUrl(rawUrl);
    const label   = linkLabel.value.trim() || extractHostname(url);
    const links   = loadLinks();

    if (!url) {
      showError('Please enter a URL.');
      return;
    }

    // Basic validation: must look like a URL after normalisation
    try {
      new URL(url);
    } catch {
      showError('Please enter a valid URL (e.g. https://example.com).');
      return;
    }

    links.push({ id: Date.now(), label: label, url: url });
    saveLinks(links);
    renderLinks();

    linkLabel.value = '';
    linkUrl.value   = '';
    linkUrl.focus();
  }

  function deleteLink(id) {
    const links   = loadLinks();
    const updated = links.filter(function (l) { return l.id !== id; });
    saveLinks(updated);
    renderLinks();
  }

  /* ── Event Listeners ── */
  linkAdd.addEventListener('click', addLink);
  linkUrl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') addLink();
  });

  /* ── Init ── */
  renderLinks();
})();
