import { StyleSheet, View } from 'react-native';
import type { TabParamList } from './types';

type IconProps = {
  color: string;
  size: number;
};

export function TabIcon({
  name,
  color,
  size,
}: IconProps & { name: keyof TabParamList }) {
  switch (name) {
    case 'Items':
      return <ItemsIcon color={color} size={size} />;
    case 'Forms':
      return <FormsIcon color={color} size={size} />;
    case 'Gestures':
      return <GesturesIcon color={color} size={size} />;
    case 'WebView':
      return <WebViewIcon color={color} size={size} />;
    case 'Permissions':
      return <PermissionsIcon color={color} size={size} />;
    case 'Settings':
      return <SettingsIcon color={color} size={size} />;
  }
}

function ItemsIcon({ color, size }: IconProps) {
  const bar = Math.max(2, size * 0.08);
  return (
    <View style={[styles.center, { width: size, height: size, gap: size * 0.14 }]}>
      {[1, 0.72, 1].map((width, index) => (
        <View key={index} style={[styles.row, { gap: size * 0.12 }]}>
          <View
            style={{
              width: size * 0.16,
              height: size * 0.16,
              borderRadius: 2,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              width: size * 0.58 * width,
              height: bar,
              borderRadius: bar,
              backgroundColor: color,
            }}
          />
        </View>
      ))}
    </View>
  );
}

function FormsIcon({ color, size }: IconProps) {
  const stroke = Math.max(1.5, size * 0.08);
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={{
          width: size * 0.68,
          height: size * 0.82,
          borderWidth: stroke,
          borderColor: color,
          borderRadius: 3,
          paddingTop: size * 0.14,
          paddingHorizontal: size * 0.12,
          gap: size * 0.1,
        }}>
        <View style={{ height: stroke, borderRadius: stroke, backgroundColor: color }} />
        <View
          style={{
            height: stroke,
            width: '68%',
            borderRadius: stroke,
            backgroundColor: color,
          }}
        />
        <View style={{ height: stroke, borderRadius: stroke, backgroundColor: color }} />
      </View>
    </View>
  );
}

function GesturesIcon({ color, size }: IconProps) {
  return (
    <View style={[styles.center, { width: size, height: size, gap: size * 0.16 }]}>
      <Arrow color={color} size={size} />
      <Arrow color={color} size={size} flip />
    </View>
  );
}

function Arrow({ color, size, flip = false }: IconProps & { flip?: boolean }) {
  const head = size * 0.16;
  return (
    <View style={[styles.row, flip ? { transform: [{ scaleX: -1 }] } : null]}>
      <View
        style={{
          width: size * 0.42,
          height: Math.max(2, size * 0.08),
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: 0,
          height: 0,
          borderTopWidth: head * 0.75,
          borderBottomWidth: head * 0.75,
          borderLeftWidth: head,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          borderLeftColor: color,
        }}
      />
    </View>
  );
}

function WebViewIcon({ color, size }: IconProps) {
  const stroke = Math.max(1.5, size * 0.08);
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={{
          width: size * 0.86,
          height: size * 0.72,
          borderWidth: stroke,
          borderColor: color,
          borderRadius: 3,
          overflow: 'hidden',
        }}>
        <View style={{ height: size * 0.18, backgroundColor: color }} />
        <View style={[styles.center, { flex: 1 }]}>
          <View
            style={{
              width: size * 0.26,
              height: size * 0.26,
              borderRadius: size,
              borderWidth: stroke,
              borderColor: color,
            }}
          />
        </View>
      </View>
    </View>
  );
}

function PermissionsIcon({ color, size }: IconProps) {
  const stroke = Math.max(1.5, size * 0.08);
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={{
          width: size * 0.36,
          height: size * 0.24,
          borderWidth: stroke,
          borderBottomWidth: 0,
          borderColor: color,
          borderTopLeftRadius: size,
          borderTopRightRadius: size,
        }}
      />
      <View
        style={{
          width: size * 0.58,
          height: size * 0.4,
          marginTop: -stroke,
          borderRadius: 3,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function SettingsIcon({ color, size }: IconProps) {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];
  const toothWidth = size * 0.16;
  const toothHeight = size * 0.24;
  return (
    <View style={{ width: size, height: size }}>
      {teeth.map(degrees => (
        <View
          key={degrees}
          style={{
            position: 'absolute',
            left: (size - toothWidth) / 2,
            top: (size - toothHeight) / 2,
            width: toothWidth,
            height: toothHeight,
            borderRadius: 1,
            backgroundColor: color,
            transform: [{ rotate: `${degrees}deg` }, { translateY: -size * 0.3 }],
          }}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          left: size * 0.28,
          top: size * 0.28,
          width: size * 0.44,
          height: size * 0.44,
          borderRadius: size,
          borderWidth: Math.max(2, size * 0.1),
          borderColor: color,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
