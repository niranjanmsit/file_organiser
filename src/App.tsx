import { useState, useEffect } from 'react';
import './App.css';

interface DriveInfo {
  name: string;
  path: string;
}

interface SubfolderItem {
  name: string;
  path: string;
  item_count: number;
  preview_files: string[];
}

interface FileItem {
  name: string;
  path: string;
  size_bytes: number;
  extension: string;
  is_image: boolean;
}

interface FolderInfo {
  name: string;
  path: string;
  total_files: number;
  total_folders: number;
  total_size_bytes: number;
  sample_files: string[];
  subfolders: SubfolderItem[];
  files: FileItem[];
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getFileMeta(ext: string) {
  const cleanExt = ext.toLowerCase();
  switch (cleanExt) {
    case 'pdf':
      return { label: 'PDF', bg: '#ef4444', desc: 'PDF Document' };
    case 'doc':
    case 'docx':
      return { label: 'DOC', bg: '#2563eb', desc: 'Word Document' };
    case 'xls':
    case 'xlsx':
    case 'csv':
      return { label: 'XLS', bg: '#10b981', desc: 'Spreadsheet' };
    case 'ppt':
    case 'pptx':
      return { label: 'PPT', bg: '#f97316', desc: 'Presentation' };
    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return { label: 'ZIP', bg: '#8b5cf6', desc: 'Compressed Archive' };
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'webp':
    case 'gif':
    case 'bmp':
    case 'svg':
      return { label: cleanExt.toUpperCase(), bg: '#0284c7', desc: 'Image File' };
    case 'mp4':
    case 'mkv':
    case 'mov':
    case 'avi':
      return { label: 'VID', bg: '#7c3aed', desc: 'Video Clip' };
    case 'mp3':
    case 'wav':
    case 'flac':
      return { label: 'AUD', bg: '#db2777', desc: 'Audio Track' };
    case 'ts':
    case 'tsx':
    case 'js':
    case 'jsx':
    case 'html':
    case 'css':
    case 'json':
    case 'rs':
    case 'py':
      return { label: cleanExt.toUpperCase(), bg: '#d97706', desc: 'Source Code' };
    case 'txt':
    case 'md':
    case 'log':
      return { label: 'TXT', bg: '#475569', desc: 'Text Document' };
    case 'exe':
    case 'msi':
    case 'bat':
    case 'cmd':
      return { label: 'EXE', bg: '#334155', desc: 'Application' };
    default:
      return { label: cleanExt ? cleanExt.toUpperCase().slice(0, 4) : 'FILE', bg: '#475569', desc: 'File' };
  }
}

export default function App() {
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<FolderInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [itemFilter, setItemFilter] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'all' | 'folders' | 'files'>('all');
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    loadDrives();
  }, []);

  async function loadDrives() {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const systemDrives = await invoke<DriveInfo[]>('get_system_drives');
      if (systemDrives && systemDrives.length > 0) {
        setDrives(systemDrives);
      } else {
        fallbackDrives();
      }
    } catch {
      fallbackDrives();
    }
  }

  function fallbackDrives() {
    setDrives([
      { name: 'Drive (C:)', path: 'C:\\' },
      { name: 'Drive (D:)', path: 'D:\\' },
    ]);
  }

  async function inspectPath(path: string, pushHistory: boolean = true) {
    setLoading(true);
    setError(null);
    try {
      let info: FolderInfo | null = null;
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        info = await invoke<FolderInfo>('inspect_folder', { path });
      } catch (invokeErr: any) {
        console.warn('Tauri invoke failed, using browser mock:', invokeErr);
      }

      if (info) {
        setSelectedFolder(info);
      } else {
        // Mock data when tested in browser preview
        const normalized = path.replace(/\\/g, '/');
        const folderName = normalized.split('/').filter(Boolean).pop() || path;
        setSelectedFolder({
          name: folderName,
          path: path,
          total_files: 6,
          total_folders: 4,
          total_size_bytes: 48900000,
          sample_files: ['Invoice_Q4_2026.pdf', 'Design_Mockup.png', 'Architecture.svg', 'Project_Notes.txt'],
          subfolders: [
            { name: 'Documents', path: `${path}\\Documents`, item_count: 12, preview_files: ['report.pdf', 'contract.docx'] },
            { name: 'Photos', path: `${path}\\Photos`, item_count: 24, preview_files: ['sunset.jpg', 'team.png'] },
            { name: 'Projects', path: `${path}\\Projects`, item_count: 8, preview_files: ['App.tsx', 'vite.config.ts'] },
            { name: 'Downloads', path: `${path}\\Downloads`, item_count: 15, preview_files: ['archive.zip', 'setup.exe'] },
          ],
          files: [
            {
              name: 'Design_Mockup.png',
              path: `${path}\\Design_Mockup.png`,
              size_bytes: 2400000,
              extension: 'png',
              is_image: true,
            },
            {
              name: 'App_Architecture.svg',
              path: `${path}\\App_Architecture.svg`,
              size_bytes: 65000,
              extension: 'svg',
              is_image: true,
            },
            {
              name: 'Invoice_Q4_2026.pdf',
              path: `${path}\\Invoice_Q4_2026.pdf`,
              size_bytes: 1420000,
              extension: 'pdf',
              is_image: false,
            },
            {
              name: 'Project_Budget.xlsx',
              path: `${path}\\Project_Budget.xlsx`,
              size_bytes: 980000,
              extension: 'xlsx',
              is_image: false,
            },
            {
              name: 'Release_Archive.zip',
              path: `${path}\\Release_Archive.zip`,
              size_bytes: 14500000,
              extension: 'zip',
              is_image: false,
            },
            {
              name: 'Project_Notes.txt',
              path: `${path}\\Project_Notes.txt`,
              size_bytes: 12400,
              extension: 'txt',
              is_image: false,
            },
          ],
        });
      }

      if (pushHistory && (!history.length || history[history.length - 1] !== path)) {
        setHistory((prev) => [...prev, path]);
      }
    } catch (err: any) {
      setError(err?.toString() || 'Failed to inspect folder');
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenFolderPicker() {
    try {
      let selected: string | string[] | null = null;
      try {
        const { open } = await import('@tauri-apps/plugin-dialog');
        selected = await open({
          directory: true,
          multiple: false,
          title: 'Select Folder to Organise',
        });
      } catch {
        // Fallback for browser
        selected = window.prompt('Enter folder path for browser mock:', 'D:\\Downloads');
      }

      if (selected && typeof selected === 'string') {
        await inspectPath(selected);
      }
    } catch (err: any) {
      setError(err?.toString() || 'Failed to open folder picker');
    }
  }

  function handleGoBack() {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop();
      const previousPath = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      inspectPath(previousPath, false);
    }
  }

  const subfoldersList = selectedFolder?.subfolders || [];
  const filesList = selectedFolder?.files || [];

  const filteredSubfolders = subfoldersList.filter((sub) =>
    sub.name.toLowerCase().includes(itemFilter.toLowerCase())
  );

  const filteredFiles = filesList.filter((file) =>
    file.name.toLowerCase().includes(itemFilter.toLowerCase())
  );

  const pathParts = selectedFolder?.path
    ? selectedFolder.path.split(/[\\/]/).filter(Boolean)
    : [];

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>
            </svg>
          </div>
          <div>
            <h1 className="title">File Organiser</h1>
            <p style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Fast Cross-Platform Desktop Organizer</p>
          </div>
        </div>
        <span className="badge">Tauri v2 + React</span>
      </header>

      {error && <div className="error-banner">{error}</div>}

      {/* Drive Quick Selection */}
      <section className="card">
        <h2 className="section-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="20" height="8" x="2" y="14" rx="2" />
            <path d="M6 18h.01" />
            <path d="M10 18h.01" />
          </svg>
          Quick Select Available Drive
        </h2>
        <div className="drives-grid">
          {drives.map((drive) => (
            <button
              key={drive.path}
              className={`drive-btn ${selectedFolder?.path === drive.path ? 'active' : ''}`}
              onClick={() => inspectPath(drive.path)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="8" x="2" y="14" rx="2" />
                <path d="M6 18h.01" />
                <path d="M10 18h.01" />
              </svg>
              <span>{drive.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Folder Picker Box */}
      <section className="card">
        <div className="picker-box" onClick={handleOpenFolderPicker}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>
            <line x1="12" y1="10" x2="12" y2="16"/>
            <line x1="9" y1="13" x2="15" y2="13"/>
          </svg>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#f1f5f9' }}>
              Choose a Folder from your Desktop or Drives
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.35rem' }}>
              Click to browse your file system or pick any directory to scan
            </p>
          </div>
          <button className="primary-btn" type="button" onClick={(e) => { e.stopPropagation(); handleOpenFolderPicker(); }}>
            Browse Folder
          </button>
        </div>
      </section>

      {/* Loading state */}
      {loading && (
        <div style={{ textAlign: 'center', color: '#94a3b8', padding: '1.5rem' }}>
          <div className="loading-spinner"></div>
          <p style={{ marginTop: '0.75rem' }}>Scanning folder and files...</p>
        </div>
      )}

      {/* Selected Folder View with Visual Thumbnails */}
      {selectedFolder && !loading && (
        <section className="card selected-panel">
          {/* Header with Navigation */}
          <div className="panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {history.length > 1 && (
                <button className="nav-back-btn" onClick={handleGoBack} title="Go back to parent folder">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                  Back
                </button>
              )}
              <h2 className="section-title" style={{ margin: 0 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
                </svg>
                Selected: <span style={{ color: '#60a5fa', marginLeft: '0.35rem' }}>{selectedFolder.name}</span>
              </h2>
            </div>

            {/* View Mode Filter Tabs */}
            <div className="view-mode-tabs">
              <button
                className={`mode-tab ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All ({selectedFolder.total_folders + selectedFolder.total_files})
              </button>
              <button
                className={`mode-tab ${activeTab === 'folders' ? 'active' : ''}`}
                onClick={() => setActiveTab('folders')}
              >
                📁 Folders ({selectedFolder.total_folders})
              </button>
              <button
                className={`mode-tab ${activeTab === 'files' ? 'active' : ''}`}
                onClick={() => setActiveTab('files')}
              >
                📄 Files ({selectedFolder.total_files})
              </button>
            </div>
          </div>

          {/* Interactive Breadcrumb Path Bar */}
          <div className="path-breadcrumbs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            <div className="breadcrumbs-list">
              {pathParts.map((part, index) => {
                const isWindowsDrive = index === 0 && part.includes(':');
                const subPath = pathParts.slice(0, index + 1).join('\\') + (isWindowsDrive && index === 0 ? '\\' : '');
                const isLast = index === pathParts.length - 1;
                return (
                  <span key={subPath} className="crumb-item">
                    <button
                      className={`crumb-btn ${isLast ? 'active' : ''}`}
                      onClick={() => !isLast && inspectPath(subPath)}
                      title={`Navigate to ${subPath}`}
                    >
                      {part}
                    </button>
                    {!isLast && <span className="crumb-sep">›</span>}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Stats Bar */}
          <div className="stats-grid">
            <div
              className={`stat-item stat-item-clickable ${activeTab === 'files' ? 'stat-item-active' : ''}`}
              onClick={() => setActiveTab('files')}
              title="Click to view file thumbnails"
            >
              <div className="stat-value" style={{ color: '#38bdf8' }}>{selectedFolder.total_files}</div>
              <div className="stat-label">Files Present <span>(Show Files)</span></div>
            </div>

            <div
              className={`stat-item stat-item-clickable ${activeTab === 'folders' ? 'stat-item-active' : ''}`}
              onClick={() => setActiveTab('folders')}
              title="Click to view folder thumbnails"
            >
              <div className="stat-value" style={{ color: '#fbbf24' }}>
                {selectedFolder.total_folders}
              </div>
              <div className="stat-label">
                Subfolders <span>(Show Folders)</span>
              </div>
            </div>

            <div
              className={`stat-item stat-item-clickable ${activeTab === 'all' ? 'stat-item-active' : ''}`}
              onClick={() => setActiveTab('all')}
              title="Click to view all items"
            >
              <div className="stat-value">{formatBytes(selectedFolder.total_size_bytes)}</div>
              <div className="stat-label">Total Size <span>(Show All)</span></div>
            </div>
          </div>

          {/* Real-time search filter */}
          {(selectedFolder.total_folders > 0 || selectedFolder.total_files > 0) && (
            <div className="explorer-filter-bar">
              <div className="search-box-wrap">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="text"
                  className="subfolder-search-input"
                  placeholder="Filter thumbnails by name..."
                  value={itemFilter}
                  onChange={(e) => setItemFilter(e.target.value)}
                />
              </div>
              {itemFilter && (
                <button className="clear-filter-btn" onClick={() => setItemFilter('')}>
                  Clear filter
                </button>
              )}
            </div>
          )}

          {/* 1. Subfolders Section - Windows Folder Thumbnails */}
          {(activeTab === 'all' || activeTab === 'folders') && selectedFolder.total_folders > 0 && (
            <div className="subfolders-section">
              <div className="subfolders-header">
                <div className="subfolders-title-wrap">
                  <h3 className="subfolders-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>
                    </svg>
                    Subfolders ({filteredSubfolders.length})
                  </h3>
                  <span className="subfolders-hint">Click any folder thumbnail to navigate into it</span>
                </div>
              </div>

              {filteredSubfolders.length === 0 ? (
                <div className="empty-subfolders">No folders matching "{itemFilter}".</div>
              ) : (
                <div className="windows-folders-grid">
                  {filteredSubfolders.map((subfolder) => (
                    <button
                      key={subfolder.path}
                      className="windows-folder-card"
                      onClick={() => inspectPath(subfolder.path)}
                      title={`Click to open ${subfolder.name} (${subfolder.item_count} items)`}
                    >
                      {/* Windows Folder Thumbnail Graphic */}
                      <div className="windows-folder-graphic">
                        <svg className="windows-folder-svg" viewBox="0 0 88 72" width="76" height="62" fill="none">
                          <path
                            d="M6 14C6 10.6863 8.68629 8 12 8H32L38 14H76C79.3137 14 82 16.6863 82 20V58C82 61.3137 79.3137 64 76 64H12C8.68629 64 6 61.3137 6 58V14Z"
                            fill="#b45309"
                          />

                          {subfolder.item_count > 0 && (
                            <g transform="translate(18, 9) rotate(-5)">
                              <rect width="32" height="36" rx="2.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8" />
                              <line x1="5" y1="7" x2="27" y2="7" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
                              <line x1="5" y1="13" x2="23" y2="13" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
                              <line x1="5" y1="19" x2="17" y2="19" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
                            </g>
                          )}

                          {subfolder.item_count > 1 && (
                            <g transform="translate(36, 11) rotate(6)">
                              <rect width="32" height="34" rx="2.5" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="0.8" />
                              <rect x="4" y="5" width="24" height="16" rx="2" fill="#38bdf8" fillOpacity="0.45" />
                              <circle cx="9" cy="10" r="2.2" fill="#0284c7" />
                              <path d="M5 19L11 13L17 18L21 15L27 19H5Z" fill="#0284c7" />
                            </g>
                          )}

                          <path
                            d="M4 25C4 22.7909 5.79086 21 8 21H80C82.2091 21 84 22.7909 84 25V58C84 62.4183 80.4183 66 76 66H12C7.58172 66 4 62.4183 4 58V25Z"
                            fill="#f59e0b"
                          />

                          <path d="M6 22H82" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>

                        <span className="folder-item-pill">{subfolder.item_count}</span>
                      </div>

                      <div className="windows-folder-meta">
                        <span className="windows-folder-name" title={subfolder.name}>
                          {subfolder.name}
                        </span>
                        <span className="windows-folder-count">
                          {subfolder.item_count === 0
                            ? 'Empty folder'
                            : `${subfolder.item_count} ${subfolder.item_count === 1 ? 'item' : 'items'}`}
                        </span>
                      </div>

                      {subfolder.preview_files && subfolder.preview_files.length > 0 && (
                        <div className="windows-folder-peek-list">
                          {subfolder.preview_files.slice(0, 2).map((item, i) => (
                            <span key={i} className="peek-item">
                              📄 {item}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. Files Section - Windows File Thumbnails */}
          {(activeTab === 'all' || activeTab === 'files') && selectedFolder.total_files > 0 && (
            <div className="subfolders-section files-section">
              <div className="subfolders-header">
                <div className="subfolders-title-wrap">
                  <h3 className="subfolders-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                      <polyline points="14 2 14 8 20 8"/>
                    </svg>
                    Files ({filteredFiles.length})
                  </h3>
                  <span className="subfolders-hint">Showing files with Windows-style visual thumbnails</span>
                </div>
              </div>

              {filteredFiles.length === 0 ? (
                <div className="empty-subfolders">No files matching "{itemFilter}".</div>
              ) : (
                <div className="windows-folders-grid windows-files-grid">
                  {filteredFiles.map((file) => {
                    const meta = getFileMeta(file.extension);

                    return (
                      <div
                        key={file.path}
                        className="windows-file-card"
                        title={`${file.name}\nSize: ${formatBytes(file.size_bytes)}\nType: ${meta.desc}`}
                      >
                        {/* Windows File Thumbnail Graphic */}
                        <div className="windows-file-thumbnail">
                          <div className="doc-thumbnail-graphic">
                            <svg viewBox="0 0 64 74" width="56" height="66" fill="none">
                              {/* Page Body */}
                              <path
                                d="M6 8C6 4.68629 8.68629 2 12 2H42L58 18V66C58 69.3137 55.3137 72 52 72H12C8.68629 72 6 69.3137 6 66V8Z"
                                fill="#f8fafc"
                                stroke="#cbd5e1"
                                strokeWidth="1.2"
                              />
                              {/* Folded Dog-Ear Corner */}
                              <path
                                d="M42 2V14C42 16.2091 43.7909 18 46 18H58"
                                fill="#e2e8f0"
                                stroke="#94a3b8"
                                strokeWidth="1"
                              />
                              {/* Preview Content Lines */}
                              <line x1="14" y1="26" x2="50" y2="26" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                              <line x1="14" y1="34" x2="44" y2="34" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                              <line x1="14" y1="42" x2="48" y2="42" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                              <line x1="14" y1="50" x2="36" y2="50" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                            </svg>

                            {/* Colorful File Type Banner Badge */}
                            <span
                              className="file-type-badge"
                              style={{ backgroundColor: meta.bg }}
                            >
                              {meta.label}
                            </span>
                          </div>
                        </div>

                        {/* File Name & Formatted Size */}
                        <div className="windows-folder-meta">
                          <span className="windows-file-name" title={file.name}>
                            {file.name}
                          </span>
                          <span className="windows-file-size">
                            {formatBytes(file.size_bytes)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Notice when directory is completely empty */}
          {selectedFolder.total_folders === 0 && selectedFolder.total_files === 0 && (
            <div className="empty-subfolders" style={{ padding: '3rem 1rem' }}>
              <p style={{ fontSize: '1.1rem', color: '#cbd5e1' }}>This folder is empty.</p>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
                No files or subdirectories found in {selectedFolder.path}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
