// tracker.js
const { ipcRenderer } = require('electron'); // Must be first line

// Load and display the book list
async function loadTracker() {
  try {
    const bookList = await ipcRenderer.invoke('get-books');
    const container = document.getElementById('bookList');
    container.innerHTML = '';

    if (!bookList || bookList.length === 0) {
      container.innerHTML = '<p>No books added yet.</p>';
      return;
    }

    bookList.forEach((book, index) => {
      const div = document.createElement('div');
      div.className = 'tracker-card';

      // Book details
      div.innerHTML = `
        <img src="${book.cover || 'https://placehold.co/120x180?text=No+Cover'}"
        alt="Book Cover" class="book-cover">
        <h3>${book.title}</h3>
        <p><strong>Author:</strong> ${book.author}</p>
        <p><strong>Year:</strong> ${book.year}</p>
        <p><strong>Status:</strong> ${book.read ? '✅ Read' : '📖 Not read yet'}</p>
        <p><strong>Summary:</strong> ${book.summary || '(No summary yet)'}</p>
        <p><strong>Rating:</strong> ${'⭐'.repeat(book.rating || 0)}</p>
      `;

      // Create buttons
      const markBtn = document.createElement('button');
      markBtn.textContent = 'Mark as Read';
      markBtn.addEventListener('click', () => markAsRead(index));

      const summaryBtn = document.createElement('button');
      summaryBtn.textContent = 'Add/Edit Summary';
      summaryBtn.addEventListener('click', () => addSummary(index));

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', () => deleteBook(index));

      const rateBtn = document.createElement('button');
      rateBtn.textContent = 'Rate ⭐';
      rateBtn.onclick = () => openRatingPopup(index, bookList);

      // Append elements
      div.append(markBtn, summaryBtn, deleteBtn,rateBtn);
      container.appendChild(div);
    });
  } catch (err) {
    console.error('Error loading tracker:', err);
  }
}


async function markAsRead(index) {
  const bookList = await ipcRenderer.invoke('get-books');
  if (bookList[index]) {
    bookList[index].read = true;
    ipcRenderer.send('update-books', bookList);
    await loadTracker(); // ensure UI updates after
  }
}

async function addSummary(index) {
  const bookList = await ipcRenderer.invoke('get-books');
  const book = bookList[index];
  if (!book) return;

  const modal = document.getElementById('summaryModal');
  const input = document.getElementById('summaryInput');
  const saveBtn = document.getElementById('saveSummaryBtn');
  const cancelBtn = document.getElementById('cancelSummaryBtn');

  input.value = book.summary || '';
  modal.style.display = 'flex';

  const closeModal = () => { modal.style.display = 'none'; };

  saveBtn.onclick = () => {
    bookList[index].summary = input.value.trim();
    ipcRenderer.send('update-books', bookList);
    closeModal();
    loadTracker();
  };

  cancelBtn.onclick = closeModal;
}


async function deleteBook(index) {
  const bookList = await ipcRenderer.invoke('get-books');
  if (bookList[index] && confirm(`Delete "${bookList[index].title}"?`)) {
    bookList.splice(index, 1);
    ipcRenderer.send('update-books', bookList);
    await loadTracker();
  }
}

// Simple modal popup for rating 
function openRatingPopup(index, bookList) {
  // Create popup overlay
  const overlay = document.createElement('div');
  overlay.className = 'popup-overlay';
  overlay.innerHTML = `
    <div class="popup-box">
      <h3>Rate this book</h3>
      <div class="stars">
        ${[1,2,3,4,5].map(i => `<span data-star="${i}">⭐</span>`).join('')}
      </div>
      <button id="closePopup">Cancel</button>
    </div>
  `;
  document.body.appendChild(overlay);

  // Add star click
  overlay.querySelectorAll('[data-star]').forEach(star => {
    star.addEventListener('click', () => {
      const rating = parseInt(star.getAttribute('data-star'));
      bookList[index].rating = rating;
      ipcRenderer.send('update-books', bookList);
      document.body.removeChild(overlay);
      loadTracker();
    });
  });

  overlay.querySelector('#closePopup').addEventListener('click', () => {
    document.body.removeChild(overlay);
  });
}

// Load the tracker once the DOM is ready
window.addEventListener('DOMContentLoaded', loadTracker);


