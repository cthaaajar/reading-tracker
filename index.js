const { ipcRenderer } = require('electron');

// Add to tracker
window.addToTracker = function (title, author, year, cover) {
  const book = {
    title,
    author,
    year,
    cover,
    read: false,
    summary: '',
    
  };
  ipcRenderer.send('save-book', book);
};

// Confirmation message
ipcRenderer.on('book-saved', (event, message) => {
  alert(message);
});


// SEARCH AUTHOR FUNCTION
async function searchAuthor() {
  const author = document.getElementById('authorInput').value.trim();
  if (author === "") {
    alert("Please enter an author name!");
    return;
  }

  const response = await fetch(`https://openlibrary.org/search/authors.json?q=${author}`);
  const data = await response.json();
  const resultArea = document.getElementById('authorResults');
  resultArea.innerHTML = "";

  for (const authorInfo of data.docs) {
    const name = authorInfo.name || "Unknown";
    const birthDate = authorInfo.birth_date || "Unknown";
    const topWork = authorInfo.top_work || "N/A";
    const subjects = authorInfo.top_subjects || "N/A";
    const authorKey = authorInfo.key.startsWith("/authors/")
      ? authorInfo.key
      : `/authors/${authorInfo.key}`;

    let coverURL = "./no-cover.jpg";
    let ebookAvailable = "❌ No eBook available";

    try {
      const worksResponse = await fetch(`https://openlibrary.org${authorKey}/works.json`);
      const worksData = await worksResponse.json();

      if (worksData.entries && worksData.entries.length > 0) {
        // Find a cover
        const book = worksData.entries.find(b => b.covers && b.covers.length > 0);
        if (book) {
          const coverID = book.covers[0];
          coverURL = `https://covers.openlibrary.org/b/id/${coverID}-M.jpg`;
        }

        // Check ebook
        if (worksData.entries.some(b => b.has_fulltext)) {
          ebookAvailable = "✅ eBook available";
        }
      }
    } catch (error) {
      console.log("Error fetching cover or eBook info:", error);
    }

    // Create author card
    const div = document.createElement("div");
    div.className = "author-card";
    div.innerHTML = `
      <div class="author-info">
        <img src="${coverURL}" alt="Book cover" class="book-cover">
        <div class="author-details">
          <h3>${name}</h3>
          <p><strong>Born:</strong> ${birthDate}</p>
          <p><strong>Top Work:</strong> ${topWork}</p>
          <p><strong>Top Subjects:</strong> ${subjects}</p>
          <p><strong>Status:</strong> ${ebookAvailable}</p>
        </div>
      </div>
    `;

    const button = document.createElement("button");
    button.innerText = "Add to Tracker";
    button.addEventListener("click", () =>
      addToTracker(name, topWork, birthDate, coverURL)
    );
    div.appendChild(button);

    resultArea.appendChild(div);
  }
}

// Make available to HTML
window.searchAuthor = searchAuthor;


// DISPLAY BOOKS FUNCTION 
async function displayBooks(category, containerId) {
  try {
    const response = await fetch(`https://openlibrary.org/subjects/${category}.json?limit=10`);
    const data = await response.json();
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = "";

    data.works.forEach(book => {
      const coverURL = book.cover_id
        ? `https://covers.openlibrary.org/b/id/${book.cover_id}-M.jpg`
        : "./no-cover.jpg";

      const div = document.createElement("div");
      div.className = "book-card";
      div.innerHTML = `
        <img src="${coverURL}" alt="${book.title}">
        <h4>${book.title}</h4>
        <p>${book.authors?.[0]?.name || "Unknown"}</p>
      `;

      // Add "Add to Tracker" button
      const button = document.createElement("button");
      button.className = "tracker-btn"; // 👈 your custom class
      button.textContent = "Add to Tracker";
      button.addEventListener("click", () =>
        addToTracker(book.title, book.authors?.[0]?.name || "Unknown", "Unknown", coverURL)
      );

      div.appendChild(button);
      container.appendChild(div);
    });
  } catch (error) {
    console.log(`Error loading ${category} books:`, error);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  displayBooks("classics", "classicsBooks");
  displayBooks("romance", "romanceBooks");
  displayBooks("thrillers", "thrillerBooks");
  displayBooks("children", "kidsBooks");
});
