export interface StreamPlatform {
  id: string;
  name: string;
  icon: string;
  rtmpUrl: string;
  streamKey: string;
  isEnabled: boolean;
  isCustom: boolean;
}

export interface StreamConfig {
  resolution: '480p' | '720p' | '1080p';
  fps: 30 | 60;
  bitrate: number;
  audioBitrate: number;
  includeAudio: boolean;
}

export interface StreamStatus {
  isStreaming: boolean;
  startTime: number | null;
  duration: number;
  activePlatforms: string[];
  errors: StreamError[];
}

export interface StreamError {
  platformId: string;
  message: string;
  timestamp: number;
}

export interface StreamStats {
  fps: number;
  bitrate: number;
  droppedFrames: number;
  networkSpeed: number;
}
