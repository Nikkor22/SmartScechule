import { app, BrowserWindow, shell, dialog, Menu } from "electron";
import path from "path";
import { fork, ChildProcess } from "child_process";
import http from "http";

const PORT = 3000;
const isDev = process.env.NODE_ENV !== "production";

let mainWindow: BrowserWindow | null = null;
let serverProcess: ChildProcess | null = null;

function waitForServer(maxRetries = 60): Promise<void> {
  return new Promise((resolve, reject) => {
    let retries = 0;
    const check = () => {
      const req = http.get(`http://localhost:${PORT}/`, (res) => {
        if (res.statusCode && res.statusCode < 500) {
          resolve();
        } else {
          retry();
        }
      });
      req.on("error", retry);
      req.setTimeout(1000, () => { req.destroy(); retry(); });
    };
    const retry = () => {
      if (retries++ >= maxRetries) {
        reject(new Error("Сервер не запустился за отведённое время"));
        return;
      }
      setTimeout(check, 500);
    };
    check();
  });
}

function startProductionServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const serverPath = path.join(__dirname, "server.cjs");
    const rendererPath = path.join(__dirname, "renderer");

    serverProcess = fork(serverPath, [], {
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: String(PORT),
        DIST_PATH: rendererPath,
      },
      silent: false,
    });

    serverProcess.on("error", reject);
    serverProcess.on("exit", (code) => {
      if (code !== 0 && code !== null) {
        console.error(`Server exited with code ${code}`);
      }
    });

    setTimeout(resolve, 800);
  });
}

function buildMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: "Приложение",
      submenu: [
        { label: "Обновить", accelerator: "CmdOrCtrl+R", click: () => mainWindow?.reload() },
        { type: "separator" },
        { label: "Выйти", accelerator: "CmdOrCtrl+Q", click: () => app.quit() },
      ],
    },
    {
      label: "Правка",
      submenu: [
        { label: "Копировать", accelerator: "CmdOrCtrl+C", role: "copy" },
        { label: "Вставить", accelerator: "CmdOrCtrl+V", role: "paste" },
        { label: "Выделить всё", accelerator: "CmdOrCtrl+A", role: "selectAll" },
      ],
    },
    {
      label: "Вид",
      submenu: [
        { label: "На весь экран", accelerator: "F11", click: () => mainWindow?.setFullScreen(!mainWindow?.isFullScreen()) },
        ...(isDev ? [{ label: "Инструменты разработчика", accelerator: "F12" as Electron.Accelerator, click: () => mainWindow?.webContents.toggleDevTools() }] : []),
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: !isDev,
    },
    title: "Smart Schedule",
    backgroundColor: "#0F0F0F",
    show: false,
    center: true,
    icon: path.join(__dirname, "..", "assets", "icon.png"),
  });

  mainWindow.loadURL(`http://localhost:${PORT}`);

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  buildMenu();
}

app.whenReady().then(async () => {
  if (!isDev) {
    try {
      await startProductionServer();
      await waitForServer();
    } catch (err) {
      dialog.showErrorBox(
        "Ошибка запуска Smart Schedule",
        `Не удалось запустить локальный сервер:\n${err}\n\nПопробуйте перезапустить приложение.`
      );
      app.quit();
      return;
    }
  } else {
    try {
      await waitForServer();
    } catch {
      console.error("Dev server not running. Start it with: tsx server.ts");
      app.quit();
      return;
    }
  }

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (serverProcess) {
    serverProcess.kill("SIGTERM");
    serverProcess = null;
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (serverProcess) {
    serverProcess.kill("SIGTERM");
    serverProcess = null;
  }
});
