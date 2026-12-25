import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { AppText } from './AppText';

type Props = {
  testID: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'link';
  color?: string;
  style?: StyleProp<ViewStyle>;
};

export function AppButton({
  testID,
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  color,
  style,
}: Props) {
  const primary = variant === 'primary';
  return (
    <Pressable
      testID={testID}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      importantForAccessibility="yes"
      disabled={disabled}
      onPress={onPress}
      style={[primary ? styles.primary : styles.link, style]}>
      <AppText
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={primary ? styles.primaryText : { color }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  link: {
    alignItems: 'flex-start',
  },
});
