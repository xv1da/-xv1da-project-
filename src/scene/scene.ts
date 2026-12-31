export type SceneLayerKind = 'text' | 'image' | 'camera' | 'banner' | 'chat' | 'event';

export type SceneLayer = {
  id: string;
  kind: SceneLayerKind;
  name: string;
  visible: boolean;
  /** Normalized coordinates (0..1) relative to the encoded canvas. */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  text?: string;
  /** Multiplier applied to the automatic fit-to-banner text size. */
  fontScale?: number;
  assetUri?: string;
  backgroundColor?: string;
};

export type StreamScene = {
  id: string;
  name: string;
  /** Portrait or landscape output canvas. */
  orientation: 'portrait' | 'landscape';
  backgroundColor: string;
  layers: SceneLayer[];
};

export const DEFAULT_STREAM_SCENE: StreamScene = {
  id: 'default-gameplay-portrait',
  name: 'Gameplay overlay',
  orientation: 'portrait',
  backgroundColor: '#080D18',
  layers: [
    {
      id: 'brand-banner',
      kind: 'banner',
      name: 'Top banner',
      visible: true,
      x: 0.04,
      y: 0.025,
      width: 0.92,
      height: 0.075,
      rotation: 0,
      opacity: 0.92,
      text: 'YOUR STREAM NAME',
    },
    {
      id: 'stream-label',
      kind: 'text',
      name: 'Stream label',
      visible: true,
      x: 0.06,
      y: 0.115,
      width: 0.68,
      height: 0.045,
      rotation: 0,
      opacity: 1,
      text: 'LIVE GAMEPLAY',
    },
    {
      id: 'camera-frame',
      kind: 'camera',
      name: 'Camera frame',
      visible: true,
      x: 0.68,
      y: 0.73,
      width: 0.27,
      height: 0.16,
      rotation: 0,
      opacity: 1,
    },
    {
      id: 'private-chat-hud',
      kind: 'chat',
      name: 'Private player chat',
      visible: true,
      x: 0.04,
      y: 0.72,
      width: 0.42,
      height: 0.15,
      rotation: 0,
      opacity: 0.94,
      text: 'PRIVATE CHAT · PREVIEW ONLY',
    },
    {
      id: 'footer-banner',
      kind: 'banner',
      name: 'Bottom footer',
      visible: true,
      x: 0.04,
      y: 0.91,
      width: 0.92,
      height: 0.065,
      rotation: 0,
      opacity: 0.9,
      text: 'FOLLOW · SUBSCRIBE · THANK YOU FOR WATCHING',
    },
  ],
};

const LAYER_KINDS: SceneLayerKind[] = ['text', 'image', 'camera', 'banner', 'chat', 'event'];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Keep imported/editor values inside the encoded canvas and reject malformed layers. */
export function normalizeScene(scene: StreamScene): StreamScene {
  const seen = new Set<string>();
  const layers = scene.layers
    .filter(layer => {
      if (!layer.id || seen.has(layer.id) || !LAYER_KINDS.includes(layer.kind)) return false;
      seen.add(layer.id);
      return true;
    })
    .map(layer => {
      const width = clamp(Number.isFinite(layer.width) ? layer.width : 0.1, 0.02, 1);
      const height = clamp(Number.isFinite(layer.height) ? layer.height : 0.1, 0.02, 1);
      return {
        ...layer,
        x: clamp(Number.isFinite(layer.x) ? layer.x : 0, 0, 1 - width),
        y: clamp(Number.isFinite(layer.y) ? layer.y : 0, 0, 1 - height),
        width,
        height,
        rotation: clamp(Number.isFinite(layer.rotation) ? layer.rotation : 0, -180, 180),
        opacity: clamp(Number.isFinite(layer.opacity) ? layer.opacity : 1, 0, 1),
        name: String(layer.name || layer.kind).slice(0, 48),
        ...(layer.text === undefined ? {} : {text: String(layer.text).slice(0, 240)}),
        fontScale: clamp(Number.isFinite(layer.fontScale) ? (layer.fontScale as number) : 1, 0.45, 1.8),
        ...(typeof layer.backgroundColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(layer.backgroundColor)
          ? {backgroundColor: layer.backgroundColor}
          : {}),
      };
    });
  return {
    ...scene,
    name: String(scene.name || 'Untitled scene').slice(0, 48),
    backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(scene.backgroundColor) ? scene.backgroundColor : '#080D18',
    layers,
  };
}
