// main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
const dataPath = path.join(__dirname, 'data', 'tracker.json');

// Create main window 
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      nodeIntegration: true,     // ✅ allow require() in renderer
      contextIsolation: false,   // ✅ let ipcRenderer work directly
    },
  });

  // Load your first page (index.html)
  mainWindow.loadFile('renderer/index.html');

  // Optional: open DevTools for debugging
  mainWindow.webContents.openDevTools();
}

//App ready
app.whenReady().then(createMainWindow);

// --- Open tracker page inside same window ---
ipcMain.on('open-tracker', () => {
  if (mainWindow) {
    mainWindow.loadFile('renderer/tracker.html');
  }
});

// Save book to tracker.json
ipcMain.on('save-book', (event, bookData) => {
  let bookList = [];
  if (fs.existsSync(dataPath)) {
    const content = fs.readFileSync(dataPath);
    if (content.length > 0) {
      bookList = JSON.parse(content);
    }
  }

  bookList.push(bookData);
  fs.writeFileSync(dataPath, JSON.stringify(bookList, null, 2));

  event.reply('book-saved', 'Book added to tracker!');
});

// Read all books 
ipcMain.handle('get-books', () => {
  if (!fs.existsSync(dataPath)) return [];
  const content = fs.readFileSync(dataPath);
  if (content.length === 0) return [];
  return JSON.parse(content);
});

// Update book list
ipcMain.on('update-books', (event, updatedList) => {
  fs.writeFileSync(dataPath, JSON.stringify(updatedList, null, 2));
});
