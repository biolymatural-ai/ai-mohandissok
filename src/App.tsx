/* eslint-disable */
import React, { useState, useRef, useEffect } from 'react';
import { RenderStyle, AppState, ProcessingOptions, AspectRatio, ImageSize, EnvironmentHDRI } from './types';
import { renderArchitecturalImage, analyzeProjectLayout, transformLayoutTo3D, processSmartCommand } from './services/geminiService';
import { STYLES_CONFIG, LIGHTING_CONFIG, ASPECT_RATIOS, IMAGE_SIZES, ENVIRONMENT_CONFIG, QUICK_COMMANDS } from './constants';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, User, ChevronDown, Mail, Star, Coins, LogOut, LogIn, CheckCircle2, Sparkles,
  Globe, RotateCcw, RotateCw, Download, Edit2, Play, Search, QrCode, X, Sun, Moon
} from 'lucide-react';
import QRCode from 'react-qr-code';
import Sidebar from './components/Sidebar';
import ProjectConfiguration from './components/ProjectConfiguration';
import { ProjectConfig } from './types';
import { translations } from './translations';
import { 
  getCurrentGoogleUser, 
  logoutGoogleUser, 
  loginWithGoogleData, 
  initGoogleIdentityServices, 
  GoogleUser 
} from './services/authService';

const App: React.FC = () => {
  const [language, setLanguage] = useState<'ar' | 'en' | 'fr'>('ar');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('mohandissok_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
    try {
      localStorage.setItem('mohandissok_theme', theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);
  const t = (key: string) => {
    return (translations[language] as any)[key] || key;
  };
  const [state, setState] = useState<AppState & { isEditing: boolean }>({
    originalImage: null,
    processedImage: null,
    isProcessing: false,
    isEditing: false,
    isCADMode: false,
    isCADTo3DMode: false,
    options: {
      style: RenderStyle.MODERNE,
      projectType: 'residential',
      preserveDetails: 90,
      lighting: 'natural',
      aspectRatio: 'AUTO',
      imageSize: '512px',
      environment: 'interior',
      customInstruction: '',
      cameraView: 'top'
    },
    error: null,
    renderedHistory: []
  });

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [projectConfig, setProjectConfig] = useState<ProjectConfig>({
    type: 'residential',
    projectName: '',
    style: 'moderne',
    activeLevelId: 'ground',
    fence: { width: '20', length: '20' },
    levels: [
      {
        id: 'ground',
        name: 'ground',
        offsets: { n: '0', s: '0', e: '0', w: '0' },
        rooms: [],
        door: { side: 'n', position: 50 },
        fenceGate: { side: 'n', position: 30 }
      }
    ]
  });

  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isInteractivePreviewOpen, setIsInteractivePreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [naturalImageDimensions, setNaturalImageDimensions] = useState<{ width: number; height: number; ratio: number } | null>(null);

  const measureImage = (src: string): Promise<{ width: number; height: number; ratio: number }> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 1;
        const h = img.naturalHeight || 1;
        resolve({ width: w, height: h, ratio: w / h });
      };
      img.onerror = () => {
        resolve({ width: 0, height: 0, ratio: 1 });
      };
      img.src = src;
    });
  };

  useEffect(() => {
    if (state.originalImage) {
      measureImage(state.originalImage).then(dims => {
        setNaturalImageDimensions(dims);
      });
    } else {
      setNaturalImageDimensions(null);
    }
  }, [state.originalImage]);

  // Google Authentication State
  const [currentUser, setCurrentUser] = useState<GoogleUser | null>(getCurrentGoogleUser);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [googleNameInput, setGoogleNameInput] = useState('');
  const [authToast, setAuthToast] = useState<string | null>(null);

  // Initialize Google Identity Services
  useEffect(() => {
    initGoogleIdentityServices((user) => {
      setCurrentUser(user);
      setShowLoginModal(false);
      setAuthToast(t('loggedInSuccessfully'));
      setTimeout(() => setAuthToast(null), 3500);
    });
  }, [language]);

  const handleGoogleSignIn = (email?: string, name?: string) => {
    const targetEmail = (email || googleEmailInput).trim() || 'engineer.pro@gmail.com';
    const targetName = (name || googleNameInput).trim() || targetEmail.split('@')[0];
    const user = loginWithGoogleData(targetEmail, targetName);
    setCurrentUser(user);
    setShowLoginModal(false);
    setGoogleEmailInput('');
    setGoogleNameInput('');
    setAuthToast(t('loggedInSuccessfully'));
    setTimeout(() => setAuthToast(null), 3500);
  };

  const handleGoogleSignOut = () => {
    logoutGoogleUser();
    setCurrentUser(null);
    setShowAccountMenu(false);
    setAuthToast(t('loggedOutSuccessfully'));
    setTimeout(() => setAuthToast(null), 3500);
  };

  // Large file handling and drag-and-drop optimization state
  const [isOptimizingFile, setIsOptimizingFile] = useState(false);
  const [fileProgressMsg, setFileProgressMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [projectHistory, setProjectHistory] = useState<ProjectConfig[]>([]);
  const [projectRedoStack, setProjectRedoStack] = useState<ProjectConfig[]>([]);
  const isInteracting = useRef(false);
  const controlPanelScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = controlPanelScrollRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (el.scrollHeight <= el.clientHeight + 1) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.fixed, [role="dialog"]')) return;
      const tag = target.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tag === 'INPUT' && (target as HTMLInputElement).type === 'number') return;

      // Preserve scrolling inside nested scrollable children (e.g., saved baskets list)
      let node: HTMLElement | null = target;
      while (node && node !== el) {
        const style = window.getComputedStyle(node);
        const canScrollY = (style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1;
        if (canScrollY) {
          const goingDown = e.deltaY > 0;
          const atTop = node.scrollTop <= 0;
          const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
          if ((goingDown && !atBottom) || (!goingDown && !atTop)) return;
        }
        node = node.parentElement;
      }

      const rawDelta =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
            ? e.deltaY * el.clientHeight
            : e.deltaY;

      if (rawDelta === 0) return;

      const scaledDelta = rawDelta * 2.2;
      const atPanelTop = el.scrollTop <= 0;
      const atPanelBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((scaledDelta < 0 && atPanelTop) || (scaledDelta > 0 && atPanelBottom)) return;

      e.preventDefault();
      el.scrollTop = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, el.scrollTop + scaledDelta));
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const pushToHistory = (configToSave: ProjectConfig) => {
    setProjectHistory(prev => [...prev.slice(-30), configToSave]);
    setProjectRedoStack([]);
  };

  const handleUndo = () => {
    if (projectHistory.length === 0) return;
    const prev = projectHistory[projectHistory.length - 1];
    setProjectRedoStack(rs => [projectConfig, ...rs]);
    setProjectHistory(h => h.slice(0, -1));
    setProjectConfig(prev);
  };

  const handleRedo = () => {
    if (projectRedoStack.length === 0) return;
    const next = projectRedoStack[0];
    setProjectHistory(h => [...h, projectConfig]);
    setProjectRedoStack(rs => rs.slice(1));
    setProjectConfig(next);
  };

  const handleConfigChange = (newConfig: ProjectConfig) => {
    if (!isInteracting.current) {
      pushToHistory(projectConfig);
    }
    setProjectConfig(newConfig);
    if (newConfig.style && newConfig.style !== (state.options.style as any)) {
      setState(prev => ({
        ...prev,
        options: { ...prev.options, style: newConfig.style as any }
      }));
    }
  };

  const runAnalysis = async () => {
    setState(prev => ({ ...prev, isProcessing: true }));
    try {
      const syncedConfig = {
        ...projectConfig,
        style: projectConfig.style || state.options.style || 'moderne',
      };
      const result = await analyzeProjectLayout(syncedConfig, language);
      setProjectConfig(prev => ({ ...prev, analysisResult: result }));
      setAnalysisResult(result);
      setShowSummaryModal(true);
    } catch (err) {
      handleError(err);
    } finally {
      setState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const processUploadedFile = async (file: File) => {
    if (!file) return;
    setIsOptimizingFile(true);
    setFileProgressMsg(language === 'ar' ? 'جاري قراءة وتحسين المخطط الهندسي...' : language === 'fr' ? 'Traitement du plan architectural...' : 'Processing architectural blueprint...');
    try {
      const { processArchitecturalFile } = await import('./utils/fileProcessor');
      const result = await processArchitecturalFile(file, (p) => {
        setFileProgressMsg(p.message);
      });
      const dims = await measureImage(result.base64);
      setNaturalImageDimensions(dims);
      setState(prev => ({ 
        ...prev, 
        originalImage: result.base64, 
        processedImage: null,
        error: null,
        options: {
          ...prev.options,
          aspectRatio: 'AUTO' as AspectRatio
        }
      }));
    } catch (err: any) {
      console.error("Blueprint file processing error:", err);
      setState(prev => ({ 
        ...prev, 
        error: err?.message || (language === 'ar' ? 'تعذر معالجة الملف، يرجى المحاولة بصيغة أخرى.' : language === 'fr' ? 'Échec du traitement du fichier' : 'Failed to process file')
      }));
    } finally {
      setIsOptimizingFile(false);
      setFileProgressMsg('');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
      // Reset input value to allow re-uploading the same file if needed
      e.target.value = '';
    }
  };

  const startProcessing = async (mode: 'render' | 'transform' = 'render') => {
    if (!state.originalImage) {
      const errorMsg = language === 'ar' 
        ? "يرجى أولاً رفع مخطط أو صورة للمشروع باستخدام منطقة (رفع مشروعك) لتتم المعالجة!"
        : language === 'fr'
        ? "Veuillez d'abord télécharger un plan ou une image de projet via la zone (Téléchargez votre projet)!"
        : "Please first upload a plan or a project image using the (Upload your project) area to proceed!";
      setState(prev => ({ ...prev, error: errorMsg }));
      return;
    }

    setState(prev => ({ ...prev, isProcessing: true, error: null }));
    try {
      const result = mode === 'transform' 
        ? await transformLayoutTo3D(state.originalImage, state.options, projectConfig, language)
        : await renderArchitecturalImage(state.originalImage, state.options, projectConfig, language);
        
      setState(prev => ({ 
        ...prev, 
        processedImage: result, 
        isProcessing: false,
        renderedHistory: [result, ...(prev.renderedHistory || [])].slice(0, 5)
      }));
    } catch (err: any) {
      handleError(err);
    }
  };

  const handleError = (err: any) => {
    let errorMessage = err.message || String(err);
    const errorString = (err.message || "" + String(err)).toUpperCase();
    
    if (errorMessage === 't_API_KEY_INVALID' || errorString.includes('API_KEY_INVALID') || errorString.includes('API KEY NOT FOUND') || errorString.includes('INVALID_ARGUMENT') || errorString.includes('API_KEY') || errorString.includes('API KEY') || errorString.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') || errorString.includes('UNAUTHENTICATED') || errorString.includes('AUTHENTICATION CREDENTIALS')) {
      errorMessage = t('t_API_KEY_INVALID');
    } else if (errorMessage === 't_MODEL_OVERBURDENED' || errorString.includes('UNAVAILABLE') || errorString.includes('503') || errorString.includes('HIGH DEMAND') || errorString.includes('OVERBURDENED')) {
      errorMessage = t('t_MODEL_OVERBURDENED');
    } else if (errorMessage === 't_RESOURCE_EXHAUSTED' || errorString.includes('RESOURCE_EXHAUSTED') || errorString.includes('429') || errorString.includes('SPEND CAP')) {
      errorMessage = t('t_RESOURCE_EXHAUSTED');
    } else if (errorMessage.includes("Requested entity was not found")) {
      errorMessage = language === 'ar' ? "يرجى التأكد من اختيار مفتاح API صالح من مشروع مدفوع." : language === 'fr' ? "Veuillez vérifier qu'une clé API valide est configurée dans AI Studio." : "Please ensure you configure a valid API key in AI Studio Secrets Settings.";
    } else {
      errorMessage = t(errorMessage);
    }
    
    setState(prev => ({ ...prev, error: errorMessage, isProcessing: false }));
  };

  const setOption = <K extends keyof ProcessingOptions>(key: K, value: ProcessingOptions[K]) => {
    setState(prev => ({
      ...prev,
      options: { ...prev.options, [key]: value }
    }));
    if (key === 'style') {
      setProjectConfig(prev => ({ ...prev, style: value as string }));
    }
  };

  const lastAutoCommandRef = useRef<string>('');
  const latestCommandRef = useRef<string>('');

  useEffect(() => {
    const raw = (state.options.customInstruction || '').trim();
    latestCommandRef.current = raw;
    if (!raw) {
      lastAutoCommandRef.current = '';
      return;
    }
    if (raw.length < 3 || raw === lastAutoCommandRef.current) return;

    const timer = window.setTimeout(async () => {
      if (latestCommandRef.current !== raw || raw === lastAutoCommandRef.current) return;
      lastAutoCommandRef.current = raw;
      try {
        const result = await processSmartCommand(raw, language, state.options, projectConfig.type);
        if (latestCommandRef.current !== raw) return;
        if (result?.updates && Object.keys(result.updates).length > 0) {
          setState(prev => ({
            ...prev,
            options: {
              ...prev.options,
              ...(result.updates.style ? { style: result.updates.style } : {}),
              ...(result.updates.lighting ? { lighting: result.updates.lighting } : {}),
              ...(result.updates.environment ? { environment: result.updates.environment } : {}),
              ...(result.updates.imageSize ? { imageSize: result.updates.imageSize } : {}),
              ...(result.updates.aspectRatio ? { aspectRatio: result.updates.aspectRatio } : {})
            }
          }));
          if (result.updates.style) {
            setProjectConfig(prev => ({ ...prev, style: result.updates.style as string }));
          }
        }
      } catch {
        // Silently ignore background auto-parse failures; the raw command is always sent directly on render.
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [state.options.customInstruction, language, projectConfig.type]);

  return (
    <div className={`min-h-screen flex flex-col font-['Cairo'] transition-colors duration-200 ${theme === 'light' ? 'bg-[#f1f5f9] text-slate-900' : 'bg-[#020617] text-slate-100'}`} dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <header className="min-h-16 py-2 md:py-0 glass sticky top-0 z-50 flex flex-col md:flex-row items-center px-4 md:px-8 justify-between border-b border-white/5 gap-3">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-9 h-9 md:w-10 md:h-10 bg-blue-600 text-white keep-white-text rounded-xl flex items-center justify-center font-black text-base md:text-xl shadow-lg shadow-blue-900/30">V</div>
          <div className="leading-tight">
            <h1 className={`text-sm md:text-lg font-bold bg-clip-text text-transparent tracking-tight ${theme === 'light' ? 'bg-gradient-to-r from-slate-900 to-blue-700' : 'bg-gradient-to-r from-white to-slate-400'}`}>{t('appName')}</h1>
            <p className="hidden md:block text-[8px] text-blue-400 font-bold uppercase tracking-[0.2em]">Architectural Pro Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3 order-last md:order-none flex-wrap justify-center">
          <div
            role="group"
            aria-label={language === 'ar' ? 'مظهر الواجهة' : language === 'fr' ? 'Thème d’affichage' : 'Display theme'}
            className="theme-switcher flex items-center gap-1 bg-[#1e293b]/80 backdrop-blur-md p-1 rounded-full border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]"
          >
            <button
              id="btn_theme_dark"
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              title={t('darkMode')}
              className={`keep-theme-btn flex items-center gap-1 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-[9px] md:text-[11px] font-black transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-900/40'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              <Moon className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
              <span>{language === 'ar' ? 'داكن' : t('darkMode')}</span>
            </button>
            <button
              id="btn_theme_light"
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              title={t('lightMode')}
              className={`keep-theme-btn flex items-center gap-1 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-[9px] md:text-[11px] font-black transition-all cursor-pointer ${
                theme === 'light'
                  ? 'bg-amber-400 text-slate-950 shadow-sm shadow-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Sun className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
              <span>{language === 'ar' ? 'فاتح' : t('lightMode')}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 bg-[#1e293b]/80 backdrop-blur-md px-3 md:px-4 py-1.5 md:py-2 rounded-full border border-blue-500/20 transition-all shadow-[0_0_15px_rgba(59,130,246,0.1)] group">
            <Globe className="w-3 h-3 md:w-4 md:h-4 text-blue-400 group-hover:rotate-12 transition-transform" />
            <div className="w-[1px] h-3 bg-white/10 mx-1" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-transparent text-[9px] md:text-xs font-black text-white outline-none cursor-pointer appearance-none px-1"
            >
              <option value="ar" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f172a]'}>AR</option>
              <option value="en" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f172a]'}>EN</option>
              <option value="fr" className={theme === 'light' ? 'bg-white text-slate-900' : 'bg-[#0f172a]'}>FR</option>
            </select>
            <div className="w-[1px] h-3 bg-white/10 mx-1" />
            <button 
              disabled={projectHistory.length === 0}
              onClick={handleUndo}
              className={`text-yellow-400 ${projectHistory.length === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:scale-110 active:scale-95'}`}
              title="Undo"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={5} />
            </button>
            <button 
              disabled={projectRedoStack.length === 0}
              onClick={handleRedo}
              className={`text-yellow-400 ${projectRedoStack.length === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:scale-110 active:scale-95'}`}
              title="Redo"
            >
              <RotateCw className="w-4 h-4" strokeWidth={5} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4 text-white w-full md:w-auto justify-between md:justify-end">
          {state.processedImage && (
            <div className="flex gap-2">
               <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 bg-blue-600/20 hover:bg-blue-600/40 text-white text-[10px] uppercase font-black transition-all rounded-none"
               >
                 {t('changeImage')}
               </button>
               <button 
                 onClick={() => {const link = document.createElement('a'); link.href = state.processedImage!; link.download = 'render.png'; link.click();}}
                 className="px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/40 text-white text-[10px] uppercase font-black transition-all rounded-none"
               >
                 {t('downloadRender')}
               </button>
            </div>
          )}
          {currentUser ? (
            <div className="relative">
              <button 
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className="flex items-center gap-1.5 md:gap-2.5 bg-blue-600/10 hover:bg-blue-600/20 px-2.5 md:px-4 py-1.5 md:py-2 border border-blue-500/30 transition-all text-xs shadow-lg shadow-blue-500/5 group"
              >
                {currentUser.picture ? (
                  <img 
                    src={currentUser.picture} 
                    alt={currentUser.name} 
                    className="w-6 h-6 md:w-8 md:h-8 rounded-full object-cover border border-blue-400"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-[10px] md:text-xs font-bold text-white shadow-md">
                    {currentUser.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="hidden md:flex flex-col items-start leading-none text-right">
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-blue-400 font-black uppercase tracking-widest">{t('myAccount')}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <span className="text-[11px] font-bold text-white max-w-[110px] truncate">{currentUser.name}</span>
                </div>
                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${showAccountMenu ? 'rotate-180' : ''}`} />
              </button>

              {showAccountMenu && (
                <>
                  <div className="fixed inset-0 z-[190]" onClick={() => setShowAccountMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="fixed md:absolute md:top-auto md:left-0 md:mt-3 top-24 left-4 right-4 mx-auto w-auto md:w-[400px] bg-[#0c1322]/95 backdrop-blur-2xl border border-blue-500/30 rounded-2xl p-6 shadow-2xl shadow-blue-950/60 z-[200] overflow-hidden"
                  >
                    <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 blur-[60px] rounded-full pointer-events-none" />
                    
                    <button 
                      onClick={() => setShowAccountMenu(false)}
                      className="absolute top-3 left-3 p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-all z-20"
                      title={t('close')}
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <div className="relative space-y-4">
                      {/* User Header in Dropdown */}
                      <div className="flex items-center gap-3 pb-3 border-b border-white/10">
                        {currentUser.picture ? (
                          <img 
                            src={currentUser.picture} 
                            alt={currentUser.name} 
                            className="w-12 h-12 rounded-full object-cover border-2 border-blue-500"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-base font-bold text-white shadow-lg">
                            {currentUser.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-white truncate">{currentUser.name}</h4>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                            </svg>
                            <span className="text-[10px] text-emerald-400 font-bold">{t('connectedWithGoogle')}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-blue-400" /> {t('googleEmail')}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-200 break-all bg-white/5 px-3 py-2 rounded-lg border border-white/5">{currentUser.email}</span>
                      </div>

                      <div className="flex flex-col gap-1 pt-2 border-t border-white/10">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 text-amber-500" /> {t('activePlan')}
                        </span>
                        <div className="flex items-center justify-between bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/20">
                          <span className="text-xs font-bold text-amber-300">{currentUser.plan}</span>
                          <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded">Pro</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 pt-2 border-t border-white/10">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5 text-blue-400" /> {t('renderCredits')}
                        </span>
                        <div className="flex items-center justify-between bg-blue-500/10 px-3 py-2 rounded-lg border border-blue-500/20">
                          <span className="text-xs font-black text-white">{currentUser.points.toLocaleString()} {t('points')}</span>
                          <div className="px-2 py-0.5 bg-blue-500/30 border border-blue-400/40 rounded text-[9px] font-black text-blue-200">نشط</div>
                        </div>
                      </div>

                      <button 
                        onClick={handleGoogleSignOut}
                        className="w-full mt-4 py-2.5 bg-red-500/10 hover:bg-red-500 hover:text-white text-red-400 border border-red-500/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-red-500/20"
                      >
                        <LogOut className="w-4 h-4" /> {t('logout')}
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </div>
          ) : (
            <button 
              onClick={() => setShowLoginModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-3 md:px-4 py-2 rounded-xl transition-all text-xs font-bold shadow-lg shadow-blue-600/30 hover:scale-[1.02] active:scale-[0.98] border border-blue-400/30"
            >
              <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{t('signInWithGoogle')}</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col xl:flex-row overflow-x-hidden overflow-y-auto xl:overflow-hidden">
        <div className="w-full xl:w-[22%] shrink-0 border-b xl:border-b-0 xl:border-l border-white/5 xl:h-full bg-[#020617] flex flex-col">
          <div ref={controlPanelScrollRef} className="flex-1 overflow-y-auto p-4 md:p-5 control-panel-scrollbar">
            <ProjectConfiguration 
              config={projectConfig} 
              onChange={handleConfigChange}
              options={state.options}
              setOption={setOption}
              onPreviewUpdate={(newConf) => {
                setProjectConfig(newConf);
                if (newConf.referencePlanImage) {
                  setState(prev => ({
                    ...prev,
                    processedImage: newConf.referencePlanImage,
                    renderedHistory: [newConf.referencePlanImage, ...(prev.renderedHistory || []).filter(x => x !== newConf.referencePlanImage)].slice(0, 5)
                  }));
                }
              }}
              isPreviewOpen={isInteractivePreviewOpen}
              onInteractionStart={() => { isInteracting.current = true; pushToHistory(projectConfig); }}
              onInteractionEnd={() => { isInteracting.current = false; }}
              onAnalyze={runAnalysis}
              isAnalyzing={state.isProcessing}
              language={language}
              isSummaryOpen={showSummaryModal}
              onSummaryClose={() => setShowSummaryModal(false)}
              onSummaryOpen={() => setShowSummaryModal(true)}
              onUndo={handleUndo}
              canUndo={projectHistory.length > 0}
              onRedo={handleRedo}
              canRedo={projectRedoStack.length > 0}
            />
          </div>
        </div>

        <div className="flex-1 p-4 md:p-8 lg:overflow-y-auto flex flex-col gap-6 md:gap-8 items-center bg-[#000] w-full">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
          
          {!state.originalImage ? (
            <div className="w-full max-w-[1075px] flex flex-col gap-2.5 xl:gap-4">
              {/* إعدادات أبعاد صورة الرندر وتحويل المخطط في أعلى خانة رفع المشروع */}
              <div className="w-full bg-slate-900 border border-white/10 p-2 xl:p-3.5 rounded-xl flex flex-col md:flex-row items-center justify-between gap-2 xl:gap-3 shadow-lg">
                <div className="flex items-center gap-2 xl:gap-2.5">
                  <span className="w-2 h-2 xl:w-2.5 xl:h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-sm shadow-cyan-400/50" />
                  <div className="flex flex-col">
                    <span className="text-[11px] xl:text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
                      <span>📐</span>
                      <span>{language === 'ar' ? 'إعدادات أبعاد صورة الرندر وتحويل المخطط' : t('renderAspectRatio')}</span>
                    </span>
                    <span className="text-[9px] xl:text-[10px] text-slate-400">
                      {language === 'ar' ? 'اختر الأبعاد المطلوبة قبل أو بعد رفع المخطط' : language === 'fr' ? 'Sélectionnez le format cible pour le rendu et l’extrusion 3D' : 'Select target aspect ratio for rendering and 3D plan extrusion'}
                    </span>
                  </div>
                  <span className="text-[9px] xl:text-[10px] text-cyan-400 font-mono font-bold bg-cyan-500/10 px-2 py-0.5 xl:px-2.5 xl:py-1 rounded border border-cyan-500/20 ml-1">
                    {state.options.aspectRatio === 'AUTO' || state.options.aspectRatio === 'auto'
                      ? (naturalImageDimensions ? `${naturalImageDimensions.width}×${naturalImageDimensions.height} (${t('AUTO')})` : t('AUTO'))
                      : state.options.aspectRatio}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 xl:gap-1.5 w-full md:w-auto">
                  {ASPECT_RATIOS.map(ratio => (
                    <button
                      key={ratio.id}
                      id={`btn_aspect_${ratio.id}`}
                      onClick={() => setOption('aspectRatio', ratio.id as AspectRatio)}
                      className={`px-2 py-1 xl:px-3 xl:py-2 rounded-lg border text-[10px] xl:text-xs font-bold transition-all flex items-center justify-center gap-1 xl:gap-1.5 cursor-pointer ${
                        state.options.aspectRatio === ratio.id 
                          ? 'border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400/40 shadow-sm' 
                          : 'border-white/5 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:border-white/10'
                      }`}
                    >
                      <span className="text-xs xl:text-sm">{ratio.icon}</span>
                      <span className="font-mono text-[10px] xl:text-[11px]">{t(ratio.id)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* خانة رفع المشروع - تم تقليص ارتفاعها إلى النصف في وضع الهاتف واللوح */}
              <div 
                onClick={() => !isOptimizingFile && fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) processUploadedFile(file);
                }}
                className={`upload-dropzone w-full min-h-[190px] md:min-h-[230px] xl:min-h-[460px] py-4 xl:py-10 flex flex-col items-center justify-center border-2 border-dashed transition-all cursor-pointer group rounded-xl relative overflow-hidden ${
                  isDragging
                    ? 'border-blue-500 bg-blue-500/10 scale-[1.01]'
                    : 'border-white/10 bg-white/5 hover:bg-white/[0.08] hover:border-blue-500/40'
                }`}
              >
                {isOptimizingFile ? (
                  <div className="flex flex-col items-center gap-2 xl:gap-4 px-4 text-center animate-in fade-in duration-300">
                    <div className="w-10 h-10 md:w-12 md:h-12 xl:w-20 xl:h-20 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin flex items-center justify-center">
                      <div className="w-5 h-5 xl:w-8 xl:h-8 rounded-full bg-blue-500/20 animate-pulse" />
                    </div>
                    <h4 className="text-sm md:text-base xl:text-xl font-bold text-white tracking-wide">{fileProgressMsg || (language === 'ar' ? 'جاري معالجة وتجهيز المخطط...' : language === 'fr' ? 'Traitement du plan...' : 'Processing blueprint...')}</h4>
                    <p className="text-[10px] xl:text-xs text-slate-400 font-mono">{language === 'ar' ? 'يتم تحسين الأبعاد والمتجهات لتسريع الرندر' : language === 'fr' ? 'Optimisation des dimensions pour un rendu rapide' : 'Optimizing dimensions for ultra-fast rendering'}</p>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 md:w-12 md:h-12 xl:w-20 xl:h-20 rounded-xl xl:rounded-2xl bg-blue-600/10 flex items-center justify-center mb-2 xl:mb-5 group-hover:scale-110 transition-transform border border-blue-500/20">
                      <svg className="w-5 h-5 md:w-6 md:h-6 xl:w-10 xl:h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                    </div>
                    <h3 className="text-base md:text-lg xl:text-3xl font-black mb-1 xl:mb-3">{t('uploadProject')}</h3>
                    <p className="text-slate-500 text-xs md:text-sm xl:text-base text-center px-4 md:px-12 max-w-lg leading-relaxed">{t('uploadProjectDesc')}</p>
                    <div className="mt-2 xl:mt-4 flex items-center gap-1.5 xl:gap-2 text-[9px] xl:text-[10px] text-slate-400 font-mono bg-white/5 px-2.5 py-1 xl:px-3 xl:py-1.5 border border-white/5 rounded-lg">
                      <span>⚡</span>
                      <span>{language === 'ar' ? 'يدعم السحب والإفلات ومعالجة جميع الملفات مهما يبلغ حجمها' : language === 'fr' ? 'Prend en charge le glisser-déposer et les fichiers de toute taille' : 'Supports drag & drop and files of any size'}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full max-w-[1120px] space-y-2 xl:space-y-4">
              
              {state.error && (
                <div className="p-2 xl:p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold text-center animate-pulse">{state.error}</div>
              )}

              <div className="flex flex-col gap-1.5 xl:gap-2">
                <div className="flex justify-between items-center px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t('originalSketch')}</span>
                    {naturalImageDimensions && (
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        {naturalImageDimensions.width} × {naturalImageDimensions.height} px
                      </span>
                    )}
                  </div>
                  {state.originalImage && (
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[9px] xl:text-[10px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5 bg-blue-500/10 px-2.5 py-1 xl:px-3 xl:py-1.5 rounded-lg border border-blue-500/20 hover:bg-blue-500/20 transition-all cursor-pointer"
                    >
                      <span>📁</span>
                      <span>{language === 'ar' ? 'رفع وتغيير المخطط' : language === 'fr' ? 'Importer / Changer le plan' : 'Upload / Change blueprint'}</span>
                    </button>
                  )}
                </div>

                {/* Aspect Ratio Box Directly Under Upload / Change Blueprint */}
                <div className="w-full bg-slate-900 border border-white/10 p-2 xl:p-3 rounded-xl flex flex-wrap items-center justify-between gap-1.5 xl:gap-3 shadow-md">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    <span className="text-[11px] xl:text-xs font-black uppercase tracking-wider text-slate-200">{t('renderAspectRatio')}</span>
                    <span className="text-[9px] xl:text-[10px] text-cyan-400 font-mono bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      {state.options.aspectRatio === 'AUTO' || state.options.aspectRatio === 'auto'
                        ? (naturalImageDimensions ? `${naturalImageDimensions.width}×${naturalImageDimensions.height} (${t('AUTO')})` : t('AUTO'))
                        : state.options.aspectRatio}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 xl:gap-1.5">
                    {ASPECT_RATIOS.map(ratio => (
                      <button
                        key={ratio.id}
                        id={`btn_aspect_${ratio.id}`}
                        onClick={() => setOption('aspectRatio', ratio.id as AspectRatio)}
                        className={`px-2 py-0.5 xl:px-3 xl:py-1.5 rounded-lg border text-[10px] xl:text-xs font-bold transition-all flex items-center gap-1 xl:gap-1.5 cursor-pointer ${
                          state.options.aspectRatio === ratio.id 
                            ? 'border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400/40 shadow-sm' 
                            : 'border-white/5 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:border-white/10'
                        }`}
                      >
                        <span className="text-xs xl:text-sm">{ratio.icon}</span>
                        <span className="font-mono text-[10px] xl:text-[11px]">{t(ratio.id)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* The adaptive container fitting ALL image dimensions and aspect ratios */}
                <div 
                  className="w-full rounded-2xl overflow-hidden border border-white/10 bg-slate-950/90 shadow-2xl relative flex items-center justify-center p-2 xl:p-4 min-h-[280px] max-h-[46vh] xl:min-h-[540px] xl:max-h-[76vh]" 
                  style={{ 
                    aspectRatio: (state.options.aspectRatio !== 'AUTO' && state.options.aspectRatio !== 'auto')
                      ? state.options.aspectRatio.replace(':', '/')
                      : (naturalImageDimensions ? `${naturalImageDimensions.width} / ${naturalImageDimensions.height}` : 'auto')
                  }}
                >
                  <img 
                    src={state.originalImage} 
                    alt="Backdrop" 
                    className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-15 scale-105 pointer-events-none" 
                  />
                  <img 
                    src={state.originalImage} 
                    alt="Original" 
                    className="absolute inset-0 w-full h-full object-contain p-2 xl:p-4 z-10 rounded-xl shadow-lg transition-transform duration-300" 
                  />
                </div>
              </div>

              {state.renderedHistory && state.renderedHistory.length > 0 && (
                <div className="flex flex-wrap gap-2 xl:gap-3 py-2 xl:py-4 animate-in slide-in-from-bottom duration-500">
                  {state.renderedHistory.map((img, idx) => (
                    <button 
                      key={idx}
                      onClick={() => setState(prev => ({ ...prev, processedImage: img }))}
                      className={`w-10 h-10 xl:w-16 xl:h-16 rounded-lg xl:rounded-xl border-2 overflow-hidden transition-all hover:scale-110 shadow-xl shrink-0 ${state.processedImage === img ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-white/10 hover:border-white/30 bg-black/40'}`}
                    >
                      <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center px-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-blue-500">{t('aiRender')}</span>
                </div>
                <div 
                  className="w-full rounded-2xl overflow-hidden border border-white/10 bg-slate-950/90 shadow-2xl relative flex items-center justify-center p-2 xl:p-4 min-h-[280px] max-h-[46vh] xl:min-h-[540px] xl:max-h-[76vh]" 
                  style={{ 
                    aspectRatio: (state.options.aspectRatio !== 'AUTO' && state.options.aspectRatio !== 'auto')
                      ? state.options.aspectRatio.replace(':', '/')
                      : (naturalImageDimensions ? `${naturalImageDimensions.width} / ${naturalImageDimensions.height}` : 'auto')
                  }}
                >
                  {state.isProcessing ? (
                    <div className="flex flex-col items-center gap-1.5 xl:gap-2 p-4 xl:p-8 text-center">
                      <div className="w-6 h-6 xl:w-8 xl:h-8 border-2 border-blue-500/10 border-t-blue-500 rounded-full animate-spin"></div>
                      <p className="text-[9px] xl:text-[10px] font-bold text-blue-500 uppercase tracking-widest">{t('renderingScene')}</p>
                    </div>
                  ) : state.processedImage ? (
                    <>
                      <img 
                        src={state.processedImage} 
                        alt="Render Backdrop" 
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-15 scale-105 pointer-events-none" 
                      />
                      <img 
                        src={state.processedImage} 
                        alt="Processed" 
                        className="absolute inset-0 w-full h-full object-contain p-2 xl:p-4 z-10 rounded-xl animate-in fade-in duration-1000 shadow-xl" 
                      />
                    </>
                  ) : (
                    <div className="text-center opacity-20">
                       <p className="text-[10px] font-black uppercase tracking-widest">{t('waitingForRender')}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-full xl:w-[30%] shrink-0 border-t xl:border-t-0 xl:border-r border-white/5 xl:h-full bg-[#020617] flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 md:p-5">
            <Sidebar 
              state={state} 
              setOption={setOption} 
              language={language} 
              onStartRender={startProcessing}
              onUndo={handleUndo}
              canUndo={projectHistory.length > 0}
              onRedo={handleRedo}
              canRedo={projectRedoStack.length > 0}
            />
          </div>
        </div>

      </main>

      <footer className="w-full bg-[#020617] border-t border-white/5 py-6 px-4 md:px-8 shrink-0 text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col gap-6 md:flex-row items-center justify-between">
          
          <div className="flex flex-col gap-2 items-center md:items-start text-xs font-bold tracking-wide">
            <span className="text-white/80" dir="ltr">📱 +212 653333564</span>
            <a href="mailto:contact@mohandissok.com" className="hover:text-blue-400 transition-colors">📧 contact@mohandissok.com</a>
            <a href="mailto:info@mohandissok.com" className="hover:text-blue-400 transition-colors">📧 info@mohandissok.com</a>
          </div>

          <div className="flex flex-col items-center justify-center p-2 bg-white rounded-xl gap-1 hover:scale-105 transition-transform cursor-pointer">
            <a href="https://mohandissok.com/" target="_blank" rel="noreferrer" title="Visit mohandissok.com">
              <QRCode value="https://mohandissok.com/" size={64} level="H" />
            </a>
          </div>

          <div className="flex flex-col gap-3 items-center md:items-end text-xs font-bold tracking-widest leading-relaxed">
            <a href="https://mohandissok.com/" target="_blank" rel="noreferrer" className="hover:text-blue-400 transition-colors">🌐 https://mohandissok.com</a>
            <div className="flex items-center gap-4">
              <a href="https://mohandissok.com/syash-alkhswsyh" target="_blank" rel="noreferrer" className="hover:text-blue-400 transition-colors">{t('privacyPolicy')}</a>
              <span className="w-1 h-1 bg-white/20 rounded-full"></span>
              <a href="https://mohandissok.com/shrwt-alastkhdam" target="_blank" rel="noreferrer" className="hover:text-blue-400 transition-colors">{t('termsOfUse')}</a>
            </div>
            <span className="text-[10px] text-slate-600">All rights reserved. (Copyright © [2026] [mohandissok])</span>
          </div>
        </div>
      </footer>

      {/* Google Sign-In Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md" 
              onClick={() => setShowLoginModal(false)} 
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-[#0a0f1d] border border-blue-500/30 rounded-3xl p-6 md:p-8 shadow-2xl shadow-blue-950/80 z-10 overflow-hidden"
            >
              {/* Background ambient glow */}
              <div className="absolute -top-20 -left-20 w-44 h-44 bg-blue-500/20 blur-[80px] rounded-full pointer-events-none" />
              <div className="absolute -bottom-20 -right-20 w-44 h-44 bg-indigo-500/20 blur-[80px] rounded-full pointer-events-none" />

              <button 
                onClick={() => setShowLoginModal(false)}
                className="absolute top-4 left-4 p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-all z-20 cursor-pointer"
                title={t('close')}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center space-y-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-white shadow-xl flex items-center justify-center mx-auto border border-white/20 p-2.5">
                  <svg className="w-full h-full" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-black text-white">{t('signInWithGoogle')}</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {t('googleSignInDescription')}
                </p>
              </div>

              {/* Fast 1-Click Google Sign-In Option */}
              <div className="space-y-4">
                <button
                  onClick={() => handleGoogleSignIn('engineer.pro@gmail.com', 'المهندس المعماري')}
                  className="w-full flex items-center justify-center gap-3 bg-white text-slate-900 hover:bg-slate-100 py-3.5 px-4 rounded-xl font-bold text-xs shadow-xl transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  <span>{t('quickGoogleSignIn')}</span>
                </button>

                {/* Google GSI Auto Button Container */}
                <div id="google-gsi-btn-container" className="flex justify-center" />

                <div className="relative flex items-center justify-center my-3">
                  <div className="border-t border-white/10 w-full" />
                  <span className="bg-[#0a0f1d] px-3 text-[10px] text-slate-500 font-bold uppercase tracking-wider shrink-0">
                    {language === 'ar' ? 'أو أدخل حساب Google الخاص بك' : language === 'fr' ? 'Ou entrez votre compte Google' : 'Or enter your Google account'}
                  </span>
                  <div className="border-t border-white/10 w-full" />
                </div>

                {/* Custom Google Account Input */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (googleEmailInput.trim()) {
                      handleGoogleSignIn(googleEmailInput, googleNameInput);
                    }
                  }} 
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      {t('googleEmail')}
                    </label>
                    <input 
                      type="email" 
                      required
                      value={googleEmailInput} 
                      onChange={(e) => setGoogleEmailInput(e.target.value)}
                      placeholder="example@gmail.com" 
                      className="w-full bg-white/5 border border-white/15 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition-all font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      {t('googleAccountName')}
                    </label>
                    <input 
                      type="text" 
                      value={googleNameInput} 
                      onChange={(e) => setGoogleNameInput(e.target.value)}
                      placeholder={language === 'ar' ? 'الاسم الكامل أو اسم المكتب' : language === 'fr' ? 'Nom complet ou cabinet' : 'Full name or architecture studio'} 
                      className="w-full bg-white/5 border border-white/15 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-xs transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t('signInWithGoogle')}</span>
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Auth Toast Notification */}
      <AnimatePresence>
        {authToast && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[300] bg-[#0c162d]/95 text-white px-5 py-3 rounded-2xl backdrop-blur-xl border border-blue-500/40 shadow-2xl shadow-blue-950/80 flex items-center gap-3 text-xs font-bold"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{authToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
