import {DEFAULT_STREAM_SCENE, normalizeScene} from './scene';

describe('scene model', () => {
  it('provides a landscape gameplay preview with camera and chat placeholders plus a footer', () => {
    expect(DEFAULT_STREAM_SCENE.orientation).toBe('landscape');
    expect(DEFAULT_STREAM_SCENE.layers.map(layer => layer.kind)).toEqual([
      'banner', 'text', 'camera', 'chat', 'banner',
    ]);
    expect(DEFAULT_STREAM_SCENE.layers.find(layer => layer.kind === 'camera')?.visible).toBe(true);
    expect(DEFAULT_STREAM_SCENE.layers.find(layer => layer.kind === 'chat')?.visible).toBe(true);
    expect(DEFAULT_STREAM_SCENE.layers.find(layer => layer.kind === 'chat')?.name).toBe('Viewer chat');
    expect(DEFAULT_STREAM_SCENE.layers.find(layer => layer.id === 'brand-banner')?.y).toBeLessThan(0.1);
    expect(DEFAULT_STREAM_SCENE.layers.find(layer => layer.id === 'footer-banner')?.y).toBeGreaterThan(0.8);
  });

  it('clamps layers to the encoded canvas and bounds opacity and rotation', () => {
    const scene = normalizeScene({
      ...DEFAULT_STREAM_SCENE,
      layers: [{
        ...DEFAULT_STREAM_SCENE.layers[0],
        x: 4,
        y: -2,
        width: 2,
        height: 0.5,
        opacity: 3,
        rotation: 999,
      }],
    });
    expect(scene.layers[0]).toMatchObject({
      x: 0,
      y: 0,
      width: 1,
      height: 0.5,
      opacity: 1,
      rotation: 180,
    });
  });

  it('preserves valid custom canvas and layer background colors', () => {
    const layer = {...DEFAULT_STREAM_SCENE.layers[0], backgroundColor: '#A1B2C3'};
    const scene = normalizeScene({
      ...DEFAULT_STREAM_SCENE,
      backgroundColor: '#123ABC',
      layers: [layer],
    });
    expect(scene.backgroundColor).toBe('#123ABC');
    expect(scene.layers[0].backgroundColor).toBe('#A1B2C3');
  });

  it('drops duplicate layer IDs and sanitizes invalid canvas colors', () => {
    const layer = DEFAULT_STREAM_SCENE.layers[0];
    const scene = normalizeScene({
      ...DEFAULT_STREAM_SCENE,
      backgroundColor: 'red',
      layers: [layer, {...layer, name: 'duplicate'}],
    });
    expect(scene.backgroundColor).toBe('#080D18');
    expect(scene.layers).toHaveLength(1);
  });
});
