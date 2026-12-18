import {DEFAULT_STREAM_SCENE, normalizeScene} from './scene';

describe('scene model', () => {
  it('provides a starter gameplay scene with optional camera and chat layers', () => {
    expect(DEFAULT_STREAM_SCENE.layers.map(layer => layer.kind)).toEqual([
      'banner', 'text', 'camera', 'chat',
    ]);
    expect(DEFAULT_STREAM_SCENE.layers.find(layer => layer.kind === 'camera')?.visible).toBe(false);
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
