"use strict";
const electron = require("electron");
const IPC = {
  fileOpen: "file:open",
  fileSave: "file:save",
  filePickSavePath: "file:pickSavePath",
  fileSaveWord: "file:saveWord",
  fileExportPdf: "file:exportPdf",
  filePrint: "file:print",
  imageOpen: "image:open",
  menuAction: "menu:action",
  setMenuLang: "menu:setLang",
  // Unsaved-changes guard on window close.
  docDirty: "doc:dirty",
  saveForClose: "doc:saveForClose",
  saveForCloseResult: "doc:saveForCloseResult",
  // Crash-recovery autosave store (in userData).
  recoveryWrite: "recovery:write",
  recoveryDelete: "recovery:delete",
  recoveryList: "recovery:list",
  recoveryWriteImage: "recovery:writeImage",
  recoveryClear: "recovery:clear",
  // Recent documents / documents opened by the OS ("Open with", menu).
  recentList: "recent:list",
  recentOpen: "recent:open",
  recentClear: "recent:clear",
  openFromOS: "file:openFromOS",
  openDropped: "file:openDropped",
  rendererReady: "app:rendererReady",
  updateState: "update:state",
  updateGet: "update:get",
  updateAct: "update:act",
  projectCurrent: "project:current",
  projectChoose: "project:choose",
  projectRecent: "project:recent",
  projectOpen: "project:open",
  projectClose: "project:close",
  projectReveal: "project:reveal",
  projectOpenDoc: "project:openDoc",
  projectChanged: "project:changed",
  claimDocId: "version:claimDocId",
  versionList: "version:list",
  versionRead: "version:read",
  versionName: "version:name",
  versionDelete: "version:delete",
  setSpellcheck: "app:setSpellcheck",
  logError: "app:logError"
};
const langArg = process.argv.find((a) => a.startsWith("--docdev-lang="));
const api = {
  initialLang: langArg?.endsWith("=en") ? "en" : "ko",
  openFile: () => electron.ipcRenderer.invoke(IPC.fileOpen),
  saveFile: (path, contents, force) => electron.ipcRenderer.invoke(IPC.fileSave, path, contents, force),
  pickSavePath: (suggestedName) => electron.ipcRenderer.invoke(IPC.filePickSavePath, suggestedName),
  saveWord: (suggestedName, contents) => electron.ipcRenderer.invoke(IPC.fileSaveWord, suggestedName, contents),
  exportPdf: (suggestedName, html, lang) => electron.ipcRenderer.invoke(IPC.fileExportPdf, suggestedName, html, lang),
  print: (html) => electron.ipcRenderer.invoke(IPC.filePrint, html),
  openImage: () => electron.ipcRenderer.invoke(IPC.imageOpen),
  // The path comes from the dropped File itself (webUtils), never from page
  // script, so a page can't make the main process read or allow any path.
  openDroppedFile: async (file) => {
    const path = electron.webUtils.getPathForFile(file);
    if (!path) return { canceled: false, error: "NOPATH" };
    return electron.ipcRenderer.invoke(IPC.openDropped, path);
  },
  setMenuLang: (lang) => electron.ipcRenderer.send(IPC.setMenuLang, lang),
  onMenuAction: (handler) => {
    const listener = (_e, action) => handler(action);
    electron.ipcRenderer.on(IPC.menuAction, listener);
    return () => electron.ipcRenderer.removeListener(IPC.menuAction, listener);
  },
  setDirty: (dirty) => electron.ipcRenderer.send(IPC.docDirty, dirty),
  onSaveForClose: (handler) => {
    const listener = () => handler();
    electron.ipcRenderer.on(IPC.saveForClose, listener);
    return () => electron.ipcRenderer.removeListener(IPC.saveForClose, listener);
  },
  saveForCloseResult: (saved) => electron.ipcRenderer.send(IPC.saveForCloseResult, saved),
  recoveryWrite: (id, json) => electron.ipcRenderer.invoke(IPC.recoveryWrite, id, json),
  recoveryDelete: (id) => electron.ipcRenderer.invoke(IPC.recoveryDelete, id),
  recoveryWriteImage: (id, index, dataUri) => electron.ipcRenderer.invoke(IPC.recoveryWriteImage, id, index, dataUri),
  recoveryList: () => electron.ipcRenderer.invoke(IPC.recoveryList),
  recoveryClear: () => electron.ipcRenderer.invoke(IPC.recoveryClear),
  recentList: () => electron.ipcRenderer.invoke(IPC.recentList),
  openRecent: (path) => electron.ipcRenderer.invoke(IPC.recentOpen, path),
  clearRecent: () => electron.ipcRenderer.invoke(IPC.recentClear),
  onOpenFromOS: (handler) => {
    const listener = (_e, res) => handler(res);
    electron.ipcRenderer.on(IPC.openFromOS, listener);
    return () => electron.ipcRenderer.removeListener(IPC.openFromOS, listener);
  },
  rendererReady: () => electron.ipcRenderer.send(IPC.rendererReady),
  setSpellcheck: (on) => electron.ipcRenderer.send(IPC.setSpellcheck, on),
  updateGet: () => electron.ipcRenderer.invoke(IPC.updateGet),
  updateAct: (action) => electron.ipcRenderer.send(IPC.updateAct, action),
  onUpdateState: (handler) => {
    const listener = (_e, state) => handler(state);
    electron.ipcRenderer.on(IPC.updateState, listener);
    return () => electron.ipcRenderer.removeListener(IPC.updateState, listener);
  },
  projectCurrent: () => electron.ipcRenderer.invoke(IPC.projectCurrent),
  projectChoose: () => electron.ipcRenderer.invoke(IPC.projectChoose),
  projectRecent: () => electron.ipcRenderer.invoke(IPC.projectRecent),
  projectOpen: (path) => electron.ipcRenderer.invoke(IPC.projectOpen, path),
  projectClose: () => electron.ipcRenderer.invoke(IPC.projectClose),
  projectReveal: () => electron.ipcRenderer.invoke(IPC.projectReveal),
  projectOpenDoc: (path) => electron.ipcRenderer.invoke(IPC.projectOpenDoc, path),
  onProjectChanged: (handler) => {
    const listener = (_e, error) => handler(error);
    electron.ipcRenderer.on(IPC.projectChanged, listener);
    return () => electron.ipcRenderer.removeListener(IPC.projectChanged, listener);
  },
  claimDocId: (path, docId) => electron.ipcRenderer.invoke(IPC.claimDocId, path, docId),
  versionList: (path, docId) => electron.ipcRenderer.invoke(IPC.versionList, path, docId),
  versionRead: (docId, id) => electron.ipcRenderer.invoke(IPC.versionRead, docId, id),
  versionName: (path, label, note) => electron.ipcRenderer.invoke(IPC.versionName, path, label, note),
  versionDelete: (docId, id) => electron.ipcRenderer.invoke(IPC.versionDelete, docId, id),
  logError: (message) => electron.ipcRenderer.send(IPC.logError, message)
};
electron.contextBridge.exposeInMainWorld("api", api);
