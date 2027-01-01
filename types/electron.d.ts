export interface DesktopDownloadCompletedPayload {
  fileName: string;
  savedPath: string;
}

export interface DesktopNotificationPayload {
  title: string;
  body: string;
  silent?: boolean;
}

export interface DesktopSaveDialogOptions {
  title?: string;
  defaultPath?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
}

export interface DesktopOpenDialogOptions {
  title?: string;
  defaultPath?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
  properties?: Array<
    | "openFile"
    | "openDirectory"
    | "multiSelections"
    | "showHiddenFiles"
    | "createDirectory"
  >;
}

export type AppUpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "not-available"
  | "downloading"
  | "downloaded"
  | "error"
  | "unsupported";

export interface AppUpdateState {
  status: AppUpdateStatus;
  currentVersion: string;
  availableVersion?: string;
  releaseName?: string;
  releaseDate?: string;
  releaseNotes?: string;
  downloadPercent?: number;
  transferredBytes?: number;
  totalBytes?: number;
  bytesPerSecond?: number;
  errorMessage?: string;
  lastCheckedAt?: string;
  isManualCheck?: boolean;
}

export interface CpdsDesktopApi {
  isElectron: boolean;
  platform: string;

  openPath: (
    filePath: string
  ) => Promise<{ success: boolean; error?: string }>;
  showItemInFolder: (filePath: string) => Promise<void>;

  showSaveDialog: (
    options: DesktopSaveDialogOptions
  ) => Promise<{ canceled: boolean; filePath?: string }>;
  showOpenDialog: (
    options: DesktopOpenDialogOptions
  ) => Promise<{ canceled: boolean; filePaths: string[] }>;

  showNotification: (payload: DesktopNotificationPayload) => Promise<void>;
  setProgressBar: (progress: number) => Promise<void>;
  quitApp: () => Promise<void>;

  // Auto-updater
  getUpdateState: () => Promise<AppUpdateState>;
  checkForUpdates: () => Promise<AppUpdateState>;
  downloadUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
  onUpdateState: (callback: (state: AppUpdateState) => void) => () => void;

  onDownloadCompleted: (
    callback: (data: DesktopDownloadCompletedPayload) => void
  ) => () => void;
  onSearchQuery: (callback: (query: string) => void) => () => void;
  onNavigate: (callback: (route: string) => void) => () => void;
}

declare global {
  interface Window {
    cpdsDesktop?: CpdsDesktopApi;
  }
}
