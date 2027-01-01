import React, { useState, useRef, useEffect } from 'react';
import { HelpCircle, MessageSquare, Send, Loader2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

interface SupportHelpPanelProps {
  language: string;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

const FAQ_DATA: Record<'ar' | 'fr' | 'en', FaqItem[]> = {
  ar: [
    {
      id: 'engineer_value',
      question: 'ما هي الإضافة التي يقدمها البرنامج لي كمهندس؟',
      answer: 'يوفر لك البرنامج بيئة جاهزة وسريعة تساعدك على الاستغناء عن برامج الإظهار التقليدية مثل V-Ray، مع تحكم كامل في جودة الصور، وتوليد أفكار تصميمية متنوعة، وحلول عملية للتعامل مع المساحة وتوزيع المكونات بكفاءة.',
    },
    {
      id: 'start',
      question: 'كيف أبدأ في تصميم مشروع سكني أو مزرعة؟',
      answer: 'اختر نوع المشروع من القائمة الجانبية، ثم حدّد أبعاد الأرض وأضف المكونات المطلوبة إلى السلة مع العدد والأبعاد، وبعدها افتح المعاينة أو اضغط على زر التوليد لعرض النتيجة مباشرة.',
    },
    {
      id: 'edit',
      question: 'كيف أعدّل أبعاد أو عدد الغرف والمرافق بعد إضافتها؟',
      answer: 'اضغط مباشرة على أي عنصر داخل السلة لتعديل الطول أو العرض أو الارتفاع أو الكمية في أي لحظة، وسيتم تحديث المساحات والمعاينة تلقائياً.',
    },
    {
      id: 'quality',
      question: 'ما الفرق بين خيارات الجودة (512px، 1K، 2K، 4K)؟',
      answer: 'تناسب دقة 512px و1K المعاينة السريعة والتجربة الأولية، بينما توفر 2K تفاصيل أوضح للعرض الرقمي، وتمنحك 4K أعلى دقة ووضوح للطباعة والمشاركة النهائية.',
    },
    {
      id: 'lighting',
      question: 'كيف أغيّر الإضاءة والخلفية والنمط المعماري للمشروع؟',
      answer: 'اختر النمط المعماري وأجواء الإضاءة ونوع الخلفية المحيطة من لوحة الإعدادات قبل الضغط على زر التوليد لتظهر الصورة بالمظهر والجو المناسبين لك.',
    },
    {
      id: 'remaining_area_bar',
      question: 'ماذا يعني شريط التنبيه الخاص بالمساحة المتبقية؟',
      answer: 'في المشروع السكني يجب ترك ما بين 10% إلى 18% من المساحة للجدران وحركة التنقل، وفي مشروع المزرعة يُخصّص ما بين 25% إلى 35% للممرات وحركة التنقل. ويُستحسن عدم تجاوز اللون البرتقالي لأن ظهور الشريط باللون الأحمر يعني أن النتيجة ستكون سيئة.',
    },
    {
      id: 'download',
      question: 'كيف أحفظ الصورة النهائية أو أتواصل مع فريق الدعم؟',
      answer: 'بعد اكتمال توليد التصميم، اضغط على زر التحميل لحفظ الصورة مباشرة على جهازك. وللمساعدة الإضافية يمكنك مراسلتنا عبر contact@mohandissok.com أو الاتصال على +212 653333564.',
    },
  ],
  fr: [
    {
      id: 'engineer_value',
      question: 'Quelle valeur ajoutée le programme m’apporte-t-il en tant qu’ingénieur ?',
      answer: 'Il offre un environnement prêt à l’emploi permettant de vous passer de logiciels comme V-Ray, avec un contrôle précis de la qualité des images, la génération d’idées de conception et une gestion optimale de l’espace.',
    },
    {
      id: 'start',
      question: 'Comment démarrer un projet résidentiel ou agricole ?',
      answer: 'Choisissez le type de projet dans le menu latéral, définissez les dimensions du terrain, ajoutez les éléments souhaités au panier, puis lancez l’aperçu ou la génération.',
    },
    {
      id: 'edit',
      question: 'Comment modifier les dimensions ou le nombre de pièces ?',
      answer: 'Cliquez directement sur un élément du panier pour ajuster sa longueur, sa largeur, sa hauteur ou sa quantité ; les surfaces et l’aperçu se mettent à jour automatiquement.',
    },
    {
      id: 'quality',
      question: 'Quelle est la différence entre 512px, 1K, 2K et 4K ?',
      answer: '512px et 1K conviennent aux essais rapides, 2K offre un rendu plus détaillé à l’écran, et 4K assure la netteté maximale pour l’impression et la présentation finale.',
    },
    {
      id: 'lighting',
      question: 'Comment changer l’éclairage, le décor et le style ?',
      answer: 'Sélectionnez le style architectural, l’ambiance lumineuse et l’environnement dans le panneau des réglages avant de lancer la génération.',
    },
    {
      id: 'remaining_area_bar',
      question: 'Que signifie la barre d’alerte de surface restante ?',
      answer: 'Pour un projet résidentiel, il faut laisser entre 10 % et 18 % de la surface pour les murs et la circulation ; pour une ferme, il faut réserver entre 25 % et 35 % pour les allées et les déplacements. Il est recommandé de ne pas dépasser la couleur orange, car lorsque la barre devient rouge, le résultat sera mauvais.',
    },
    {
      id: 'download',
      question: 'Comment enregistrer l’image ou contacter le support ?',
      answer: 'Une fois le rendu terminé, cliquez sur le bouton de téléchargement pour enregistrer l’image. Pour toute assistance, écrivez à contact@mohandissok.com ou appelez le +212 653333564.',
    },
  ],
  en: [
    {
      id: 'engineer_value',
      question: 'What value does the program add for me as an engineer?',
      answer: 'It provides a ready-to-use workspace that removes the need for heavy rendering tools like V-Ray, offering full control over image quality, rapid generation of design ideas, and smart space handling.',
    },
    {
      id: 'start',
      question: 'How do I start a residential or farm project?',
      answer: 'Choose the project type from the side panel, enter your plot dimensions, add the spaces or facilities you need to the basket, then open the preview or click Generate.',
    },
    {
      id: 'edit',
      question: 'How do I change room or facility sizes after adding them?',
      answer: 'Select any item in the basket to adjust its length, width, height, or quantity at any time, and the areas and preview update automatically.',
    },
    {
      id: 'quality',
      question: 'What is the difference between 512px, 1K, 2K, and 4K?',
      answer: '512px and 1K are ideal for quick previews, 2K provides sharper screen detail, and 4K delivers maximum clarity for printing and final sharing.',
    },
    {
      id: 'lighting',
      question: 'How can I change lighting, background, and style?',
      answer: 'Pick your preferred architectural style, lighting atmosphere, and surrounding environment in the settings panel before generating the image.',
    },
    {
      id: 'remaining_area_bar',
      question: 'What does the remaining-area alert bar mean?',
      answer: 'For a residential project, leave 10% to 18% of the area for walls and circulation; for a farm project, reserve 25% to 35% for walkways and movement. It is best not to go past the orange color, because when the bar turns red the result will be poor.',
    },
    {
      id: 'download',
      question: 'How do I save the final image or reach support?',
      answer: 'Once generation completes, press the Download button to save the image directly to your device. For further help, email contact@mohandissok.com or call +212 653333564.',
    },
  ],
};

const UI_COPY = {
  ar: {
    title: 'هل تحتاج لمساعدة؟',
    faqTitle: 'الأسئلة الشائعة',
    askTitle: 'هل تحتاج لمساعدة',
    placeholder: 'اكتب سؤالك هنا...',
    send: 'إرسال',
    thinking: 'جاري الإجابة...',
    errFallback: 'تعذر الحصول على إجابة حالياً، يرجى المحاولة بعد قليل.',
  },
  fr: {
    title: 'Besoin d’aide ?',
    faqTitle: 'Questions Fréquentes',
    askTitle: 'Besoin d’aide',
    placeholder: 'Écrivez votre question...',
    send: 'Envoyer',
    thinking: 'Réponse en cours...',
    errFallback: 'Impossible d’obtenir une réponse pour le moment. Veuillez réessayer.',
  },
  en: {
    title: 'Need Help?',
    faqTitle: 'Frequently Asked Questions',
    askTitle: 'Need Help',
    placeholder: 'Type your question...',
    send: 'Send',
    thinking: 'Answering...',
    errFallback: 'Could not retrieve an answer right now. Please try again shortly.',
  },
};

const SupportHelpPanel: React.FC<SupportHelpPanelProps> = ({ language }) => {
  const langKey: 'ar' | 'fr' | 'en' = language === 'fr' ? 'fr' : language === 'en' ? 'en' : 'ar';
  const copy = UI_COPY[langKey];
  const faqs = FAQ_DATA[langKey];
  const isRtl = langKey === 'ar';

  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [questionInput, setQuestionInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const toggleFaq = (id: string) => {
    setOpenFaqId(prev => (prev === id ? null : id));
  };

  const handleAsk = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages(prev => [...prev.slice(-8), userMsg]);
    setQuestionInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/support/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          language: langKey,
          history: messages.slice(-6).map(m => ({ role: m.role, text: m.text })),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.answer) {
        const errText =
          typeof data?.error === 'string' && data.error.trim().length > 0 && !data.error.startsWith('t_')
            ? data.error
            : copy.errFallback;
        setMessages(prev => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'assistant', text: errText, isError: true },
        ]);
        return;
      }

      setMessages(prev => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: String(data.answer).trim() },
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', text: copy.errFallback, isError: true },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      className="bg-slate-900 border border-white/10 p-2 xl:p-2.5 rounded-none shadow-lg space-y-1.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
            <HelpCircle className="w-3 h-3 text-cyan-400" />
          </div>
          <h2 className="text-[11px] font-black text-white tracking-tight">
            {copy.title}
          </h2>
        </div>
        <span className="text-[9.5px] font-bold text-white/80">
          {copy.faqTitle}
        </span>
      </div>

      {/* Clickable FAQ links (White text, +20% height) */}
      <ul className="space-y-1">
        {faqs.map(item => {
          const isOpen = openFaqId === item.id;
          return (
            <li key={item.id} className="border border-white/5 bg-slate-950/40">
              <button
                type="button"
                onClick={() => toggleFaq(item.id)}
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-[7px] text-[10.5px] font-semibold leading-snug transition-colors cursor-pointer text-white ${
                  isRtl ? 'text-right' : 'text-left'
                } ${
                  isOpen
                    ? 'bg-cyan-500/15'
                    : 'hover:bg-white/5 underline decoration-white/35 underline-offset-2'
                }`}
              >
                <span className="flex-1 text-white">{item.question}</span>
                {isOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0 text-white" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 text-white/80" />
                )}
              </button>
              {isOpen && (
                <div
                  className={`px-2.5 pb-2 pt-1.5 text-[10.5px] leading-relaxed text-slate-200 border-t border-white/5 bg-slate-900/90 ${
                    isRtl ? 'text-right' : 'text-left'
                  }`}
                >
                  {item.answer}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Compact Automated Q&A Window */}
      <div className="pt-1.5 border-t border-white/10 space-y-1.5">
        <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-200">
          <MessageSquare className="w-2.5 h-2.5 text-emerald-400" />
          <span>{copy.askTitle}</span>
        </div>

        {(messages.length > 0 || isLoading) && (
          <div
            ref={scrollRef}
            className="max-h-24 overflow-y-auto bg-slate-950/70 border border-white/10 p-1.5 space-y-1"
          >
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user'
                    ? isRtl ? 'justify-start' : 'justify-end'
                    : isRtl ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[94%] px-2 py-1 text-[10px] leading-snug border ${
                    msg.role === 'user'
                      ? 'bg-blue-600/20 border-blue-500/35 text-blue-100'
                      : msg.isError
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-200 flex items-start gap-1'
                        : 'bg-slate-800/80 border-white/10 text-slate-100'
                  }`}
                >
                  {msg.isError && <AlertCircle className="w-3 h-3 shrink-0 mt-0.5 text-rose-400" />}
                  <span className="whitespace-pre-wrap">{msg.text}</span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-1 text-[9.5px] text-cyan-300 px-1 py-0.5">
                <Loader2 className="w-2.5 h-2.5 animate-spin" />
                <span>{copy.thinking}</span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleAsk} className="flex items-stretch gap-1">
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            maxLength={500}
            placeholder={copy.placeholder}
            disabled={isLoading}
            className={`flex-1 min-w-0 bg-slate-800/90 border border-white/10 focus:border-cyan-400/60 outline-none px-2 py-1 text-[10.5px] text-white placeholder:text-slate-400 transition-colors ${
              isRtl ? 'text-right' : 'text-left'
            }`}
          />
          <button
            type="submit"
            disabled={isLoading || !questionInput.trim()}
            aria-label={copy.send}
            className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-700 disabled:text-slate-400 text-white text-[10.5px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Send className={`w-3 h-3 ${isRtl ? 'rotate-180' : ''}`} />
            <span>{copy.send}</span>
          </button>
        </form>
      </div>
    </section>
  );
};

export default SupportHelpPanel;
