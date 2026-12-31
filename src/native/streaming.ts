import {NativeEventEmitter, NativeModules} from 'react-native';

export type SavedDestination = {
  id: string;
  name: string;
  serverUrl: string;
};

type NativeStreamingModule = {
  requestScreenCapture(): Promise<boolean>;
  canDrawOverlays(): Promise<boolean>;
  requestOverlayPermission(): Promise<boolean>;
  startPrivateChatHud(): Promise<boolean>;
  stopPrivateChatHud(): Promise<boolean>;
  saveDestination(name: string, serverUrl: string, streamKey: string): Promise<string>;
  listDestinations(): Promise<SavedDestination[]>;
  deleteDestination(id: string): Promise<boolean>;
  startStream(destinationIds: string[], width: number, height: number, bitrate: number, fps: number): Promise<boolean>;
  stopStream(): Promise<boolean>;
  saveScene(sceneJson: string): Promise<boolean>;
  listScenes(): Promise<string>;
  getActiveScene(): Promise<string>;
};

const nativeStreaming = NativeModules.ScreenStreaming as NativeStreamingModule | undefined;

export const streamingEvents = nativeStreaming
  ? new NativeEventEmitter(NativeModules.ScreenStreaming)
  : null;

export function isNativeStreamingAvailable(): boolean {
  return Boolean(nativeStreaming);
}

export async function canShowPrivateChatOverlay(): Promise<boolean> {
  if (!nativeStreaming) return false;
  return nativeStreaming.canDrawOverlays();
}

export async function requestPrivateChatOverlayPermission(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android overlay permissions are not available in this build.');
  return nativeStreaming.requestOverlayPermission();
}

export async function startPrivateChatHud(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.startPrivateChatHud();
}

export async function stopPrivateChatHud(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.stopPrivateChatHud();
}

export async function requestScreenCapturePermission(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.requestScreenCapture();
}

export async function saveStreamingDestination(name: string, serverUrl: string, streamKey: string): Promise<string> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.saveDestination(name, serverUrl, streamKey);
}

export async function getStreamingDestinations(): Promise<SavedDestination[]> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.listDestinations();
}

export async function removeStreamingDestination(id: string): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.deleteDestination(id);
}

export async function startScreenStream(
  destinationIds: string[],
  options: {width: number; height: number; bitrate: number; fps: number},
): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.startStream(destinationIds, options.width, options.height, options.bitrate, options.fps);
}

export async function saveStreamScene(sceneJson: string): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android scene storage is not available in this build.');
  return nativeStreaming.saveScene(sceneJson);
}

export async function getActiveStreamScene(): Promise<string> {
  if (!nativeStreaming) throw new Error('Native Android scene storage is not available in this build.');
  return nativeStreaming.getActiveScene();
}

export async function getSavedStreamScenes(): Promise<string> {
  if (!nativeStreaming) throw new Error('Native Android scene storage is not available in this build.');
  return nativeStreaming.listScenes();
}

export async function stopScreenStream(): Promise<boolean> {
  if (!nativeStreaming) throw new Error('Native Android streaming is not available in this build.');
  return nativeStreaming.stopStream();
}
