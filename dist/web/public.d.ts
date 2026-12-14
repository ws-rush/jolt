export type { ListChanges, WebListChangesOptions, WebListAdapter, } from './list-changes.js';
export type { WebRig, RigDefinition, RigPart, RigSocket, RigTransform } from './rig.js';
export type { WebGradientText, WebGradientTextOptions } from './gradient-text.js';
export { cubicBezier } from '../core/easing.js';
export { origamiSpring, springs } from '../core/transition.js';
export { presets } from '../core/presets.js';
export { createPreset } from '../core/preset-recipe.js';
export type { PortablePresetName, PresetParameters, PresetRecipe, } from '../core/preset-recipe.js';
export type { WebBehaviorContext, WebMotionBehavior, BehaviorRun, BehaviorResult, BehaviorStatus, MotionBehaviorsOptions, MotionBehaviors, } from './behaviors.js';
export type { TimelineCue, TimelineCueOptions, CuedTimeline, } from '../core/timeline-cues.js';
export { resolveListTarget } from './return-target.js';
export type { WebDropZoneOptions, DropZones, DropTarget, DropEvent, DropMoveEvent, DropPadding, DropRect, DropEffect, } from './drop-zones.js';
export type { WebReturnContext, WebReturnTarget, WebListTargetOptions, } from './return-target.js';
export type { WebNavigationEntry, WebNavigationEntryOptions } from './navigation-entry.js';
export type { WebInteractiveNavigation, WebInteractiveNavigationOptions, WebNavigationState, } from './interactive-navigation.js';
export type { WebGlass, WebGlassOptions } from './glass.js';
export type { WebSensorKind, WebSensorStatus, WebSensorOptions, WebSensor, WebRotationSensor, WebGravitySensor, WebVectorSensor, } from './sensors.js';
export type { Haptic, HapticStyle, HapticOptions, WebHapticResult } from './haptics.js';
export type { WebKeyboardState, WebKeyboardOptions, WebKeyboardSubscription, } from './keyboard.js';
export type { WebSheetSnap, WebSheetChangeCause, WebBottomSheetOptions, WebBottomSheet, } from './bottom-sheet.js';
export type { WebCarousel, WebCarouselCause, WebCarouselEffect, WebCarouselOptions, } from './carousel.js';
export type { WebSwipeDirection, WebSwipeToDismiss, WebSwipeToDismissOptions, } from './swipe-dismiss.js';
export type { WebModalState, WebInteractiveModalOptions, WebInteractiveModal, } from './interactive-modal.js';
export type { WebSharedNavigationOptions, WebSharedNavigationRequest, WebSharedNavigationResult, WebSharedNavigationOperation, WebSharedNavigation, } from './shared-navigation.js';
export type { WebPhysicsVector, WebPhysicsLine, WebPhysicsAttachment, WebPhysicsSnap, WebPhysicsDrag, WebCircleBody, WebPhysicsSpring, WebPhysicsOptions, WebPhysicsSnapshot, WebPhysicsWorld, } from './physics.js';
export type { WebSymbolEffectName, WebSymbolEffectOptions, WebSymbolEffect, } from './symbol-effect.js';
export type { WebDrawingOptions, WebDrawingOptions as DrawingOptions } from './drawing.js';
export type { Drawing, DrawingValues, DrawingItem, DrawingStyle, DrawingSnapshot, } from '../core/drawing.js';
export { drawingLimits } from '../core/drawing.js';
export type { WebParticles, WebParticleOptions, WebConfettiOptions } from './particles.js';
export type { WebBlur, WebBlurOptions } from './blur.js';
export type { WebShape, WebShapeOptions, WebShapeValues } from './shape.js';
export type { WebLiquid, WebLiquidOptions } from './liquid.js';
export type { WebImageEffect, WebImageEffectName, WebImageEffectOptions, } from './image-effect.js';
export type { WebGradient, WebGradientOptions, WebGradientValues, WebGradientBindings, WebGradientType, } from './gradient.js';
export type { WebShimmerOptions, WebLoaderOptions, WebLoadingEffect } from './loading.js';
export type { WebRevealOptions, WebConcealOptions } from './reveal.js';
export type { WebTextOptions, WebRollOptions } from './text-effect.js';
export type { WebZoomable, WebZoomableOptions, WebZoomState, WebPhotoDismissal, } from './zoomable.js';
export type { WebScrollHeader, WebScrollHeaderOptions, WebRefreshContext, WebHeaderItem, } from './scroll-header.js';
export type { WebReorder, WebReorderOptions, WebReorderItem, WebReorderCancelReason, } from './reorder.js';
export type { ReorderKey, ReorderMove } from '../core/reorder.js';
export type { WebGestures, WebGesturesOptions, WebGestureBounds, WebGesturePosition, WebGestureEvent, } from './gestures.js';
export type { WebGestureScrollOptions } from './gesture-scroll.js';
export type { WebPathDrawing, WebPathOptions, WebPathTransition } from './stroke.js';
export type { WebMotionStates, WebMotionState, WebMotionDefinitions, WebMotionStatesOptions, WebStateTransition, } from './motion-states.js';
export type { WebStep, WebTimelineStep, WebSequenceOptions, SequencePosition, PlayableAnimation, TimelineAnimation, } from './sequence.js';
export type { WebDecayOptions, WebDecayVelocity } from './decay.js';
export type { WebValueAnimationOptions } from './value-playback.js';
export type { WebSharedLayout, WebSharedLayoutOptions, WebSharedLayoutAnimation, WebSharedLayoutResult, } from './shared-layout.js';
export type { WebDiagnostics, WebDiagnosticsOptions, WebDiagnosticEvent, WebDiagnosticReason, WebDiagnosticSnapshot, WebDiagnosticTarget, } from './diagnostics.js';
export type { WebProperty, WebPropertyDefinition, WebPropertyGroup, WebGroupValues, } from './property.js';
export type { RenderActivity, RenderActivityAdapter } from '../core/render-activity.js';
export type { WebItem, WebItemKey, WebItemsOptions, WebItemsAnimation } from './items.js';
export type { WebMotionScope, WebMotionResource } from './scope.js';
export type { WebPointerFollow, WebPointerOptions } from './pointer.js';
export type { WebViewportEntrance, WebViewportOptions } from './viewport.js';
export type { WebDrag, WebDragOptions, WebDragEvent, WebDragRelease } from './drag.js';
export type { WebSpringOptions, WebSpringValue } from './spring-value.js';
export type { WebMotionValue, WebReadableValue, WebBindings, WebBinding, WebMapOptions, } from './value.js';
export type { WebElementScrollRange, WebScrollAlignment, WebScrollEdge, } from './scroll-range.js';
export type { WebScrollValueOptions, WebScrollSource, WebScrollValue, WebScrollKeyframes, WebScrollOptions, WebScrollLink, } from './scroll.js';
export type { WebSizeAnimation, WebSizeOptions, WebSizeValues } from './size.js';
export type { WebColorValue } from './value.js';
export type { WebLayoutOptions } from './layout.js';
export type { WebSeekableStep, WebSceneOptions } from './scene.js';
export type { WebPress, WebPressOptions, WebPressState } from './press.js';
import type { PlaybackAnimation, RuntimeOptions } from './types.js';
export type { AnimateOptions, KeyframeProperty, KeyframeValue, Keyframes, Preset, Property, RuntimeOptions, SpringName, Stagger, Transition, Values, WebConfig, } from './types.js';
/** Experimental finite playback handle. Activation/disposal resolves ready. */
export interface WebAnimation extends PlaybackAnimation {
    readonly ready: Promise<void>;
    /** Cancel only selected channels still owned by this handle. */
    stop(properties?: readonly import('./types.js').KeyframeProperty[], options?: {
        layer?: string;
    }): void;
}
import type { WebRuntimeMethods } from './runtime-methods.js';
export type { WebMotion } from './context.js';
/** Experimental DOM context; platform/framework adapters are not public APIs. */
export interface WebRuntime extends Pick<WebRuntimeMethods, 'reducedMotion' | 'onReducedMotion' | 'scope' | 'animate' | 'set' | 'stop' | 'configure' | 'definePreset' | 'release' | 'dispose' | 'refresh' | 'observeGeometry'> {
}
/**
 * Call after mounting in a browser; importing this module is safe during SSR.
 * The runtime starts on the core and attaches the full engine the first time a
 * feature entry needs it.
 */
export declare function createWebRuntime(document: Document, options?: RuntimeOptions): WebRuntime;
export { sequence } from './sequence.js';
export type { LayoutExit } from '../core/layout-exit.js';
export { gestureRelations } from '../core/gesture-relations.js';
export type { GestureRelation, GestureRelations, GestureRecognizerKind, } from '../core/gesture-relations.js';
export { listTransferScroll } from './list-transfer-scroll.js';
export { listTransferOptions, type ListTransferMove, type TransferScrollPort, } from '../core/list-transfer.js';
//# sourceMappingURL=public.d.ts.map