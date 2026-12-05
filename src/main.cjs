const { app, BrowserWindow } = require("electron"),
  path = require("path");

function createWindow() {
  const isDev = process.argv.includes("--dev"),
    mainWindow = new BrowserWindow({
      width: 1280,
      height: 720,
      title: "TMG Video Player",
      autoHideMenuBar: true,
      icon: path.join(__dirname, isDev ? '../public/favicon.ico' : '../build/favicon.ico'),
      webPreferences: { nodeIntegration: false, contextIsolation: false, webSecurity: false },
    });

  if (isDev) return mainWindow.loadURL('http://localhost:5173'), mainWindow.webContents.openDevTools();
  mainWindow.loadFile(path.join(__dirname, '../build/index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => !BrowserWindow.getAllWindows().length && createWindow());
});

app.on("window-all-closed", () => process.platform !== "darwin" && app.quit());
