import type { StreamPlatform } from './src/types/stream';

export const PLATFORM_PRESETS: Omit<StreamPlatform, 'id' | 'streamKey' | 'isEnabled'>[] = [
  {
    name: 'YouTube Live',
    icon: 'youtube',
    rtmpUrl: 'rtmp://a.rtmp.youtube.com/live2/',
    isCustom: false,
  },
  {
    name: 'Twitch',
    icon: 'twitch',
    rtmpUrl: 'rtmp://live.twitch.tv/live/',
    isCustom: false,
  },
  {
    name: 'Facebook Live',
    icon: 'facebook',
    rtmpUrl: 'rtmp://live-api-s.facebook.com:80/rtmp/',
    isCustom: false,
  },
  {
    name: 'TikTok Live',
    icon: 'video',
    rtmpUrl: 'rtmp://push.tiktok.com/live/',
    isCustom: false,
  },
  {
    name: 'Kick',
    icon: 'zap',
    rtmpUrl: 'rtmp://ingest.kick.com/live/',
    isCustom: false,
  },
  {
    name: 'X (Twitter)',
    icon: 'twitter',
    rtmpUrl: 'rtmp://pscp.tv:80/x/',
    isCustom: false,
  },
  {
    name: 'Instagram Live',
    icon: 'instagram',
    rtmpUrl: 'rtmp://live-upload.instagram.com:80/rtmp/',
    isCustom: false,
  },
  {
    name: 'LinkedIn Live',
    icon: 'linkedin',
    rtmpUrl: 'rtmp://rtmp-api.linkedin.com/live/',
    isCustom: false,
  },
  {
    name: 'Custom RTMP',
    icon: 'link',
    rtmpUrl: '',
    isCustom: true,
  },
];

export const STREAM_QUALITY_PRESETS = {
  '480p': {
    resolution: { width: 854, height: 480 },
    fps: 30,
    bitrate: 1500000,
    audioBitrate: 128000,
  },
  '720p': {
    resolution: { width: 1280, height: 720 },
    fps: 30,
    bitrate: 3000000,
    audioBitrate: 128000,
  },
  '720p60': {
    resolution: { width: 1280, height: 720 },
    fps: 60,
    bitrate: 4500000,
    audioBitrate: 128000,
  },
  '1080p': {
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    bitrate: 6000000,
    audioBitrate: 160000,
  },
};
