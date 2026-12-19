import React from 'react';
import type { MoodId } from '../types/diary';

interface MoodIconProps {
  mood: MoodId;
  className?: string;
}

export const MoodIcon: React.FC<MoodIconProps> = ({ mood, className = 'w-5 h-5' }) => {
  switch (mood) {
    case 'really-sad':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.2" />
          <path d="M8.2 16.8c1.4-2 6.2-2 7.6 0" />
          <circle cx="8.8" cy="9.8" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="15.2" cy="9.8" r="0.9" fill="currentColor" stroke="none" />
          <path d="M15.8 12.1c.4 1 .4 1.8 0 2.2-.4-.4-.4-1.2 0-2.2z" fill="currentColor" />
        </svg>
      );
    case 'little-sad':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.2" />
          <path d="M9 15.9c1.1-.9 4.9-.9 6 0" />
          <circle cx="8.8" cy="10" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="15.2" cy="10" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'little-happy':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.2" />
          <path d="M8.8 14.4c1.2 1.4 5.2 1.4 6.4 0" />
          <circle cx="8.8" cy="9.8" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="15.2" cy="9.8" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'really-happy':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.2" />
          <path d="M7.8 13.8c1.3 2.8 7.1 2.8 8.4 0" />
          <path d="M7.9 10.2c.5-1 1.6-1 2.1 0" />
          <path d="M14 10.2c.5-1 1.6-1 2.1 0" />
        </svg>
      );
  }
};
