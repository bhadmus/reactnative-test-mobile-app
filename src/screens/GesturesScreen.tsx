import { useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { useApp } from '../state/AppContext';
import { palette } from '../theme/palette';

type Rect = { x: number; y: number; width: number; height: number };
type ZoneName = 'A' | 'B';
type Measurable = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

const SWIPE_DISTANCE = 100;
const IMAGE_SIZE = 120;

function clampScale(value: number) {
  return Math.min(2.5, Math.max(0.6, value));
}

function zoneAt(x: number, y: number, a?: Rect, b?: Rect): ZoneName | null {
  const hit = (rect?: Rect) =>
    !!rect && x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
  if (hit(a)) {
    return 'A';
  }
  if (hit(b)) {
    return 'B';
  }
  return null;
}

export function GesturesScreen() {
  const { state, t } = useApp();
  const colors = palette[state.theme];
  const [swiped, setSwiped] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const [longPressed, setLongPressed] = useState(false);
  const [doubleTapped, setDoubleTapped] = useState(false);
  const lastTap = useRef(0);
  const [drop, setDrop] = useState<'none' | ZoneName>('none');
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [scale, setScale] = useState(1);
  const [pinching, setPinching] = useState(false);
  const dropRef = useRef(drop);
  dropRef.current = drop;
  const scaleRef = useRef(1);
  const zoneA = useRef<Measurable | null>(null);
  const zoneB = useRef<Measurable | null>(null);
  const chipRef = useRef<Measurable | null>(null);
  const bounds = useRef<{ a?: Rect; b?: Rect }>({});

  const measureZone = (key: 'a' | 'b', done: () => void) => {
    const node = key === 'a' ? zoneA.current : zoneB.current;
    if (!node) {
      done();
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        bounds.current[key] = { x, y, width, height };
      }
      done();
    });
  };

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-10, 10])
        .failOffsetY([-48, 48])
        .onUpdate(event => {
          setSwipeX(event.translationX);
        })
        .onEnd(event => {
          if (Math.abs(event.translationX) >= SWIPE_DISTANCE) {
            setSwiped(true);
            setSwipeX(event.translationX > 0 ? SWIPE_DISTANCE : -SWIPE_DISTANCE);
            return;
          }
          setSwipeX(0);
        }),
    [],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .manualActivation(true)
        .onTouchesDown((_event, manager) => {
          manager.activate();
        })
        .onBegin(() => {
          setDragging(true);
        })
        .onUpdate(event => {
          setOffset({ x: event.translationX, y: event.translationY });
        })
        .onEnd(event => {
          let pending = 2;
          const finish = () => {
            pending -= 1;
            if (pending > 0) {
              return;
            }
            const landed = zoneAt(event.absoluteX, event.absoluteY, bounds.current.a, bounds.current.b);
            if (landed) {
              setDrop(landed);
            }
            setOffset({ x: 0, y: 0 });
          };
          measureZone('a', finish);
          measureZone('b', finish);
        })
        .onFinalize((_event, success) => {
          setDragging(false);
          if (!success) {
            setOffset({ x: 0, y: 0 });
          }
        }),
    [],
  );

  const pinch = useMemo(
    () =>
      Gesture.Pinch()
        .runOnJS(true)
        .onBegin(() => {
          setPinching(true);
        })
        .onUpdate(event => {
          setScale(clampScale(scaleRef.current * event.scale));
        })
        .onEnd(event => {
          const next = clampScale(scaleRef.current * event.scale);
          scaleRef.current = next;
          setScale(next);
        })
        .onFinalize(() => {
          setPinching(false);
        }),
    [],
  );

  const imageSize = IMAGE_SIZE * scale;

  const dragChip = (
    <GestureDetector gesture={pan}>
      <View
        ref={node => {
          chipRef.current = node as unknown as Measurable | null;
        }}
        testID="gestures.dragSource"
        style={[
          styles.drag,
          {
            backgroundColor: colors.primary,
            alignSelf: drop === 'none' ? 'flex-start' : 'center',
            transform: [{ translateX: offset.x }, { translateY: offset.y }],
          },
        ]}>
        <AppText style={styles.onPrimary}>{t('gestures.dragSource')}</AppText>
      </View>
    </GestureDetector>
  );

  return (
    <ScrollView
      testID="gestures.scrollView"
      disallowInterruption={false}
      scrollEnabled={!dragging && !pinching}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}>
      <AppText>{t('gestures.swipeHint')}</AppText>
      <GestureDetector gesture={swipe}>
        <View
          testID="gestures.swipeCard"
          style={[
            styles.card,
            { backgroundColor: colors.card, transform: [{ translateX: swipeX }] },
          ]}>
          <AppText>{t('gestures.swipeHint')}</AppText>
        </View>
      </GestureDetector>
      {swiped ? (
        <View
          testID="gestures.swipeNotice"
          accessibilityRole="alert"
          accessibilityLabel={t('gestures.swipeDone')}
          style={[styles.notice, { backgroundColor: colors.primary }]}>
          <AppText style={styles.onPrimary}>{t('gestures.swipeDone')}</AppText>
        </View>
      ) : null}
      <AppText testID="gestures.swipeResult">
        {swiped ? t('gestures.swiped') : t('gestures.idle')}
      </AppText>

      <AppText>{t('gestures.longHint')}</AppText>
      <Pressable
        testID="gestures.longPressTarget"
        accessibilityRole="button"
        accessibilityLabel={t('gestures.longHint')}
        delayLongPress={800}
        onLongPress={() => setLongPressed(true)}
        style={[styles.target, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <AppText>{t('gestures.longHint')}</AppText>
      </Pressable>
      <AppText testID="gestures.longPressResult">
        {longPressed ? t('gestures.longPressed') : t('gestures.idle')}
      </AppText>

      <AppText>{t('gestures.doubleHint')}</AppText>
      <Pressable
        testID="gestures.doubleTapTarget"
        accessibilityRole="button"
        accessibilityLabel={t('gestures.doubleHint')}
        onPress={() => {
          const now = Date.now();
          if (now - lastTap.current <= 300) {
            setDoubleTapped(true);
            lastTap.current = 0;
            return;
          }
          lastTap.current = now;
        }}
        style={[styles.target, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <AppText>{t('gestures.doubleHint')}</AppText>
      </Pressable>
      <AppText testID="gestures.doubleTapResult">
        {doubleTapped ? t('gestures.doubleTapped') : t('gestures.idle')}
      </AppText>

      <AppText>{t('gestures.dragHint')}</AppText>
      <View style={styles.zones}>
        <View
          ref={node => {
            zoneA.current = node as unknown as Measurable | null;
          }}
          testID="gestures.dropZoneA"
          style={[styles.zone, { borderColor: colors.primary }]}>
          <AppText>{t('gestures.zoneA')}</AppText>
          {drop === 'A' ? dragChip : null}
        </View>
        <View
          ref={node => {
            zoneB.current = node as unknown as Measurable | null;
          }}
          testID="gestures.dropZoneB"
          style={[styles.zone, { borderColor: colors.primary }]}>
          <AppText>{t('gestures.zoneB')}</AppText>
          {drop === 'B' ? dragChip : null}
        </View>
      </View>
      {drop === 'none' ? dragChip : <View style={styles.dragPlaceholder} />}
      {drop === 'none' ? null : (
        <AppButton
          testID="gestures.dragReset"
          label={t('gestures.dragReset')}
          onPress={() => {
            setDrop('none');
            setOffset({ x: 0, y: 0 });
          }}
          style={[styles.reset, { backgroundColor: colors.primary }]}
        />
      )}
      <AppText testID="gestures.dropResult">{drop}</AppText>

      <AppText>{t('gestures.pinchHint')}</AppText>
      <GestureDetector gesture={pinch}>
        <View collapsable={false} style={{ width: imageSize, height: imageSize }}>
          <Image
            testID="gestures.zoomImage"
            accessibilityLabel={t('gestures.pinchHint')}
            source={require('../assets/training-image.png')}
            resizeMode="stretch"
            style={styles.image}
          />
        </View>
      </GestureDetector>
      <AppText testID="gestures.zoomScale">{scale.toFixed(1)}</AppText>

      <AppText>{t('gestures.scrollHint')}</AppText>
      <View style={styles.spacer} />
      <AppText testID="gestures.hiddenTarget">{t('gestures.hidden')}</AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  card: { padding: 24, borderRadius: 12 },
  notice: { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16 },
  target: { padding: 24, borderWidth: 1, borderRadius: 12 },
  zones: { flexDirection: 'row', gap: 12 },
  zone: {
    flex: 1,
    minHeight: 96,
    borderWidth: 2,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 8,
  },
  drag: { padding: 16, borderRadius: 12 },
  dragPlaceholder: { height: 52 },
  reset: { alignSelf: 'flex-start', paddingHorizontal: 16 },
  onPrimary: { color: '#ffffff' },
  image: { width: '100%', height: '100%', borderRadius: 12 },
  spacer: { height: 2000 },
});
