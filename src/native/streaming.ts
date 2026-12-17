import {NativeEventEmitter, NativeModules} from 'react-native';

type NativeStreamingModule = {
  requestScreenCapture(): Promise<boolean>;
  startStream(destinations: string[], width: number, height: number, bitrate: number, fps: number): Promise<boolean>;
  stopStream(): Promise<boolean>;
};

const nativeStreaming = NativeModules.ScreenStreaming as NativeStreamingModule | undefined;

export const streamingEvents = nativeStreaming
  ? new NativeEventEmitter(NativeModules.ScreenStreaming)
  : null;

export function isNativeStreamingAvailable(): boolean {
  return Boolean(nativeStreaming);
}

export async function requestScreenCapturePermission(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.requestScreenCapture();
}

export async function startScreenStream(
  destinations: string[],
  options: {width: number; height: number; bitrate: number; fps: number},
): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.startStream(destinations, options.width, options.height, options.bitrate, options.fps);
}

export async function stopScreenStream(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.stopStream();
}
