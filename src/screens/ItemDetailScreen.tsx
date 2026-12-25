import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { itemForDetail } from '../model/logic';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppContext';
import { palette } from '../theme/palette';

export function ItemDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ItemDetail'>>();
  const insets = useSafeAreaInsets();
  const { state, t } = useApp();
  const colors = palette[state.theme];
  const item = itemForDetail(route.params.id);

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top + 12,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}>
      <AppButton
        testID="itemDetail.back"
        variant="link"
        color={colors.primary}
        label={t('itemDetail.back')}
        onPress={() => {
          if (navigation.canGoBack()) {
            navigation.goBack();
            return;
          }
          navigation.navigate('Main');
        }}
        style={styles.back}
      />
      {item ? (
        <View style={styles.body}>
          <AppText testID="itemDetail.title" style={styles.title}>
            {item.title}
          </AppText>
          <AppText testID="itemDetail.id">{String(item.id)}</AppText>
          <AppText>{item.subtitle}</AppText>
        </View>
      ) : (
        <AppText testID="itemDetail.missing">{t('itemDetail.missing')}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16, gap: 16 },
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
  body: { gap: 8 },
  title: { fontSize: 24, fontWeight: '700' },
});
