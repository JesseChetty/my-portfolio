import { Button } from '../ui/button';
import { ChevronRight, Home, X } from 'lucide-react';
import { useGitlantisStore } from '../../hooks/useGitlantisStore';
import { useState, useEffect } from 'react';

interface BreadcrumbTrailProps {
  selectedProject: any | null;
  onClearProject?: () => void;
}

export const BreadcrumbTrail = ({ selectedProject, onClearProject }: BreadcrumbTrailProps) => {
  const { setSelectedProject } = useGitlantisStore();

  const handleEscape = () => {
    setSelectedProject(null);
    onClearProject?.();
  };

  return (
    <div className="bg-background/90 backdrop-blur-sm rounded-lg px-3 py-2 border border-border shadow-lg max-w-[230px] sm:max-w-[280px]">
      <div className="flex items-center space-x-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleEscape}
          className="p-1 h-auto flex-shrink-0"
          aria-label="Reset selection"
        >
          <Home className="w-3.5 h-3.5" />
        </Button>

        <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
        <span className="text-xs sm:text-sm font-medium whitespace-nowrap">Ocean Explorer</span>

        {selectedProject && (
          <>
            <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            <span className="text-xs sm:text-sm text-primary font-medium truncate">
              {selectedProject.title}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleEscape}
              className="p-1 h-auto ml-1 flex-shrink-0"
              aria-label="Close project"
            >
              <X className="w-3 h-3" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
