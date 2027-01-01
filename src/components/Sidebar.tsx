/* eslint-disable */
import React from 'react';
import { Play, RotateCcw, RotateCw, Sparkles, Zap, ShieldCheck, Layers, Crown, Sliders } from 'lucide-react';
import { AppState, ProcessingOptions, ImageSize, EnvironmentHDRI } from '../types';
import { LIGHTING_CONFIG, IMAGE_SIZES, ENVIRONMENT_CONFIG } from '../constants';
import { translations } from '../translations';
import SupportHelpPanel from './SupportHelpPanel';

interface SidebarProps {
  state: AppState;
  setOption: <K extends keyof ProcessingOptions>(key: K, value: ProcessingOptions[K]) => void;
  language: string;
  onStartRender?: (mode?: 'render' | 'transform') => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  state, 
  setOption, 
  language, 
  onStartRender,
  onUndo,
  onRedo,
  canUndo,
  canRedo 
}) => {
  const isRtl = language === 'ar';

  const t = (key: string) => {
    const lang = language as keyof typeof translations;
    return (translations[lang] as any)[key] || key;
  };

  return (
    <aside className="w-full bg-[#020617] border-l border-white/10 p-1.5 xl:p-3 flex flex-col gap-1.5 xl:gap-3 overflow-y-auto">
      {/* Start Render Buttons */}
      <section className="flex flex-col gap-1 xl:gap-2 w-full">
        <div className="grid grid-cols-2 gap-1 xl:gap-2">
          <button 
            id="btn_perform_render"
            onClick={() => onStartRender && onStartRender('render')}
            disabled={state.isProcessing}
            className="py-[6px] sm:py-[4.5px] xl:py-[8px] px-1.5 bg-gradient-to-r from-amber-600 via-yellow-600 to-amber-700 hover:from-amber-500 hover:to-yellow-500 active:scale-95 text-white font-black rounded-none shadow-sm flex items-center justify-center gap-1 xl:gap-2 transition-all text-xs xl:text-lg min-h-[32px] xl:min-h-0 border border-amber-400/30 disabled:opacity-100 cursor-pointer"
          >
            <div className="flex items-center gap-1 xl:gap-2 relative z-10 text-center justify-center">
              <Sparkles className="w-3.5 h-3.5 xl:w-5 xl:h-5 text-white animate-pulse" />
              <span className="tracking-tight font-bold">{t('actionRender')}</span>
            </div>
          </button>

          <button 
            id="btn_transform_layouts"
            onClick={() => onStartRender && onStartRender('transform')}
            disabled={state.isProcessing}
            className="py-[6px] sm:py-[4.5px] xl:py-[8px] px-1.5 bg-gradient-to-r from-amber-600 via-yellow-600 to-amber-700 hover:from-amber-500 hover:to-yellow-500 active:scale-95 text-white font-black rounded-none shadow-sm flex items-center justify-center gap-1 xl:gap-2 transition-all text-xs xl:text-lg min-h-[32px] xl:min-h-0 border border-amber-400/30 disabled:opacity-100 cursor-pointer"
          >
            <div className="flex items-center gap-1 xl:gap-2 relative z-10 text-center justify-center">
              <Zap className="w-3.5 h-3.5 xl:w-5 xl:h-5 text-white" />
              <span className="tracking-tight font-bold">{t('actionTransform')}</span>
            </div>
          </button>
        </div>
      </section>

      {/* AI Pre-render Instructions / Smart Command Bar */}
      <section className="bg-slate-900 border border-white/10 p-1 xl:p-4 rounded-none">
        <h2 className="text-[8.5px] xl:text-[10px] font-black uppercase tracking-widest text-blue-400 mb-0.5 xl:mb-3 flex items-center gap-1 xl:gap-2">
          <span className="text-[10px] xl:text-sm">🪄</span>
          {t('aiGuidance')}
        </h2>
        <textarea
          id="textarea_custom_instruction"
          dir={isRtl ? 'rtl' : 'ltr'}
          value={state.options.customInstruction || ''}
          onChange={(e) => setOption('customInstruction', e.target.value)}
          placeholder={t('customInstructionPlaceholder')}
          className={`w-full h-8 xl:h-24 bg-slate-800 border border-white/5 rounded-none p-1 xl:p-3 text-[9px] xl:text-[11px] text-white outline-none focus:border-blue-500/40 transition-all placeholder:text-slate-500 resize-none ${isRtl ? 'text-right' : 'text-left'}`}
        />
      </section>

      {/* Lighting Section */}
      <section className="bg-slate-900 border border-white/10 p-1 xl:p-3.5 rounded-none">
        <div className="flex items-center justify-between mb-0.5 xl:mb-2">
          <h2 className="text-[8.5px] xl:text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1 xl:gap-2">
            <span className="w-1 h-1 xl:w-1.5 xl:h-1.5 bg-amber-500 rounded-full"></span>
            {t('architecturalLighting')}
          </h2>
          <span className="text-[7px] xl:text-[8.5px] font-bold text-amber-400 bg-amber-500/10 px-1 py-0.2 xl:px-1.5 xl:py-0.5 rounded border border-amber-500/20">{t('fourRealisticModes')}</span>
        </div>
        <div className="grid grid-cols-2 gap-1 xl:gap-1.5">
          {LIGHTING_CONFIG.map(light => {
            const isSelected = state.options.lighting === light.id;
            return (
              <button
                key={light.id}
                id={`btn_light_${light.id}`}
                onClick={() => setOption('lighting', light.id as any)}
                className={`py-0.5 px-1 xl:py-1.5 xl:px-2.5 rounded-md xl:rounded-lg border transition-all ${isRtl ? 'text-right' : 'text-left'} flex flex-col justify-between gap-0.5 xl:gap-1 cursor-pointer relative overflow-hidden group min-h-[26px] xl:min-h-[52px] ${
                  isSelected 
                    ? `${light.activeBg || 'border-amber-500 bg-amber-500/15 text-white'} ring-1 ring-amber-400/40 shadow-sm` 
                    : 'border-white/5 bg-slate-800/40 hover:bg-slate-800/80 text-slate-300 hover:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[10px] xl:text-base p-0.5 bg-white/5 rounded border border-white/10">{light.icon}</span>
                  {isSelected ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24] animate-pulse" />
                  ) : (
                    <span className="text-[6.5px] xl:text-[7.5px] text-slate-400 bg-white/5 px-1 py-0.2 rounded border border-white/5">
                      {language === 'ar' ? light.badge : language === 'fr' ? (light.badgeFr || light.badgeEn) : light.badgeEn}
                    </span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-[8.5px] xl:text-[11px] tracking-tight block leading-none">{t(light.id)}</span>
                  <p className="hidden xl:block text-[8.5px] text-slate-400 leading-none mt-1 line-clamp-1">
                    {t(light.desc)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Environment Section */}
      <section className="bg-slate-900 border border-white/10 p-1 xl:p-3.5 rounded-none">
        <div className="flex items-center justify-between mb-0.5 xl:mb-2">
          <h2 className="text-[8.5px] xl:text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-1 xl:gap-2">
            <span className="w-1 h-1 xl:w-1.5 xl:h-1.5 bg-sky-500 rounded-full"></span>
            {t('environmentPrinciples')}
          </h2>
          <span className="text-[7px] xl:text-[8.5px] font-bold text-sky-400 bg-sky-500/10 px-1 py-0.2 xl:px-1.5 xl:py-0.5 rounded border border-sky-500/20">{t('realisticHdriBackdrops')}</span>
        </div>
        <div className="grid grid-cols-1 gap-1 xl:gap-1.5">
          {ENVIRONMENT_CONFIG.map(env => {
            const isSelected = state.options.environment === env.id;
            return (
              <button
                key={env.id}
                id={`btn_env_${env.id}`}
                onClick={() => setOption('environment', env.id as EnvironmentHDRI)}
                className={`py-0.5 px-1 xl:py-1.5 xl:px-2.5 rounded-md xl:rounded-lg border transition-all ${isRtl ? 'text-right' : 'text-left'} flex flex-col gap-0.5 xl:gap-1 cursor-pointer relative overflow-hidden group min-h-[24px] xl:min-h-[48px] ${
                  isSelected 
                    ? `${env.activeBg || 'border-sky-500 bg-sky-500/15 text-white'} ring-1 ring-sky-400/40 shadow-sm` 
                    : 'border-white/5 bg-slate-800/40 hover:bg-slate-800/80 text-slate-300 hover:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1 xl:gap-1.5">
                    <span className="text-[10px] xl:text-base p-0.5 bg-white/5 rounded border border-white/10">{env.icon}</span>
                    <span className="font-bold text-[9px] xl:text-xs tracking-tight">{t(env.id)}</span>
                  </div>
                  {isSelected ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_#38bdf8] animate-pulse" />
                  ) : (
                    <span className="text-[7px] xl:text-[8px] text-slate-400 bg-white/5 px-1 py-0.2 rounded border border-white/5">
                      {language === 'ar' ? env.badge : language === 'fr' ? (env.badgeFr || env.badgeEn) : env.badgeEn}
                    </span>
                  )}
                </div>
                <p className="hidden xl:block text-[8.5px] text-slate-400 leading-tight line-clamp-1">
                  {t(env.desc)}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Image Size Section */}
      <section className="bg-slate-900 border border-white/10 p-1 xl:p-4 rounded-none shadow-xl">
        <div className="flex items-center justify-between mb-1.5 xl:mb-3.5 pb-0.5 xl:pb-2 border-b border-white/5">
          <div className="flex items-center gap-1 xl:gap-2">
            <div className="w-3.5 h-3.5 xl:w-6 xl:h-6 bg-gradient-to-br from-amber-400 via-purple-500 to-cyan-400 flex items-center justify-center p-[1px] shadow-sm shadow-purple-500/20">
              <div className="w-full h-full bg-slate-950 flex items-center justify-center">
                <Sliders className="w-2 h-2 xl:w-3.5 xl:h-3.5 text-amber-400 animate-pulse" />
              </div>
            </div>
            <h2 className="text-[8.5px] xl:text-[11px] font-black uppercase tracking-wider text-slate-200">
              {t('imageQuality')}
            </h2>
          </div>
          <span className="text-[7.5px] xl:text-[9px] font-mono font-bold px-1 py-0.2 xl:px-2 xl:py-0.5 bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 shadow-sm">
            {state.options.imageSize}
          </span>
        </div>

        <div className="flex flex-col gap-1 xl:gap-2">
          {IMAGE_SIZES.map(size => {
            const isSelected = state.options.imageSize === size.id;
            const sizeData = size as any;

            const renderIcon = () => {
              switch (size.id) {
                case '512px':
                  return <Zap className={`w-2.5 h-2.5 xl:w-4 xl:h-4 transition-transform group-hover:scale-110 ${isSelected ? 'text-white drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]' : 'text-cyan-400'}`} />;
                case '1K':
                  return <Layers className={`w-2.5 h-2.5 xl:w-4 xl:h-4 transition-transform group-hover:scale-110 ${isSelected ? 'text-white drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'text-emerald-400'}`} />;
                case '2K':
                  return <Sparkles className={`w-2.5 h-2.5 xl:w-4 xl:h-4 transition-transform group-hover:scale-110 ${isSelected ? 'text-white drop-shadow-[0_0_8px_rgba(192,132,252,0.8)]' : 'text-purple-400'}`} />;
                case '4K':
                  return <Crown className={`w-2.5 h-2.5 xl:w-4 xl:h-4 transition-transform group-hover:scale-110 ${isSelected ? 'text-white drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'text-amber-400'}`} />;
                default:
                  return <Sparkles className="w-2.5 h-2.5 xl:w-4 xl:h-4 text-white" />;
              }
            };

            return (
              <button
                key={size.id}
                id={`btn_size_${size.id}`}
                onClick={() => setOption('imageSize', size.id as ImageSize)}
                className={`relative group p-1 xl:p-2.5 rounded-none border text-xs transition-all duration-200 flex items-center justify-between cursor-pointer overflow-hidden min-h-[26px] xl:min-h-[52px] ${
                  isSelected 
                    ? `${sizeData.borderActive || 'border-cyan-400'} ${sizeData.bgActive || 'bg-cyan-500/15'} shadow-lg ${sizeData.glow || ''} ring-1 ${sizeData.ring || 'ring-cyan-500/30'}` 
                    : 'border-white/5 bg-slate-800/40 hover:bg-slate-800/90 hover:border-white/20'
                }`}
              >
                {/* شريط علوي ملون متدرج يعكس هوية كل دقة */}
                <div 
                  className={`absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r ${sizeData.gradient || 'from-cyan-500 to-blue-500'} transition-opacity ${
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'
                  }`} 
                />

                <div className="flex items-center gap-1.5 xl:gap-3">
                  <div 
                    className={`w-4 h-4 xl:w-8 xl:h-8 rounded-none flex items-center justify-center transition-all shadow-sm ${
                      isSelected 
                        ? `bg-gradient-to-br ${sizeData.gradient || 'from-cyan-500 to-blue-600'} text-white shadow-md` 
                        : 'bg-slate-800/90 border border-white/5 group-hover:border-white/20 group-hover:scale-105'
                    }`}
                  >
                    {renderIcon()}
                  </div>

                  <div className={`flex flex-col items-start ${isRtl ? 'text-right' : 'text-left'}`}>
                    <div className="flex items-center gap-1 xl:gap-1.5">
                      <span className={`font-black text-[9px] xl:text-xs tracking-tight ${isSelected ? 'text-white' : 'text-slate-200 group-hover:text-white'}`}>
                        {language === 'ar' ? (sizeData.titleAr || t(size.id)) : language === 'fr' ? (sizeData.titleFr || size.name) : (sizeData.titleEn || size.name)}
                      </span>
                      <span className={`text-[7px] xl:text-[9px] font-mono font-bold px-1 py-0.2 xl:px-1.5 border ${
                        isSelected 
                          ? 'bg-black/50 text-white border-white/20' 
                          : 'bg-black/30 text-slate-400 border-white/5'
                      }`}>
                        {sizeData.badge || size.id}
                      </span>
                    </div>
                    <span className="hidden xl:block text-[9px] text-slate-400 group-hover:text-slate-300 leading-tight mt-0.5">
                      {language === 'ar' ? (sizeData.descAr || size.name) : language === 'fr' ? (sizeData.descFr || sizeData.descEn || size.name) : (sizeData.descEn || size.name)}
                    </span>
                  </div>
                </div>

                {/* مؤشر الاختيار الدائري */}
                <div className="flex items-center">
                  <div className={`w-2 h-2 xl:w-3.5 xl:h-3.5 rounded-full border flex items-center justify-center transition-all ${
                    isSelected 
                      ? `${sizeData.borderActive || 'border-cyan-400'} bg-black/40` 
                      : 'border-white/20 group-hover:border-white/40'
                  }`}>
                    {isSelected && (
                      <div className={`w-1 h-1 xl:w-1.5 xl:h-1.5 rounded-full bg-gradient-to-r ${sizeData.gradient || 'from-cyan-400 to-blue-500'} animate-pulse`} />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Automated Support & FAQ Panel */}
      <SupportHelpPanel language={language} />
    </aside>
  );
};

export default Sidebar;
