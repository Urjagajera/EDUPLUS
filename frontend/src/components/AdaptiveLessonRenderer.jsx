/**
 * AdaptiveLessonRenderer.jsx
 * 
 * Visually stunning dynamic renderer that sorts lesson content blocks by priority,
 * configures typography, dwells, and wires telemetry collections automatically.
 */
import React, { useState, useMemo, useRef } from 'react';
import { useAdaptiveLayout } from '../hooks/useAdaptiveLayout';
import { useLearningProfile } from '../context/LearningProfileContext';
import { 
  Sparkles, 
  HelpCircle, 
  Check, 
  Play, 
  Pause, 
  HelpCircle as QuizIcon,
  ChevronRight,
  TrendingUp,
  Award,
  ExternalLink
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts';

// --- Sub-component: TextBlock ---
function TextBlock({ block, config }) {
  const isHighDensity = config.textDensity === 'high';
  const isLowDensity = config.textDensity === 'low';

  const processedContent = useMemo(() => {
    if (!config.highlightKeyPoints) return block.content;
    
    // Auto-bold the first sentence of each paragraph
    const paragraphs = block.content.split('\n\n');
    return paragraphs.map((para, pIdx) => {
      const sentences = para.split(/(?<=[.!?])\s+/);
      if (sentences.length > 0) {
        const first = sentences[0];
        const rest = sentences.slice(1).join(' ');
        return (
          <p key={pIdx} className="mb-4">
            <span className="font-extrabold text-slate-900 dark:text-white bg-indigo-500/10 dark:bg-cyan-500/10 px-1 rounded">
              {first}
            </span>
            {rest ? ` ${rest}` : ''}
          </p>
        );
      }
      return <p key={pIdx} className="mb-4">{para}</p>;
    });
  }, [block.content, config.highlightKeyPoints]);

  return (
    <div 
      style={{ maxWidth: config.textBlockMaxWidth }}
      className={`text-slate-700 dark:text-slate-350 transition-all duration-300 ${
        isHighDensity ? 'text-sm leading-snug space-y-3' : 
        isLowDensity ? 'text-lg leading-loose space-y-7 py-4' : 
        'text-base leading-relaxed space-y-5'
      }`}
    >
      {config.highlightKeyPoints ? processedContent : (
        block.content.split('\n\n').map((p, idx) => <p key={idx}>{p}</p>)
      )}
    </div>
  );
}

// --- Sub-component: VideoBlock ---
function VideoBlock({ block, trackEvent }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef(null);
  const startTime = useRef(0);

  const togglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
      const duration = Math.round((Date.now() - startTime.current) / 1000);
      trackEvent('video_pause', { elementId: block.id || 'lesson_video', watchedDurationSeconds: duration });
      if (timerRef.current) clearInterval(timerRef.current);
    } else {
      setIsPlaying(true);
      startTime.current = Date.now();
      trackEvent('video_play', { elementId: block.id || 'lesson_video' });
    }
  };

  return (
    <div className="relative group rounded-2xl overflow-hidden shadow-lg border border-slate-200/40 dark:border-slate-800/80 bg-slate-950 max-w-2xl my-6 aspect-video flex flex-col items-center justify-center transition-all duration-300 hover:shadow-xl">
      {/* Decorative Gradient placeholder */}
      <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-indigo-950/40 opacity-70 group-hover:scale-105 transition-all duration-500" />
      
      {/* Controls Overlay */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <button 
          onClick={togglePlayback}
          className="h-16 w-16 rounded-full bg-indigo-500 text-white flex items-center justify-center hover:bg-indigo-600 active:scale-95 shadow-lg shadow-indigo-500/30 transition-all duration-300"
        >
          {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-1" />}
        </button>
        <span className="text-white font-extrabold text-sm tracking-wider uppercase mt-4">
          {isPlaying ? 'Streaming Media (Active Telemetry Tracking)' : 'Play Learning Module Video'}
        </span>
        <span className="text-xs text-slate-400 mt-1">
          {isPlaying ? 'Playing... Click again to pause telemetry logs.' : `Duration: ${block.content || '3m 45s'}`}
        </span>
      </div>

      {/* Dynamic scanlines animation */}
      {isPlaying && (
        <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-20 animate-scan" />
      )}
    </div>
  );
}

// --- Sub-component: ImageBlock ---
function ImageBlock({ block, trackEvent }) {
  const imageId = block.id || 'lesson_graphic';

  const handleClick = () => {
    trackEvent('click', { elementId: imageId, label: 'image_block' });
  };

  return (
    <div 
      onClick={handleClick}
      className="relative rounded-2xl overflow-hidden cursor-zoom-in border border-slate-200/50 dark:border-slate-800/80 max-w-lg my-6 group transition-all duration-300 hover:shadow-md"
    >
      <img 
        src={block.content || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60'} 
        alt="Adaptive content representation"
        className="w-full h-auto object-cover max-h-80 group-hover:scale-[1.02] transition-transform duration-500"
      />
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-900/80 to-transparent p-4 text-left">
        <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">Interactive Infographic</span>
        <h4 className="text-xs text-white font-black mt-0.5">Click element to record cognitive navigation zoom patterns.</h4>
      </div>
    </div>
  );
}

// --- Sub-component: ChartBlock ---
function ChartBlock({ block }) {
  const chartData = [
    { name: 'Concept A', value: 45 },
    { name: 'Concept B', value: 65 },
    { name: 'Concept C', value: 85 },
    { name: 'Concept D', value: 70 },
    { name: 'Concept E', value: 95 }
  ];

  return (
    <div className="bg-slate-50 dark:bg-slate-900/35 border border-slate-200/50 dark:border-slate-800/60 p-5 rounded-2xl max-w-xl my-6 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <div>
          <span className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Telemetry Metric Chart</span>
          <h4 className="text-xs font-black text-slate-800 dark:text-slate-250">Visual Concept Relationship Curve</h4>
        </div>
        <TrendingUp className="h-4 w-4 text-indigo-500" />
      </div>
      <div className="h-40 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -30, bottom: 0 }}>
            <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} />
            <Tooltip />
            <Area type="monotone" dataKey="value" stroke="#6366F1" fill="#6366F1" fillOpacity={0.12} strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// --- Sub-component: QuizBlock ---
function QuizBlock({ block, config, trackEvent }) {
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [essayText, setEssayText] = useState('');
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const choices = [
    { key: 'A', text: 'Option A: Linear dynamic flow layout models.' },
    { key: 'B', text: 'Option B: Balanced cognitive classification parameters.' },
    { key: 'C', text: 'Option C: Interactive modular grid adjustments.' }
  ];

  const handleSelect = (key) => {
    setSelectedOpt(key);
    if (config.quizStyle === 'rapid_fire') {
      // Rapid fire submits instantly on click!
      setQuizSubmitted(true);
      trackEvent('quiz_answer', { quizId: block.id || 'lesson_quiz', chosenOption: key, latencyMs: 800 });
    }
  };

  const handleSubmit = () => {
    setQuizSubmitted(true);
    trackEvent('quiz_answer', { 
      quizId: block.id || 'lesson_quiz', 
      chosenOption: selectedOpt, 
      textResponse: essayText,
      latencyMs: 3400 
    });
  };

  if (quizSubmitted) {
    return (
      <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-900/40 text-left max-w-xl my-6 flex items-start gap-4 animate-scale-up">
        <div className="h-8 w-8 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
          <Check className="h-4 w-4" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-black text-emerald-800 dark:text-emerald-400">Response Successfully Logged</h4>
          <p className="text-xs text-emerald-600 dark:text-emerald-500">Cognitive features updated! Predictive pipelines updated learning metrics in the background.</p>
        </div>
      </div>
    );
  }

  // Visual MCQ layout
  if (config.quizStyle === 'visual_mcq') {
    return (
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl max-w-xl my-6 text-left space-y-4">
        <div className="flex items-center space-x-2 text-indigo-500">
          <QuizIcon className="h-4 w-4" />
          <span className="text-[10px] font-black uppercase tracking-wider">Visual Diagnostic Quiz</span>
        </div>
        <p className="text-sm font-extrabold text-slate-800 dark:text-white">Identify the visual layout pattern below:</p>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {choices.map((opt) => (
            <button
              key={opt.key}
              onClick={() => handleSelect(opt.key)}
              className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 group transition-all duration-300 ${
                selectedOpt === opt.key 
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20' 
                  : 'border-slate-200/60 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-900/40'
              }`}
            >
              <div className="h-7 w-7 rounded-full bg-slate-100 dark:bg-slate-800 group-hover:bg-indigo-500 group-hover:text-white flex items-center justify-center text-xs font-bold transition-all">
                {opt.key}
              </div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{opt.text.split(':')[1].trim()}</span>
            </button>
          ))}
        </div>

        <button 
          onClick={handleSubmit}
          disabled={!selectedOpt}
          className="w-full py-2.5 rounded-xl bg-indigo-500 text-white font-extrabold text-xs disabled:opacity-40 shadow-md shadow-indigo-500/20 hover:bg-indigo-600 transition-all"
        >
          Submit Diagnostic
        </button>
      </div>
    );
  }

  // Long form essay layout
  if (config.quizStyle === 'long_form') {
    return (
      <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl max-w-xl my-6 text-left space-y-4">
        <div className="flex items-center space-x-2 text-indigo-500">
          <QuizIcon className="h-4 w-4" />
          <span className="text-[10px] font-black uppercase tracking-wider">Analytical Assessment Block</span>
        </div>
        <p className="text-sm font-extrabold text-slate-800 dark:text-white">Provide a detailed explanation of cognitive flow mapping patterns:</p>
        
        <textarea
          value={essayText}
          onChange={(e) => setEssayText(e.target.value)}
          placeholder="Write your explanation..."
          className="w-full h-24 p-3 text-xs rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-slate-850 dark:text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
        />

        <div className="flex justify-between items-center text-[10px] text-slate-400">
          <span>Words count: {essayText.trim().split(/\s+/).filter(Boolean).length}</span>
          <button 
            onClick={handleSubmit}
            disabled={essayText.trim().length === 0}
            className="px-4 py-2 rounded-xl bg-indigo-500 text-white font-extrabold shadow-md shadow-indigo-500/20 hover:bg-indigo-600 transition-all"
          >
            Submit Explanation
          </button>
        </div>
      </div>
    );
  }

  // Rapid Fire tap layout
  if (config.quizStyle === 'rapid_fire') {
    return (
      <div className="bg-[#FFFBEB] dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30 p-6 rounded-2xl max-w-xl my-6 text-left space-y-4">
        <div className="flex items-center space-x-2 text-amber-600">
          <Award className="h-4 w-4" />
          <span className="text-[10px] font-black uppercase tracking-wider">Rapid Fire Answering (Click Submits Instantly!)</span>
        </div>
        <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Select correct response instantly:</p>
        
        <div className="space-y-2">
          {choices.map((opt) => (
            <button
              key={opt.key}
              onClick={() => handleSelect(opt.key)}
              className="w-full p-3 rounded-xl border border-slate-200/60 dark:border-slate-800/80 bg-white dark:bg-[#0B0F19] hover:border-amber-500 text-left text-xs font-semibold text-slate-750 dark:text-slate-300 flex items-center justify-between group transition-all"
            >
              <span>{opt.text}</span>
              <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Standard MCQ fallback
  return (
    <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl max-w-xl my-6 text-left space-y-4">
      <div className="flex items-center space-x-2 text-indigo-500">
        <QuizIcon className="h-4 w-4" />
        <span className="text-[10px] font-black uppercase tracking-wider">Lesson Quiz</span>
      </div>
      <p className="text-sm font-extrabold text-slate-800 dark:text-white">Choose the correct answer from options:</p>
      
      <div className="space-y-2">
        {choices.map((opt) => (
          <button
            key={opt.key}
            onClick={() => setSelectedOpt(opt.key)}
            className={`w-full p-3 rounded-xl border text-left text-xs font-semibold flex items-center space-x-3 transition-all ${
              selectedOpt === opt.key 
                ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/10 text-indigo-600 dark:text-cyan-400' 
                : 'border-slate-200/60 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-900/40 text-slate-700 dark:text-slate-400'
            }`}
          >
            <span className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-black border ${
              selectedOpt === opt.key ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 dark:border-slate-700'
            }`}>
              {opt.key}
            </span>
            <span>{opt.text}</span>
          </button>
        ))}
      </div>

      <button 
        onClick={handleSubmit}
        disabled={!selectedOpt}
        className="w-full py-2.5 rounded-xl bg-indigo-500 text-white font-extrabold text-xs disabled:opacity-40 shadow-md shadow-indigo-500/20 hover:bg-indigo-600 transition-all"
      >
        Submit Assessment
      </button>
    </div>
  );
}

// --- Main Exporter: AdaptiveLessonRenderer ---
export default function AdaptiveLessonRenderer({ lesson, trackEvent }) {
  const { layoutConfig, contentPriority, adaptationEnabled } = useAdaptiveLayout();
  const { profile } = useLearningProfile();
  const [showTooltip, setShowTooltip] = useState(false);

  // Stable sort layout blocks based on priority order
  const sortedBlocks = useMemo(() => {
    if (!adaptationEnabled || !lesson?.blocks) return lesson?.blocks || [];

    return [...lesson.blocks].sort((a, b) => {
      const getTypePriority = (type) => {
        let mappedType = type;
        if (type === 'image') mappedType = 'infographic';
        const index = contentPriority.indexOf(mappedType);
        return index === -1 ? 99 : index;
      };

      const priorityA = getTypePriority(a.type);
      const priorityB = getTypePriority(b.type);

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }
      
      // Stable sort: fall back to preserving original order
      return 0;
    });
  }, [lesson?.blocks, contentPriority, adaptationEnabled]);

  // Explain current active layout adaptations
  const getAdaptationDetails = () => {
    switch (profile?.classified_style) {
      case 'visual_spatial':
        return 'Visual-Spatial Mode active: Media structures prioritized. Reading blocks limited to narrow width. Image carousels active. Charts sorted first.';
      case 'textual_analytical':
        return 'Textual-Analytical Mode active: In-depth reading content maximized. Quiz layouts set to analytical reflection format.';
      case 'high_velocity':
        return 'High-Velocity Mode active: Rapid touch-indicators triggered. Prominent progress tracker bars enabled. Auto-bolded key sentences activated.';
      default:
        return 'Balanced Mode active: Standard media and text layouts distributed evenly.';
    }
  };

  const currentStyleLabel = useMemo(() => {
    const style = profile?.classified_style || 'unclassified';
    return style.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }, [profile?.classified_style]);

  return (
    <div className="space-y-6 relative text-left">
      
      {/* Dynamic Header with Adaptation chip */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 dark:border-slate-800/40 pb-5 gap-4">
        <div>
          <span className="text-[10px] text-indigo-500 font-extrabold uppercase tracking-widest">Active Lesson Module</span>
          <h2 className="text-2xl font-black text-slate-850 dark:text-white tracking-tight">{lesson.title}</h2>
        </div>

        {/* Dynamic Glassmorphic Adaptation Chip */}
        {adaptationEnabled && profile?.classified_style !== 'unclassified' && (
          <div className="relative">
            <button 
              onClick={() => setShowTooltip(!showTooltip)}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-full border border-indigo-200/50 bg-indigo-50/40 text-indigo-600 dark:border-cyan-800/40 dark:bg-cyan-950/20 dark:text-cyan-400 text-xs font-extrabold hover:bg-indigo-100/30 dark:hover:bg-cyan-950/40 shadow-sm animate-pulse-subtle"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Adapted: {currentStyleLabel}</span>
              <HelpCircle className="h-3.5 w-3.5 opacity-60" />
            </button>

            {/* Hover/Click Tooltip details modal */}
            {showTooltip && (
              <div className="absolute right-0 mt-2 z-50 p-4 w-72 rounded-2xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-850 shadow-2xl text-xs space-y-2 animate-scale-up">
                <div className="flex justify-between items-center border-b dark:border-slate-800 pb-1.5">
                  <span className="font-extrabold text-slate-800 dark:text-white">Active UI Adaptations</span>
                  <button onClick={()=>setShowTooltip(false)} className="text-slate-400 hover:text-slate-600 font-bold">×</button>
                </div>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  {getAdaptationDetails()}
                </p>
                <div className="bg-slate-50 dark:bg-slate-900/40 p-2 rounded-xl text-[10px] text-slate-400">
                  Adaptations occur automatically across DOM rendering pipelines based on your background TelemetrySDK parameters.
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Prominent Progress indicators (High velocity only) */}
      {layoutConfig.showProgressBar && (
        <div className="max-w-xl bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-center justify-between text-xs font-bold text-amber-600">
          <div className="flex items-center space-x-2">
            <div className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
            <span>High-Velocity Progress Engine: 40% Completed</span>
          </div>
          <div className="w-24 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full w-[40%]" />
          </div>
        </div>
      )}

      {/* Render Blocks in Priority Order with smooth re-ordering anim */}
      <div className="space-y-6">
        {sortedBlocks.map((block) => {
          let blockElement = null;

          switch (block.type) {
            case 'text':
              blockElement = <TextBlock block={block} config={layoutConfig} />;
              break;
            case 'video':
              blockElement = <VideoBlock block={block} trackEvent={trackEvent} />;
              break;
            case 'image':
              blockElement = <ImageBlock block={block} trackEvent={trackEvent} />;
              break;
            case 'chart':
              blockElement = <ChartBlock block={block} />;
              break;
            case 'quiz':
              blockElement = <QuizBlock block={block} config={layoutConfig} trackEvent={trackEvent} />;
              break;
            default:
              blockElement = <div className="text-xs text-slate-400">Unknown lesson content block</div>;
          }

          return (
            <div 
              key={block.id || block.type} 
              className="transition-all duration-500 ease-in-out transform hover:translate-x-0.5"
            >
              {blockElement}
            </div>
          );
        })}
      </div>

    </div>
  );
}
