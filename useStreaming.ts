import { useState, useRef, useCallback, useEffect } from 'react';
import type { StreamStatus } from '@/types/stream';

export function useStreaming() {
  const [status, setStatus] = useState<StreamStatus>({
    isStreaming: false,
    startTime: null,
    duration: 0,
    activePlatforms: [],
    errors: [],
  });
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const durationRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const requestScreenCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
        audio: true,
      });
      
      setPreviewStream(stream);
      
      stream.getVideoTracks()[0].onended = () => {
        setPreviewStream(null);
        stopStreaming();
      };
      
      return true;
    } catch (error) {
      console.error('Screen capture error:', error);
      return false;
    }
  }, []);

  const stopScreenCapture = useCallback(() => {
    if (previewStream) {
      previewStream.getTracks().forEach(track => track.stop());
      setPreviewStream(null);
    }
  }, [previewStream]);

  const startStreaming = useCallback(async () => {
    if (!previewStream) {
      const captured = await requestScreenCapture();
      if (!captured) return false;
      return false; // Need to call again after capture
    }

    try {
      // Check supported MIME types
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(previewStream, {
        mimeType,
        videoBitsPerSecond: 3000000,
        audioBitsPerSecond: 128000,
      });

      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstart = () => {
        setStatus({
          isStreaming: true,
          startTime: Date.now(),
          duration: 0,
          activePlatforms: [],
          errors: [],
        });
        
        durationRef.current = setInterval(() => {
          setStatus(prev => ({
            ...prev,
            duration: prev.startTime ? Math.floor((Date.now() - prev.startTime) / 1000) : 0,
          }));
        }, 1000);
      };

      recorder.onstop = () => {
        if (durationRef.current) {
          clearInterval(durationRef.current);
        }
        setStatus(prev => ({
          ...prev,
          isStreaming: false,
          startTime: null,
        }));
        setRecordedChunks(chunks);
      };

      recorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        setStatus(prev => ({
          ...prev,
          isStreaming: false,
          errors: [...prev.errors, { platformId: 'recorder', message: 'Recording error', timestamp: Date.now() }],
        }));
      };

      recorder.start(1000); // Collect data every second
      setMediaRecorder(recorder);
      
      return true;
    } catch (error: any) {
      console.error('Streaming error:', error);
      setStatus(prev => ({
        ...prev,
        errors: [...prev.errors, { platformId: 'system', message: error.message, timestamp: Date.now() }],
      }));
      return false;
    }
  }, [previewStream, requestScreenCapture]);

  const stopStreaming = useCallback(() => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    if (durationRef.current) {
      clearInterval(durationRef.current);
    }
    setMediaRecorder(null);
  }, [mediaRecorder]);

  const downloadRecording = useCallback(() => {
    if (recordedChunks.length === 0) return;
    
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stream-recording-${new Date().toISOString()}.webm`;
    a.click();
    URL.revokeObjectURL(url);
  }, [recordedChunks]);

  useEffect(() => {
    return () => {
      if (durationRef.current) {
        clearInterval(durationRef.current);
      }
      if (previewStream) {
        previewStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [previewStream]);

  return {
    status,
    previewStream,
    recordedChunks,
    requestScreenCapture,
    stopScreenCapture,
    startStreaming,
    stopStreaming,
    downloadRecording,
  };
}
