/**
 * useAdaptiveLayout.js
 * 
 * Custom hook providing structured UI adaptation parameters and content-type priorities
 * mapped dynamically to the active user's classified learning profile.
 */
import { useMemo } from 'react';
import { useLearningProfile } from '../context/LearningProfileContext';

export function useAdaptiveLayout() {
  const { profile, adaptationEnabled } = useLearningProfile();

  const classified_style = profile?.classified_style || 'unclassified';

  const layoutConfig = useMemo(() => {
    // If user explicitly deactivates learning layout adaptations, serve the default baseline layout
    if (!adaptationEnabled) {
      return {
        contentPriority: ['text', 'video', 'image', 'chart', 'quiz'],
        textBlockMaxWidth: '65ch',
        showImageCarousels: true,
        chartFirst: false,
        textDensity: 'normal',
        quizStyle: 'standard_mcq',
        showProgressBar: false,
        highlightKeyPoints: false
      };
    }

    switch (classified_style) {
      case 'visual_spatial':
        return {
          contentPriority: ['video', 'image', 'chart', 'text', 'quiz'],
          textBlockMaxWidth: '60ch',
          showImageCarousels: true,
          chartFirst: true,
          textDensity: 'low',          // fewer words per block, more white space
          quizStyle: 'visual_mcq',      // image-based multiple choice
          showProgressBar: false,
          highlightKeyPoints: false
        };

      case 'textual_analytical':
        return {
          contentPriority: ['text', 'chart', 'video', 'image', 'quiz'],
          textBlockMaxWidth: '72ch',
          showImageCarousels: false,
          chartFirst: false,
          textDensity: 'high',
          quizStyle: 'long_form',       // text-area answers
          showProgressBar: false,
          highlightKeyPoints: false
        };

      case 'high_velocity':
        return {
          contentPriority: ['image', 'video', 'quiz', 'text'], // rapid capture priority
          textBlockMaxWidth: '55ch',
          showImageCarousels: false,
          chartFirst: false,
          textDensity: 'low',
          quizStyle: 'rapid_fire',      // quick single-tap answers
          showProgressBar: true,         // prominent progress indicator bars
          highlightKeyPoints: true       // automatically bold key sentences
        };

      default:
        // Default baseline configuration
        return {
          contentPriority: ['text', 'video', 'image', 'chart', 'quiz'],
          textBlockMaxWidth: '65ch',
          showImageCarousels: true,
          chartFirst: false,
          textDensity: 'normal',
          quizStyle: 'standard_mcq',
          showProgressBar: false,
          highlightKeyPoints: false
        };
    }
  }, [classified_style, adaptationEnabled]);

  return {
    layoutConfig,
    contentPriority: layoutConfig.contentPriority,
    adaptationEnabled
  };
}
