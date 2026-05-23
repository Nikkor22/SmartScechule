import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("smartSchedule", {
  version: process.env.npm_package_version || "1.0.0",
  platform: process.platform,
});
