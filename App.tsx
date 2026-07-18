import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import {
  Monitor,
  Settings,
  Play,
  Square,
  Plus,
  Trash2,
  Edit3,
  Radio,
  Clock,
  Video,
  Mic,
  Download,
  Youtube,
  Twitch,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Link2,
  Check,
  X,
  Info,
  Smartphone,
  Globe,
  Zap,
} from 'lucide-react';
import { useStorage } from '@/hooks/useStorage';
import { useStreaming } from '@/hooks/useStreaming';
import { PLATFORM_PRESETS, STREAM_QUALITY_PRESETS } from '@/types/presets';
import type { StreamPlatform } from '@/types/stream';

type Tab = 'home' | 'platforms' | 'settings';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [showAddPlatform, setShowAddPlatform] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState<StreamPlatform | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const {
    platforms,
    config,
    addPlatform,
    removePlatform,
    updatePlatform,
    updateConfig,
    resetAll,
  } = useStorage();
  
  const {
    status,
    previewStream,
    recordedChunks,
    requestScreenCapture,
    stopScreenCapture,
    startStreaming,
    stopStreaming,
    downloadRecording,
  } = useStreaming();

  // Connect preview stream to video element
  useEffect(() => {
    if (videoRef.current && previewStream) {
      videoRef.current.srcObject = previewStream;
    }
  }, [previewStream]);

  const enabledCount = platforms.filter(p => p.isEnabled).length;
  const hasStreamKeys = platforms.some(p => p.isEnabled && p.streamKey);

  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getPlatformIcon = (iconName: string) => {
    switch (iconName) {
      case 'youtube': return <Youtube className="w-5 h-5" />;
      case 'twitch': return <Twitch className="w-5 h-5" />;
      case 'facebook': return <Facebook className="w-5 h-5" />;
      case 'twitter': return <Twitter className="w-5 h-5" />;
      case 'instagram': return <Instagram className="w-5 h-5" />;
      case 'linkedin': return <Linkedin className="w-5 h-5" />;
      case 'video': return <Video className="w-5 h-5" />;
      case 'zap': return <Zap className="w-5 h-5" />;
      default: return <Link2 className="w-5 h-5" />;
    }
  };

  const getPlatformColor = (iconName: string) => {
    const colors: Record<string, string> = {
      youtube: 'text-red-500 bg-red-500/10',
      twitch: 'text-purple-500 bg-purple-500/10',
      facebook: 'text-blue-500 bg-blue-500/10',
      twitter: 'text-sky-500 bg-sky-500/10',
      instagram: 'text-pink-500 bg-pink-500/10',
      linkedin: 'text-blue-600 bg-blue-600/10',
      video: 'text-gray-400 bg-gray-400/10',
      zap: 'text-green-400 bg-green-400/10',
      link: 'text-gray-400 bg-gray-400/10',
    };
    return colors[iconName] || colors.link;
  };

  const handleAddPreset = (preset: typeof PLATFORM_PRESETS[0]) => {
    const existing = platforms.find(p => p.name === preset.name);
    if (existing) {
      toast.error(`${preset.name} is already added`);
      return;
    }
    
    const newPlatform: StreamPlatform = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name: preset.name,
      icon: preset.icon,
      rtmpUrl: preset.rtmpUrl,
      streamKey: '',
      isEnabled: false,
      isCustom: preset.isCustom,
    };
    
    addPlatform(newPlatform);
    toast.success(`${preset.name} added`);
  };

  const togglePlatform = (id: string) => {
    const platform = platforms.find(p => p.id === id);
    if (!platform) return;
    
    if (!platform.isEnabled && !platform.streamKey) {
      toast.error('Add a stream key first');
      return;
    }
    
    updatePlatform(id, { isEnabled: !platform.isEnabled });
  };

  const handleStartStream = async () => {
    if (enabledCount === 0) {
      toast.error('Enable at least one platform');
      return;
    }
    
    const success = await startStreaming();
    if (!success && !previewStream) {
      await requestScreenCapture();
    }
  };

  // Navigation tabs
  const renderHome = () => (
    <div className="space-y-6">
      {/* Hero Card */}
      <Card className="bg-gradient-to-br from-indigo-950/80 to-slate-950 border-indigo-800/30">
        <CardContent className="pt-6 pb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-indigo-500/20">
              <Radio className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">GameStreamHub</h1>
              <p className="text-xs text-slate-400">Multi-Platform Streaming</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between bg-slate-900/50 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${enabledCount > 0 ? 'bg-emerald-400' : 'bg-red-400'}`} />
              <span className="text-sm text-slate-300">
                {enabledCount > 0 ? `${enabledCount} platform${enabledCount > 1 ? 's' : ''} ready` : 'No platforms configured'}
              </span>
            </div>
            {config && (
              <Badge variant="outline" className="text-cyan-400 border-cyan-400/30">
                {config.resolution} @ {config.fps}fps
              </Badge>
            )}
          </div>

          {/* Stream Button */}
          <button
            onClick={status.isStreaming ? stopStreaming : handleStartStream}
            className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all ${
              status.isStreaming
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-900/30'
                : enabledCount > 0 && hasStreamKeys
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-900/30'
                : 'bg-slate-700 text-slate-400 cursor-not-allowed'
            } shadow-lg`}
            disabled={!status.isStreaming && (enabledCount === 0 || !hasStreamKeys)}
          >
            {status.isStreaming ? <Square className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            {status.isStreaming ? 'STOP STREAMING' : 'START STREAMING'}
          </button>
          
          {status.isStreaming && (
            <p className="text-center text-xs text-slate-400 mt-2">
              Streaming to {enabledCount} platform{enabledCount !== 1 ? 's' : ''}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Timer & Stats */}
      {status.isStreaming && (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-center">
              <div className="text-center">
                <div className="flex items-center gap-2 justify-center mb-1">
                  <Clock className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs text-slate-400 uppercase tracking-wider">Stream Time</span>
                </div>
                <span className="text-3xl font-mono font-bold text-white">{formatDuration(status.duration)}</span>
              </div>
            </div>
            
            <Separator className="my-3 bg-slate-800" />
            
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <Video className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                <span className="text-xs text-slate-300">{config.resolution}</span>
              </div>
              <div className="text-center">
                <Zap className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <span className="text-xs text-slate-300">{config.fps} FPS</span>
              </div>
              <div className="text-center">
                <Radio className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <span className="text-xs text-slate-300">{config.bitrate}k</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Preview */}
      {previewStream && (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-300 flex items-center gap-2">
              <Monitor className="w-4 h-4" />
              Screen Preview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {previewStream ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full rounded-lg bg-black"
                style={{ maxHeight: 200 }}
              />
            ) : (
              <button
                onClick={requestScreenCapture}
                className="w-full py-6 border-2 border-dashed border-slate-700 rounded-lg text-slate-400 hover:border-indigo-500 hover:text-indigo-400 transition-colors"
              >
                <Monitor className="w-8 h-8 mx-auto mb-2" />
                <span className="text-sm">Click to share screen</span>
              </button>
            )}
            {previewStream && (
              <div className="flex gap-2 mt-3">
                {!status.isStreaming && (
                  <Button onClick={handleStartStream} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
                    <Play className="w-4 h-4 mr-2" /> Start
                  </Button>
                )}
                <Button onClick={stopScreenCapture} variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800">
                  <X className="w-4 h-4 mr-2" /> Stop Capture
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Download Recording */}
      {recordedChunks.length > 0 && !status.isStreaming && (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300">Recording saved</span>
              <Button onClick={downloadRecording} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                <Download className="w-4 h-4 mr-2" /> Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Platforms */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm text-slate-300">Your Platforms</CardTitle>
            <button onClick={() => setActiveTab('platforms')} className="text-xs text-indigo-400 hover:text-indigo-300">
              Manage
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {platforms.length === 0 ? (
            <div className="text-center py-6">
              <Radio className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-sm text-slate-400 mb-3">No platforms added yet</p>
              <Button onClick={() => setActiveTab('platforms')} size="sm" className="bg-indigo-600 hover:bg-indigo-700">
                <Plus className="w-4 h-4 mr-1" /> Add Platforms
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {platforms.slice(0, 4).map(p => (
                <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/50">
                  <div className="flex items-center gap-2">
                    <span className={getPlatformColor(p.icon)}>{getPlatformIcon(p.icon)}</span>
                    <div>
                      <span className="text-sm text-slate-200">{p.name}</span>
                      <div className="flex items-center gap-1">
                        <div className={`w-1.5 h-1.5 rounded-full ${p.isEnabled ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        <span className="text-xs text-slate-500">{p.isEnabled ? 'Ready' : 'Off'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {platforms.length > 4 && (
                <p className="text-xs text-slate-500 text-center">+{platforms.length - 4} more platforms</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="bg-amber-950/20 border-amber-800/30">
        <CardContent className="pt-4 pb-4">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-amber-400 mb-1">How It Works</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                1. Add your streaming platforms and paste stream keys<br />
                2. Select stream quality in Settings<br />
                3. Tap Start Streaming and choose screen share<br />
                4. Your gameplay is captured and saved as recording
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Platforms Tab
  const renderPlatforms = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Platforms</h2>
        <Dialog open={showAddPlatform} onOpenChange={setShowAddPlatform}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-700 max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-white">Add Platform</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-2 mt-2">
                {PLATFORM_PRESETS.map(preset => {
                  const alreadyAdded = platforms.some(p => p.name === preset.name);
                  return (
                    <button
                      key={preset.name}
                      onClick={() => !alreadyAdded && handleAddPreset(preset)}
                      disabled={alreadyAdded}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
                        alreadyAdded 
                          ? 'bg-slate-800/50 opacity-50 cursor-not-allowed' 
                          : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      <span className={getPlatformColor(preset.icon)}>{getPlatformIcon(preset.icon)}</span>
                      <div className="flex-1 text-left">
                        <span className="text-sm text-slate-200">{preset.name}</span>
                        <p className="text-xs text-slate-500 truncate">{preset.rtmpUrl || 'Custom RTMP'}</p>
                      </div>
                      {alreadyAdded ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Plus className="w-4 h-4 text-indigo-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      {platforms.length === 0 ? (
        <Card className="bg-slate-900/50 border-slate-800">
          <CardContent className="pt-8 pb-8 text-center">
            <Radio className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 mb-4">No platforms configured</p>
            <Button onClick={() => setShowAddPlatform(true)} className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="w-4 h-4 mr-1" /> Add Your First Platform
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {platforms.map(platform => (
            <Card key={platform.id} className="bg-slate-900/50 border-slate-800">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className={getPlatformColor(platform.icon)}>{getPlatformIcon(platform.icon)}</span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{platform.name}</h3>
                      <p className="text-xs text-slate-500">
                        {platform.streamKey ? 'Stream key configured' : 'Stream key required'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={platform.isEnabled}
                      onCheckedChange={() => togglePlatform(platform.id)}
                      className="data-[state=checked]:bg-indigo-600"
                    />
                    <button onClick={() => setEditingPlatform(platform)} className="p-1.5 rounded-md hover:bg-slate-700 text-slate-400">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => removePlatform(platform.id)} className="p-1.5 rounded-md hover:bg-red-900/30 text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                
                {editingPlatform?.id === platform.id && (
                  <div className="space-y-3 pt-3 border-t border-slate-800">
                    <div>
                      <Label className="text-xs text-slate-400">RTMP URL</Label>
                      <Input
                        value={platform.rtmpUrl}
                        onChange={e => updatePlatform(platform.id, { rtmpUrl: e.target.value })}
                        className="mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-400">Stream Key</Label>
                      <Input
                        type="password"
                        value={platform.streamKey}
                        onChange={e => updatePlatform(platform.id, { streamKey: e.target.value })}
                        placeholder="Paste your stream key"
                        className="mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => setEditingPlatform(null)} size="sm" variant="outline" className="border-slate-600 text-slate-300">
                        Done
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  // Settings Tab
  const renderSettings = () => (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">Settings</h2>
      
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="text-sm text-slate-300 flex items-center gap-2">
            <Video className="w-4 h-4 text-indigo-400" />
            Stream Quality
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {Object.entries(STREAM_QUALITY_PRESETS).map(([key, preset]) => {
            const isActive = config.resolution === key.replace('60', '') && 
              (key.includes('60') ? config.fps === 60 : config.fps === 30);
            return (
              <button
                key={key}
                onClick={() => updateConfig({
                  resolution: key.replace('60', '') as any,
                  fps: key.includes('60') ? 60 : 30,
                  bitrate: preset.bitrate / 1000,
                })}
                className={`w-full flex items-center justify-between p-3 rounded-lg border transition-colors ${
                  isActive 
                    ? 'border-indigo-500 bg-indigo-500/10' 
                    : 'border-slate-700 bg-slate-800/50 hover:bg-slate-800'
                }`}
              >
                <div className="text-left">
                  <span className={`text-sm font-medium ${isActive ? 'text-indigo-400' : 'text-slate-300'}`}>
                    {key === '720p60' ? '720p @ 60fps' : `${key} @ ${preset.fps}fps`}
                  </span>
                  <p className="text-xs text-slate-500">{preset.bitrate / 1000} kbps</p>
                </div>
                {isActive && <Check className="w-4 h-4 text-indigo-400" />}
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="text-sm text-slate-300 flex items-center gap-2">
            <Mic className="w-4 h-4 text-cyan-400" />
            Audio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-200">Include Audio</p>
              <p className="text-xs text-slate-500">Capture game audio with video</p>
            </div>
            <Switch
              checked={config.includeAudio}
              onCheckedChange={(v) => updateConfig({ includeAudio: v })}
              className="data-[state=checked]:bg-indigo-600"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="text-sm text-slate-300 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            Install as App
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-slate-400 mb-3">
            Install this web app on your home screen for quick access. Tap the menu in your browser and select &quot;Add to Home Screen&quot;.
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5" />
              <span>PWA Ready</span>
            </div>
            <div className="flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              <span>Works Offline</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader>
          <CardTitle className="text-sm text-slate-300 flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-400" />
            About
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/20">
              <Radio className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">GameStreamHub</p>
              <p className="text-xs text-indigo-400">Version 1.0.0</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Free & open-source multi-platform streaming app for mobile gamers. 
            Stream to YouTube, Twitch, Facebook, and more — all from your phone.
          </p>
        </CardContent>
      </Card>

      <button
        onClick={() => {
          if (confirm('Reset all data? This cannot be undone.')) {
            resetAll();
            toast.success('All data reset');
          }
        }}
        className="w-full py-3 rounded-xl bg-red-950/30 border border-red-800/30 text-red-400 text-sm font-medium hover:bg-red-950/50 transition-colors"
      >
        Reset All Data
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Main Content */}
      <main className="pb-20">
        <div className="max-w-lg mx-auto p-4">
          {activeTab === 'home' && renderHome()}
          {activeTab === 'platforms' && renderPlatforms()}
          {activeTab === 'settings' && renderSettings()}
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-sm border-t border-slate-800 z-50">
        <div className="max-w-lg mx-auto flex justify-around py-2">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg transition-colors ${
              activeTab === 'home' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Radio className="w-5 h-5" />
            <span className="text-[10px]">Stream</span>
          </button>
          <button
            onClick={() => setActiveTab('platforms')}
            className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg transition-colors ${
              activeTab === 'platforms' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Globe className="w-5 h-5" />
            <span className="text-[10px]">Platforms</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg transition-colors ${
              activeTab === 'settings' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px]">Settings</span>
          </button>
        </div>
      </nav>

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />

      <Toaster position="top-center" theme="dark" />
    </div>
  );
}

// PWA Install Prompt Component
function PWAInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    (deferredPrompt as any).prompt();
    const { outcome } = await (deferredPrompt as any).userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed top-4 left-4 right-4 z-50">
      <Card className="bg-indigo-950/95 border-indigo-800/50 shadow-xl">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/20">
              <Download className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Install GameStreamHub</p>
              <p className="text-xs text-slate-400">Add to home screen for instant access</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setShowPrompt(false)} size="sm" variant="outline" className="border-slate-600 text-slate-300">
                Later
              </Button>
              <Button onClick={handleInstall} size="sm" className="bg-indigo-600 hover:bg-indigo-700">
                Install
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default App;
