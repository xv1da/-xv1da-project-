package com.gamestreamhub

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SceneOverlayViewTest {
  @Test
  fun onlyPublicTextAndBannerLayersAreRenderedToViewers() {
    assertTrue(SceneOverlayView.isViewerLayerKind("banner"))
    assertTrue(SceneOverlayView.isViewerLayerKind("text"))

    // These layers are private, camera-backed, or not yet implemented.
    assertFalse(SceneOverlayView.isViewerLayerKind("chat"))
    assertFalse(SceneOverlayView.isViewerLayerKind("camera"))
    assertFalse(SceneOverlayView.isViewerLayerKind("image"))
    assertFalse(SceneOverlayView.isViewerLayerKind("event"))
    assertFalse(SceneOverlayView.isViewerLayerKind("unknown"))
  }
}
