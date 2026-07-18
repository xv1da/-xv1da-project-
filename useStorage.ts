import { useState, useEffect, useCallback } from 'react';
import type { StreamPlatform, StreamConfig } from '@/types/stream';

const PLATFORMS_KEY = 'gamestreamhub_platforms';
const CONFIG_KEY = 'gamestreamhub_config';

const defaultConfig: StreamConfig = {
  resolution: '720p',
  fps: 30,
  bitrate: 3000,
  audioBitrate: 128,
  includeAudio: true,
};

export function useStorage() {
  const [platforms, setPlatforms] = useState<StreamPlatform[]>(() => {
    try {
      const stored = localStorage.getItem(PLATFORMS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [config, setConfig] = useState<StreamConfig>(() => {
    try {
      const stored = localStorage.getItem(CONFIG_KEY);
      return stored ? { ...defaultConfig, ...JSON.parse(stored) } : defaultConfig;
    } catch {
      return defaultConfig;
    }
  });

  useEffect(() => {
    localStorage.setItem(PLATFORMS_KEY, JSON.stringify(platforms));
  }, [platforms]);

  useEffect(() => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  }, [config]);

  const addPlatform = useCallback((platform: StreamPlatform) => {
    setPlatforms(prev => [...prev, platform]);
  }, []);

  const removePlatform = useCallback((id: string) => {
    setPlatforms(prev => prev.filter(p => p.id !== id));
  }, []);

  const updatePlatform = useCallback((id: string, updates: Partial<StreamPlatform>) => {
    setPlatforms(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  }, []);

  const updateConfig = useCallback((updates: Partial<StreamConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, []);

  const resetAll = useCallback(() => {
    setPlatforms([]);
    setConfig(defaultConfig);
    localStorage.removeItem(PLATFORMS_KEY);
    localStorage.removeItem(CONFIG_KEY);
  }, []);

  return {
    platforms,
    config,
    addPlatform,
    removePlatform,
    updatePlatform,
    updateConfig,
    resetAll,
  };
}
