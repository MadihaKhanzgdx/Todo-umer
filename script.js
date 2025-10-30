// Import Firebase Database functions
import { getDatabase, ref, push, onValue, remove, update } 
  from "https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";

// --- Setup Database Reference ---
const db = getDatabase();
const todosRef = ref(db, 'todos');

// --- UI Elements ---
const form = document.getElementById('todoForm');
const input = document.getElementById('todoInput');
const list = document.getElementById('todoList');
const tpl = document.getElementById('todoTpl');
const filters = document.querySelectorAll('.filter');
const clearCompletedBtn = document.getElementById('clearCompleted');
const deleteAllBtn = document.getElementById('deleteAll');
const countEl = document.getElementById('count');

let todos = {};
let activeFilter = 'all';

// --- Listen for Realtime Updates from Firebase ---
onValue(todosRef, (snapshot) => {
  todos = snapshot.val() || {};
  render();
  updateCount();
});

// --- Add New Todo ---
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = input.value.trim();
  if (!val) return;
  const newTodo = {
    text: val,
    completed: false,
    createdAt: Date.now()
  };
  const newRef = push(todosRef);
  update(newRef, newTodo);
  input.value = '';
});

// --- Render Todos ---
function render() {
  list.innerHTML = '';

  // Convert object to array with ids
  const todoArr = Object.entries(todos).map(([id, t]) => ({ id, ...t }));

  // Filter
  const show = todoArr.filter(t => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'active') return !t.completed;
    return t.completed;
  });

  // Sort by creation time
  show.sort((a, b) => b.createdAt - a.createdAt);

  for (const todo of show) {
    const node = tpl.content.cloneNode(true);
    const li = node.querySelector('li');
    const textEl = node.querySelector('.text');
    const chk = node.querySelector('.toggle');
    const editBtn = node.querySelector('.edit');
    const delBtn = node.querySelector('.del');

    li.dataset.id = todo.id;
    textEl.textContent = todo.text;
    chk.checked = !!todo.completed;
    if (todo.completed) li.classList.add('completed');

    // Toggle completion
    chk.addEventListener('change', () => {
      update(ref(db, `todos/${todo.id}`), { completed: chk.checked });
    });

    // Delete
    delBtn.addEventListener('click', () => {
      remove(ref(db, `todos/${todo.id}`));
    });

    // Edit
    editBtn.addEventListener('click', () => enableEdit(textEl, todo));
    textEl.addEventListener('dblclick', () => enableEdit(textEl, todo));

    list.appendChild(node);
  }
}

// --- Enable Editing ---
function enableEdit(el, todo) {
  el.contentEditable = "true";
  el.focus();

  const finish = (saveEdit = true) => {
    el.contentEditable = "false";
    const val = el.textContent.trim();
    if (saveEdit) {
      if (!val) {
        remove(ref(db, `todos/${todo.id}`));
      } else {
        update(ref(db, `todos/${todo.id}`), { text: val });
      }
    } else {
      el.textContent = todo.text;
    }
  };

  const blurHandler = () => finish(true);
  el.addEventListener('blur', blurHandler);

  el.addEventListener('keydown', function handler(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      el.blur();
      el.removeEventListener('keydown', handler);
    } else if (e.key === 'Escape') {
      finish(false);
      el.removeEventListener('keydown', handler);
    }
  });
}

// --- Filters ---
filters.forEach(btn => {
  btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    render();
  });
});

// --- Clear Completed ---
clearCompletedBtn.addEventListener('click', () => {
  const completed = Object.entries(todos).filter(([id, t]) => t.completed);
  completed.forEach(([id]) => remove(ref(db, `todos/${id}`)));
});

// --- Delete All ---
deleteAllBtn.addEventListener('click', () => {
  if (confirm("Are you sure you want to delete all tasks?")) {
    remove(todosRef);
  }
});

// --- Count Active Todos ---
function updateCount() {
  const active = Object.values(todos).filter(t => !t.completed).length;
  countEl.textContent = `${active} item${active !== 1 ? 's' : ''} left`;
}

// --- Escape clears input ---
input.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') input.value = '';
});
