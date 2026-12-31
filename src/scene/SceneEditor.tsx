import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Alert, Modal} from 'react-native';
import {getActiveStreamScene, getSavedStreamScenes, saveStreamScene} from '../native/streaming';
import {addDiagnosticEvent} from '../debug/diagnostics';
import {PanResponder, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {DEFAULT_STREAM_SCENE, normalizeScene, type SceneLayer, type StreamScene} from './scene';

const cloneDefault = (): StreamScene => JSON.parse(JSON.stringify(DEFAULT_STREAM_SCENE)) as StreamScene;

export default function SceneEditor({debugEnabled, orientation = 'landscape'}: {debugEnabled: boolean; orientation?: 'portrait' | 'landscape'}) {
  const [scene, setScene] = useState<StreamScene>(cloneDefault);
  const [selectedId, setSelectedId] = useState(scene.layers[0]?.id ?? '');
  const [savedScenes, setSavedScenes] = useState<StreamScene[]>([]);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [activeSceneId, setActiveSceneId] = useState(scene.id);
  const [canvasSize, setCanvasSize] = useState({width: 0, height: 0});
  const dragStart = useRef<Record<string, {x: number; y: number}>>({});
  const loadedRef = useRef(false);
  const sceneRef = useRef(scene);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  sceneRef.current = scene;

  useEffect(() => {
    if (debugEnabled) addDiagnosticEvent('Studio preview opened');
  }, [debugEnabled]);

  useEffect(() => {
    setScene(current => normalizeScene({...current, orientation}));
  }, [orientation]);

  useEffect(() => {
    let mounted = true;
    Promise.all([getSavedStreamScenes(), getActiveStreamScene()]).then(([json, activeJson]) => {
      if (!mounted) return;
      const parsed = JSON.parse(json) as StreamScene[];
      const restoredRaw = activeJson ? JSON.parse(activeJson) as StreamScene : parsed.find(item => item.id === DEFAULT_STREAM_SCENE.id);
      const restored = restoredRaw ? normalizeScene({...restoredRaw, orientation}) : normalizeScene({...cloneDefault(), orientation});
      setSavedScenes(parsed.map(normalizeScene));
      setScene(restored);
      setActiveSceneId(restored.id);
      setSelectedId(restored.layers[0]?.id ?? '');
      loadedRef.current = true;
    }).catch(() => { if (mounted) loadedRef.current = true; });
    return () => { mounted = false; };
  }, [orientation]);

  // Auto-save edits after a short pause, and flush the latest layout when leaving the editor.
  useEffect(() => {
    if (!loadedRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const latest = sceneRef.current;
      saveStreamScene(JSON.stringify(latest)).then(() => {
        setSavedScenes(current => [...current.filter(item => item.id !== latest.id), latest]);
        setActiveSceneId(latest.id);
      }).catch(() => addDiagnosticEvent('Scene auto-save failed'));
    }, 450);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [scene]);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (loadedRef.current) saveStreamScene(JSON.stringify(sceneRef.current)).catch(() => addDiagnosticEvent('Scene save on exit failed'));
  }, []);

  const saveCurrentScene = async () => {
    setSaving(true);
    try {
      await saveStreamScene(JSON.stringify(scene));
      setSavedScenes(current => [...current.filter(item => item.id !== scene.id), scene]);
      setActiveSceneId(scene.id);
      Alert.alert('Scene saved', 'Your layout is saved on this device and can be loaded again.');
    } catch {
      Alert.alert('Could not save scene', 'Scene storage is unavailable. Please try again on the Android app.');
    } finally {
      setSaving(false);
    }
  };

  const loadScene = async (saved: StreamScene) => {
    const restored = normalizeScene({...saved, orientation});
    try {
      await saveStreamScene(JSON.stringify(restored));
      setScene(restored);
      setSavedScenes(current => [...current.filter(item => item.id !== restored.id), restored]);
      setActiveSceneId(restored.id);
      setSelectedId(restored.layers[0]?.id ?? '');
      setPreviewMode(true);
    } catch {
      Alert.alert('Could not activate layout', 'The selected layout could not be saved as the active streaming layout.');
    }
  };
  const createLayout = () => {
    const id = 'layout-' + Date.now().toString(36);
    const next: StreamScene = normalizeScene({
      ...scene,
      id,
      name: 'New layout',
      layers: scene.layers.map((layer, index) => ({...layer, id: id + '-layer-' + index})),
    });
    setScene(next);
    setActiveSceneId(id);
    setSelectedId(next.layers[0]?.id ?? '');
  };

  const selected = useMemo(() => scene.layers.find(layer => layer.id === selectedId), [scene.layers, selectedId]);

  const updateLayer = (id: string, patch: Partial<SceneLayer>) => {
    setScene(current => normalizeScene({...current, layers: current.layers.map(layer => layer.id === id ? {...layer, ...patch} : layer)}));
  };
  const addLayer = (kind: 'text' | 'banner') => {
    const id = kind + '-' + Date.now().toString(36);
    const layer: SceneLayer = {
      id, kind, name: kind === 'banner' ? 'New banner' : 'New text',
      visible: true, x: 0.12, y: kind === 'banner' ? 0.2 : 0.32,
      width: 0.76, height: kind === 'banner' ? 0.1 : 0.06,
      rotation: 0, opacity: 1, fontScale: 1, text: kind === 'banner' ? 'YOUR BANNER' : 'Your text',
    };
    setScene(current => ({...current, layers: [...current.layers, layer]}));
    setSelectedId(id);
  };
  const nudge = (dx: number, dy: number) => {
    if (!selected) return;
    updateLayer(selected.id, {x: selected.x + dx, y: selected.y + dy});
  };
  const cycleSceneBackground = () => {
    const palette = ['#080D18', '#102A43', '#1F2937', '#312E81', '#3F1D2E', '#163A2A'];
    const index = palette.indexOf(scene.backgroundColor.toUpperCase());
    setScene(current => normalizeScene({...current, backgroundColor: palette[(index + 1) % palette.length]}));
  };
  const cycleLayerColor = () => {
    if (!selected) return;
    const palette = ['#173B68', '#7C2D12', '#14532D', '#581C87', '#0F172A', '#9F1239'];
    const current = selected.backgroundColor ?? (selected.kind === 'banner' ? '#173B68' : '#0F172A');
    const index = palette.indexOf(current.toUpperCase());
    updateLayer(selected.id, {backgroundColor: palette[(index + 1) % palette.length]});
  };
  const changeTextSize = (amount: number) => {
    if (!selected) return;
    updateLayer(selected.id, {fontScale: Math.max(0.45, Math.min(1.8, (selected.fontScale ?? 1) + amount))});
  };
  const resize = (amount: number) => {
    if (!selected) return;
    updateLayer(selected.id, {width: selected.width + amount, height: selected.height + amount * 0.35});
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.editorTop}>
        <View style={{flex: 1}}>
          <Text style={styles.heading}>{previewMode ? 'Viewer preview' : 'Scene & overlay editor'}</Text>
          <Text style={styles.help}>{previewMode ? `This is the ${orientation === 'landscape' ? 'landscape 16:9' : 'portrait 9:16'} viewer composition. Camera is still a visual placeholder.` : 'Choose a scene to preview it at full phone-screen size, then edit directly on the viewer canvas.'}</Text>
        </View>
        <Pressable style={styles.action} onPress={() => setPreviewMode(value => !value)}><Text style={styles.actionText}>{previewMode ? 'Edit layout' : 'Full-screen preview'}</Text></Pressable>
      </View>
      {!previewMode ? <>
        <Text style={styles.label}>LAYOUT NAME</Text>
        <TextInput value={scene.name} onChangeText={name => setScene(current => ({...current, name: name.slice(0, 48)}))} placeholder="Name this layout" placeholderTextColor="#8492a6" style={styles.input} />
      </> : null}
      <View style={styles.previewHeader}><Text style={styles.previewLabel}>{orientation === 'landscape' ? 'LANDSCAPE VIEWER SCREEN · 16:9' : 'PORTRAIT VIEWER SCREEN · 9:16'}</Text><Text style={styles.previewTag}>{previewMode ? 'VIEWER PREVIEW' : 'EDITABLE'}</Text></View>
      <View style={[styles.canvas, {backgroundColor: scene.backgroundColor, aspectRatio: orientation === 'landscape' ? 16 / 9 : 9 / 16}]} onLayout={event => {
        const {width, height} = event.nativeEvent.layout;
        setCanvasSize({width, height});
      }}>
        <View pointerEvents="none" style={styles.gameplayPlaceholder}><Text style={styles.gameplayPlaceholderTitle}>GAMEPLAY AREA</Text><Text style={styles.gameplayPlaceholderHint}>Your captured game appears behind the viewer graphics</Text></View>
        {scene.layers.filter(layer => layer.visible).map(layer => {
          const dragResponder = PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
              dragStart.current[layer.id] = {x: layer.x, y: layer.y};
              setSelectedId(layer.id);
            },
            onPanResponderMove: (_event, gesture) => {
              const origin = dragStart.current[layer.id];
              if (!origin || canvasSize.width <= 0 || canvasSize.height <= 0) return;
              updateLayer(layer.id, {
                x: Math.max(0, Math.min(1 - layer.width, origin.x + gesture.dx / canvasSize.width)),
                y: Math.max(0, Math.min(1 - layer.height, origin.y + gesture.dy / canvasSize.height)),
              });
            },
            onPanResponderRelease: () => { delete dragStart.current[layer.id]; },
            onPanResponderTerminate: () => { delete dragStart.current[layer.id]; },
          });
          return (
          <Pressable key={layer.id} {...dragResponder.panHandlers} onPress={() => setSelectedId(layer.id)} style={[
            styles.layer,
            layer.kind === 'banner' && styles.bannerLayer,
            layer.kind === 'text' && styles.textLayer,
            layer.kind === 'camera' && styles.cameraLayer,
            layer.kind === 'chat' && styles.chatLayer,
            {left: `${layer.x * 100}%`, top: `${layer.y * 100}%`, width: `${layer.width * 100}%`, height: `${layer.height * 100}%`, opacity: layer.opacity, backgroundColor: layer.backgroundColor ?? (layer.kind === 'banner' ? '#173b68' : layer.kind === 'text' ? 'rgba(15,23,42,0.72)' : undefined), transform: [{rotate: `${layer.rotation}deg`}]},
            selectedId === layer.id && styles.selectedLayer,
          ]}>
            <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.55} style={[styles.layerText, {fontSize: Math.max(8, Math.min(26, canvasSize.height * layer.height * 0.56 * (layer.fontScale ?? 1)))}]}>{layer.kind === 'chat' ? 'PLAYER CHAT · PRIVATE' : layer.kind === 'camera' ? 'CAMERA · VIEWERS' : layer.text || layer.name}</Text>
          </Pressable>
          );
        })}
      </View>
      {!previewMode ? <>
      <View style={styles.actions}>
        <Pressable style={styles.action} onPress={createLayout}><Text style={styles.actionText}>+ New layout</Text></Pressable>
        <Pressable style={styles.action} disabled={saving} onPress={saveCurrentScene}><Text style={styles.actionText}>{saving ? 'Saving…' : 'Save layout'}</Text></Pressable>
        <Pressable style={styles.action} onPress={() => addLayer('text')}><Text style={styles.actionText}>+ Add text</Text></Pressable>
        <Pressable style={styles.action} onPress={() => addLayer('banner')}><Text style={styles.actionText}>+ Add banner</Text></Pressable>
        <Pressable style={styles.action} onPress={cycleSceneBackground}><Text style={styles.actionText}>Canvas colour</Text></Pressable>
      </View>
      {savedScenes.length > 0 ? (
        <View style={styles.savedScenes}>
          <Text style={styles.label}>SAVED LAYOUTS</Text>
          <View style={styles.actions}>
            {savedScenes.map(saved => <Pressable key={saved.id} style={[styles.action, activeSceneId === saved.id && styles.activeScene]} onPress={() => loadScene(saved)}><Text style={styles.actionText}>{saved.name}</Text></Pressable>)}
          </View>
        </View>
      ) : null}
      <Text style={styles.label}>LAYERS</Text>
      {scene.layers.map(layer => (
        <Pressable key={layer.id} onPress={() => setSelectedId(layer.id)} style={[styles.layerRow, selectedId === layer.id && styles.layerRowSelected]}>
          <Text style={styles.layerName}>{layer.name}</Text>
          <Text style={styles.layerState}>{layer.visible ? 'Shown' : 'Hidden'}</Text>
          <Pressable onPress={() => updateLayer(layer.id, {visible: !layer.visible})}><Text style={styles.link}>{layer.visible ? 'Hide' : 'Show'}</Text></Pressable>
        </Pressable>
      ))}
      {selected ? (
        <View style={styles.controls}>
          <Text style={styles.label}>EDIT: {selected.name.toUpperCase()}</Text>
          <TextInput value={selected.text ?? ''} onChangeText={text => updateLayer(selected.id, {text})} placeholder="Layer text" placeholderTextColor="#8492a6" style={styles.input} />
          <Text style={styles.help}>Move layer</Text>
          <View style={styles.pad}>
            <Pressable style={styles.control} onPress={() => nudge(0, -0.02)}><Text style={styles.controlText}>↑</Text></Pressable>
            <View style={styles.padRow}>
              <Pressable style={styles.control} onPress={() => nudge(-0.02, 0)}><Text style={styles.controlText}>←</Text></Pressable>
              <Pressable style={styles.control} onPress={() => nudge(0, 0.02)}><Text style={styles.controlText}>↓</Text></Pressable>
              <Pressable style={styles.control} onPress={() => nudge(0.02, 0)}><Text style={styles.controlText}>→</Text></Pressable>
            </View>
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.action} onPress={() => changeTextSize(-0.15)}><Text style={styles.actionText}>A− Text</Text></Pressable>
            <Pressable style={styles.action} onPress={() => changeTextSize(0.15)}><Text style={styles.actionText}>A+ Text</Text></Pressable>
            <Pressable style={styles.action} onPress={() => resize(-0.03)}><Text style={styles.actionText}>− Smaller</Text></Pressable>
            <Pressable style={styles.action} onPress={() => resize(0.03)}><Text style={styles.actionText}>+ Larger</Text></Pressable>
            <Pressable style={styles.action} onPress={cycleLayerColor}><Text style={styles.actionText}>Change colour</Text></Pressable>
            <Pressable style={styles.action} onPress={() => updateLayer(selected.id, {rotation: Math.max(-180, selected.rotation - 15)})}><Text style={styles.actionText}>↶ Rotate</Text></Pressable>
            <Pressable style={styles.action} onPress={() => updateLayer(selected.id, {rotation: Math.min(180, selected.rotation + 15)})}><Text style={styles.actionText}>↷ Rotate</Text></Pressable>
            <Pressable style={styles.action} onPress={() => updateLayer(selected.id, {opacity: Math.max(0.2, selected.opacity - 0.2)})}><Text style={styles.actionText}>− Opacity</Text></Pressable>
            <Pressable style={styles.action} onPress={() => updateLayer(selected.id, {opacity: Math.min(1, selected.opacity + 0.2)})}><Text style={styles.actionText}>+ Opacity</Text></Pressable>
            <Pressable style={[styles.action, styles.deleteAction]} onPress={() => {
              const remaining = scene.layers.filter(layer => layer.id !== selected.id);
              setScene(current => ({...current, layers: remaining}));
              setSelectedId(remaining[0]?.id ?? '');
            }}><Text style={styles.deleteText}>Delete layer</Text></Pressable>
          </View>
        </View>
      ) : null}
      <Text style={styles.note}>The viewer canvas excludes private player chat. The camera frame is currently a placement preview, not a live camera feed. The banner, text and footer are the only currently rendered native viewer graphics.</Text>
      </> : <Text style={styles.note}>Private player chat is hidden from viewers. Drag an element to reposition it, or choose Edit this layout for detailed controls.</Text>}
      <Modal visible={previewMode} animationType="fade" presentationStyle="fullScreen" onRequestClose={() => setPreviewMode(false)}>
        <View style={styles.previewScreen}>
          <View style={styles.previewToolbar}>
            <View style={{flex: 1}}>
              <Text style={styles.previewScreenTitle}>Viewer preview</Text>
              <Text style={styles.previewScreenHint}>{orientation === 'landscape' ? 'Landscape broadcast · 16:9' : 'Portrait broadcast · 9:16'} · drag elements to position</Text>
            </View>
            <Pressable accessibilityRole="button" style={styles.closePreview} onPress={() => setPreviewMode(false)}><Text style={styles.closePreviewText}>Close</Text></Pressable>
          </View>
          <View onLayout={event => { const {width, height} = event.nativeEvent.layout; setCanvasSize({width, height}); }} style={[styles.modalCanvas, {backgroundColor: scene.backgroundColor, aspectRatio: orientation === 'landscape' ? 16 / 9 : 9 / 16}]}>
            <View pointerEvents="none" style={styles.gameplayPlaceholder}><Text style={styles.gameplayPlaceholderTitle}>GAMEPLAY AREA</Text><Text style={styles.gameplayPlaceholderHint}>Captured game video appears here</Text></View>
            {scene.layers.filter(layer => layer.visible && layer.kind !== 'chat').map(layer => {
              const modalDragResponder = PanResponder.create({
                onStartShouldSetPanResponder: () => true,
                onMoveShouldSetPanResponder: () => true,
                onPanResponderGrant: () => {
                  dragStart.current[layer.id] = {x: layer.x, y: layer.y};
                  setSelectedId(layer.id);
                },
                onPanResponderMove: (_event, gesture) => {
                  const origin = dragStart.current[layer.id];
                  if (!origin || canvasSize.width <= 0 || canvasSize.height <= 0) return;
                  updateLayer(layer.id, {
                    x: Math.max(0, Math.min(1 - layer.width, origin.x + gesture.dx / canvasSize.width)),
                    y: Math.max(0, Math.min(1 - layer.height, origin.y + gesture.dy / canvasSize.height)),
                  });
                },
                onPanResponderRelease: () => { delete dragStart.current[layer.id]; },
                onPanResponderTerminate: () => { delete dragStart.current[layer.id]; },
              });
              return (
              <Pressable key={layer.id} {...modalDragResponder.panHandlers} onPress={() => setSelectedId(layer.id)} style={[
                styles.layer,
                layer.kind === 'banner' && styles.bannerLayer,
                layer.kind === 'text' && styles.textLayer,
                layer.kind === 'camera' && styles.cameraLayer,
                {left: `${layer.x * 100}%`, top: `${layer.y * 100}%`, width: `${layer.width * 100}%`, height: `${layer.height * 100}%`, opacity: layer.opacity, backgroundColor: layer.backgroundColor ?? (layer.kind === 'banner' ? '#173b68' : layer.kind === 'text' ? 'rgba(15,23,42,0.72)' : undefined), transform: [{rotate: `${layer.rotation}deg`}]},
                selectedId === layer.id && styles.selectedLayer,
              ]}>
                <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.55} style={[styles.layerText, {fontSize: Math.max(8, Math.min(26, canvasSize.height * layer.height * 0.56 * (layer.fontScale ?? 1)))}]}>{layer.kind === 'camera' ? 'CAMERA · VIEWERS' : layer.text || layer.name}</Text>
              </Pressable>
              );
            })}
          </View>
          <Text style={styles.previewScreenFootnote}>Camera is a placeholder. Private player chat is hidden from viewers. Drag visible elements to reposition them.</Text>
          <Pressable style={styles.editFromPreview} onPress={() => setPreviewMode(false)}><Text style={styles.editFromPreviewText}>Edit this layout</Text></Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {gap: 10},
  heading: {color: '#f8fafc', fontSize: 17, fontWeight: '700'},
  help: {color: '#a7b3c7', fontSize: 12, lineHeight: 17},
  previewHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  previewLabel: {color: '#93c5fd', fontSize: 10, fontWeight: '800', letterSpacing: 1},
  previewTag: {color: '#fcd34d', fontSize: 9, fontWeight: '800'},
  canvas: {width: '100%', maxWidth: 420, alignSelf: 'center', aspectRatio: 9 / 16, backgroundColor: '#080d18', borderRadius: 12, borderWidth: 1, borderColor: '#42516a', overflow: 'hidden', position: 'relative'},
  previewScreen: {flex: 1, backgroundColor: '#080d18', paddingHorizontal: 12, paddingTop: 18, paddingBottom: 14, alignItems: 'center', justifyContent: 'center', gap: 12},
  previewToolbar: {width: '100%', maxWidth: 460, flexDirection: 'row', alignItems: 'center', gap: 12},
  previewScreenTitle: {color: '#f8fafc', fontSize: 18, fontWeight: '800'},
  previewScreenHint: {color: '#93c5fd', fontSize: 11, marginTop: 2},
  closePreview: {paddingHorizontal: 16, paddingVertical: 10, borderRadius: 9, backgroundColor: '#1b3150'},
  closePreviewText: {color: '#fff', fontWeight: '700', fontSize: 12},
  modalCanvas: {width: '100%', maxWidth: 460, maxHeight: '78%', aspectRatio: 9 / 16, borderRadius: 14, borderWidth: 1, borderColor: '#42516a', overflow: 'hidden', position: 'relative'},
  gameplayPlaceholder: {position: 'absolute', left: '8%', top: '34%', width: '84%', height: '30%', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(148,163,184,0.24)', borderStyle: 'dashed', borderRadius: 10},
  gameplayPlaceholderTitle: {color: '#64748b', fontSize: 13, fontWeight: '900', letterSpacing: 1.4},
  gameplayPlaceholderHint: {color: '#64748b', fontSize: 9, marginTop: 5, textAlign: 'center', paddingHorizontal: 8},
  previewScreenFootnote: {color: '#cbd5e1', fontSize: 10, textAlign: 'center', maxWidth: 440},
  editFromPreview: {width: '100%', maxWidth: 460, alignItems: 'center', padding: 13, borderRadius: 10, backgroundColor: '#1d4ed8'},
  editFromPreviewText: {color: '#fff', fontWeight: '800', fontSize: 13},
  editorTop: {flexDirection: 'row', alignItems: 'center', gap: 8},
  layer: {position: 'absolute', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'transparent', padding: 2},
  selectedLayer: {borderColor: '#60a5fa', borderStyle: 'dashed'},
  bannerLayer: {backgroundColor: '#173b68', borderRadius: 5},
  textLayer: {backgroundColor: 'rgba(15,23,42,0.72)'},
  cameraLayer: {backgroundColor: '#334155', borderRadius: 8, borderColor: '#93c5fd', borderStyle: 'dashed'},
  chatLayer: {backgroundColor: 'rgba(15,23,42,0.96)', borderRadius: 5, borderColor: '#4ade80', borderStyle: 'dashed'},
  layerText: {color: '#ffffff', fontSize: 10, fontWeight: '800', textAlign: 'center'},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 7},
  savedScenes: {gap: 6},
  activeScene: {borderColor: '#60a5fa', backgroundColor: '#24466f'},
  deleteAction: {borderColor: '#7f1d1d', backgroundColor: '#3b1118'},
  deleteText: {color: '#fecaca', fontSize: 11, fontWeight: '700'},
  action: {backgroundColor: '#1b3150', borderWidth: 1, borderColor: '#38577e', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9},
  actionText: {color: '#dbeafe', fontSize: 11, fontWeight: '700'},
  label: {color: '#93c5fd', fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginTop: 3},
  layerRow: {flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: 8, backgroundColor: '#0b1422'},
  layerRowSelected: {borderWidth: 1, borderColor: '#60a5fa'},
  layerName: {color: '#e2e8f0', fontSize: 12, fontWeight: '600', flex: 1},
  layerState: {color: '#94a3b8', fontSize: 10},
  link: {color: '#7dd3fc', fontSize: 11, fontWeight: '700', padding: 3},
  controls: {backgroundColor: '#0b1422', borderRadius: 10, padding: 10, gap: 9},
  input: {backgroundColor: '#111b2b', borderWidth: 1, borderColor: '#334155', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, color: '#f8fafc', fontSize: 12},
  pad: {alignItems: 'center', gap: 5},
  padRow: {flexDirection: 'row', gap: 5},
  control: {minWidth: 42, alignItems: 'center', justifyContent: 'center', padding: 9, backgroundColor: '#1b3150', borderRadius: 8},
  controlText: {color: '#fff', fontSize: 16, fontWeight: '800'},
  note: {color: '#fcd34d', fontSize: 10, lineHeight: 15},
});
