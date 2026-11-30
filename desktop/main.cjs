const { app, BrowserWindow, session } = require("electron");
const path = require("node:path");
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((contents, permission, callback) => {
    const trusted = contents.getURL().startsWith("file://");
    callback(trusted && ["media", "clipboard-sanitized-write"].includes(permission));
  });
  const win = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 480,
    minHeight: 640,
    title: "ShopGrid",
    icon: path.join(__dirname, "../assets/icon-only.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("file://")) event.preventDefault();
  });
  win.loadFile(path.join(__dirname, "../dist/index.html"));
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
