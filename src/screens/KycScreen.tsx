import { useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { AppText } from '../components/AppText';
import { AppTextInput } from '../components/AppTextInput';
import type { StringKey } from '../i18n/strings';
import {
  KYC_FILES,
  evaluateKyc,
  formatKycFile,
  kycFileById,
  kycNeedsBack,
  type KycDocumentType,
  type KycFieldError,
  type KycFileId,
} from '../model/kyc';
import { createRequestGate, delay } from '../model/logic';
import { useApp } from '../state/AppContext';
import { palette } from '../theme/palette';

const DOCUMENT_TYPES = ['passport', 'license', 'national-id'] as const;

const DATE_MESSAGES: Record<
  'date-required' | 'date-format' | 'date-range',
  StringKey
> = {
  'date-required': 'kyc.dateRequired',
  'date-format': 'kyc.dateFormat',
  'date-range': 'kyc.dateRange',
};

const SLOT_MESSAGES: Record<
  'missing' | 'type' | 'size',
  Record<'front' | 'back' | 'selfie', StringKey>
> = {
  missing: {
    front: 'kyc.frontRequired',
    back: 'kyc.backRequired',
    selfie: 'kyc.selfieRequired',
  },
  type: {
    front: 'kyc.fileType',
    back: 'kyc.fileType',
    selfie: 'kyc.fileType',
  },
  size: {
    front: 'kyc.fileSize',
    back: 'kyc.fileSize',
    selfie: 'kyc.fileSize',
  },
};

function formatDate(value: Date): string {
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${value.getFullYear()}-${month}-${day}`;
}

function dateFromValue(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return new Date(2000, 0, 1, 12, 0, 0, 0);
  }
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    12,
    0,
    0,
    0,
  );
}

function fileText(id: KycFileId | null, none: string): string {
  return id ? formatKycFile(kycFileById(id)) : none;
}

function firstError<T extends KycFieldError>(
  errors: KycFieldError[],
  codes: readonly T[],
): T | null {
  return codes.find(code => errors.includes(code)) ?? null;
}

export function KycScreen() {
  const { state, t, saveKyc, clearKyc } = useApp();
  const colors = palette[state.theme];
  const stored = state.kyc;
  const [fullName, setFullName] = useState(stored?.fullName ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(stored?.dateOfBirth ?? '');
  const [showDate, setShowDate] = useState(false);
  const [documentType, setDocumentType] = useState<KycDocumentType | null>(
    stored?.documentType ?? null,
  );
  const [showDocuments, setShowDocuments] = useState(false);
  const [frontId, setFrontId] = useState<KycFileId | null>(
    stored?.front.id ?? null,
  );
  const [backId, setBackId] = useState<KycFileId | null>(
    stored?.back?.id ?? null,
  );
  const [selfieId, setSelfieId] = useState<KycFileId | null>(
    stored?.selfie.id ?? null,
  );
  const [consent, setConsent] = useState(stored !== null);
  const [picker, setPicker] = useState<'front' | 'back' | 'selfie' | null>(
    null,
  );
  const [errors, setErrors] = useState<KycFieldError[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const gate = useRef(createRequestGate()).current;

  const clearCodes = (codes: KycFieldError[]) => {
    setErrors(current => current.filter(error => !codes.includes(error)));
  };

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDate(false);
    }
    if (event.type === 'dismissed' || !selected) {
      return;
    }
    setDateOfBirth(formatDate(selected));
    clearCodes(['date-required', 'date-format', 'date-range']);
  };

  const chooseDocument = (next: KycDocumentType) => {
    setDocumentType(next);
    if (!kycNeedsBack(next)) {
      setBackId(null);
      clearCodes(['document', 'back-missing', 'back-type', 'back-size']);
    } else {
      clearCodes(['document']);
    }
    setShowDocuments(false);
  };

  const chooseFile = (id: KycFileId) => {
    if (picker === 'front') {
      setFrontId(id);
      clearCodes(['front-missing', 'front-type', 'front-size']);
    } else if (picker === 'back') {
      setBackId(id);
      clearCodes(['back-missing', 'back-type', 'back-size']);
    } else if (picker === 'selfie') {
      setSelfieId(id);
      clearCodes(['selfie-missing', 'selfie-type', 'selfie-size']);
    }
    setPicker(null);
  };

  const submit = async () => {
    if (busy) {
      return;
    }
    const requestId = gate.start();
    setBusy(true);
    await delay(state.latencyMs);
    if (!gate.isCurrent(requestId)) {
      return;
    }
    const decision = evaluateKyc({
      fullName,
      dateOfBirth,
      documentType,
      frontId,
      backId: kycNeedsBack(documentType) ? backId : null,
      selfieId,
      consent,
    });
    if (!gate.isCurrent(requestId)) {
      return;
    }
    if (decision.status === 'invalid') {
      setBusy(false);
      setErrors(decision.errors);
      return;
    }
    await saveKyc(decision.submission);
    if (!gate.isCurrent(requestId)) {
      return;
    }
    setBusy(false);
    setSaved(true);
  };

  const clearForm = async () => {
    setFullName('');
    setDateOfBirth('');
    setShowDate(false);
    setDocumentType(null);
    setFrontId(null);
    setBackId(null);
    setSelfieId(null);
    setConsent(false);
    setErrors([]);
    setSaved(false);
    await clearKyc();
  };

  const dateError = firstError(errors, [
    'date-required',
    'date-format',
    'date-range',
  ]);
  const frontError = firstError(errors, [
    'front-missing',
    'front-type',
    'front-size',
  ]);
  const backError = firstError(errors, [
    'back-missing',
    'back-type',
    'back-size',
  ]);
  const selfieError = firstError(errors, [
    'selfie-missing',
    'selfie-type',
    'selfie-size',
  ]);
  const showBack = kycNeedsBack(documentType);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { backgroundColor: colors.bg }]}
    >
      <AppText>{t('kyc.statusLabel')}</AppText>
      <AppText testID="kyc.status">
        {stored ? 'pending' : 'not submitted'}
      </AppText>
      <AppText>{t('kyc.referenceLabel')}</AppText>
      <AppText testID="kyc.reference">{stored?.reference ?? ''}</AppText>
      <Field
        label={t('kyc.fullName')}
        error={errors.includes('name') ? t('kyc.nameRequired') : null}
        errorId="kyc.error.name"
      >
        <AppTextInput
          testID="kyc.fullNameInput"
          accessibilityLabel={t('kyc.fullName')}
          value={fullName}
          onChangeText={value => {
            setFullName(value);
            clearCodes(['name']);
          }}
        />
      </Field>
      <Field
        label={t('kyc.date')}
        error={dateError ? t(DATE_MESSAGES[dateError]) : null}
        errorId="kyc.error.date"
      >
        <Pressable
          testID="kyc.dateButton"
          accessibilityRole="button"
          accessibilityLabel={t('kyc.chooseDate')}
          onPress={() => setShowDate(current => !current)}
          style={[
            styles.choice,
            { borderColor: colors.border, backgroundColor: colors.card },
          ]}
        >
          <AppText>{dateOfBirth || t('kyc.chooseDate')}</AppText>
        </Pressable>
        <AppText testID="kyc.dateValue">{dateOfBirth}</AppText>
        {showDate ? (
          <DateTimePicker
            value={dateFromValue(dateOfBirth)}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onDateChange}
          />
        ) : null}
      </Field>
      <Field
        label={t('kyc.document')}
        error={errors.includes('document') ? t('kyc.documentRequired') : null}
        errorId="kyc.error.document"
      >
        <Pressable
          testID="kyc.documentSelect"
          accessibilityRole="button"
          accessibilityLabel={t('kyc.document')}
          onPress={() => setShowDocuments(true)}
          style={[
            styles.choice,
            { borderColor: colors.border, backgroundColor: colors.card },
          ]}
        >
          <AppText testID="kyc.documentValue">
            {documentType
              ? t(`kyc.document.${documentType}`)
              : t('kyc.document')}
          </AppText>
        </Pressable>
      </Field>
      <UploadSlot
        label={t('kyc.uploadFront')}
        uploadId="kyc.front.upload"
        fileId="kyc.front.file"
        removeId="kyc.front.remove"
        fileLabel={fileText(frontId, t('kyc.none'))}
        hasFile={frontId !== null}
        error={frontError ? t(SLOT_MESSAGES[slotKind(frontError)].front) : null}
        errorId="kyc.error.front"
        onUpload={() => setPicker('front')}
        onRemove={() => {
          setFrontId(null);
          clearCodes(['front-missing', 'front-type', 'front-size']);
        }}
      />
      {showBack ? (
        <UploadSlot
          label={t('kyc.uploadBack')}
          uploadId="kyc.back.upload"
          fileId="kyc.back.file"
          removeId="kyc.back.remove"
          fileLabel={fileText(backId, t('kyc.none'))}
          hasFile={backId !== null}
          error={backError ? t(SLOT_MESSAGES[slotKind(backError)].back) : null}
          errorId="kyc.error.back"
          onUpload={() => setPicker('back')}
          onRemove={() => {
            setBackId(null);
            clearCodes(['back-missing', 'back-type', 'back-size']);
          }}
        />
      ) : null}
      <UploadSlot
        label={t('kyc.uploadSelfie')}
        uploadId="kyc.selfie.upload"
        fileId="kyc.selfie.file"
        removeId="kyc.selfie.remove"
        fileLabel={fileText(selfieId, t('kyc.none'))}
        hasFile={selfieId !== null}
        error={
          selfieError ? t(SLOT_MESSAGES[slotKind(selfieError)].selfie) : null
        }
        errorId="kyc.error.selfie"
        onUpload={() => setPicker('selfie')}
        onRemove={() => {
          setSelfieId(null);
          clearCodes(['selfie-missing', 'selfie-type', 'selfie-size']);
        }}
      />
      <Pressable
        testID="kyc.consentCheckbox"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: consent }}
        accessibilityLabel={t('kyc.consent')}
        onPress={() => {
          setConsent(current => !current);
          clearCodes(['consent']);
        }}
        style={styles.row}
      >
        <View
          style={[
            styles.box,
            {
              borderColor: colors.primary,
              backgroundColor: consent ? colors.primary : colors.bg,
            },
          ]}
        />
        <AppText>{t('kyc.consent')}</AppText>
      </Pressable>
      {errors.includes('consent') ? (
        <AppText testID="kyc.error.consent">{t('kyc.consentRequired')}</AppText>
      ) : null}
      <Pressable
        testID="kyc.submitButton"
        accessibilityRole="button"
        accessibilityLabel={t('kyc.submit')}
        disabled={busy}
        onPress={() => {
          void submit();
        }}
        style={[
          styles.button,
          { backgroundColor: busy ? colors.border : colors.primary },
        ]}
      >
        <AppText style={styles.buttonText}>{t('kyc.submit')}</AppText>
      </Pressable>
      <Pressable
        testID="kyc.clearButton"
        accessibilityRole="button"
        accessibilityLabel={t('kyc.clear')}
        onPress={() => {
          void clearForm();
        }}
      >
        <AppText style={{ color: colors.primary }}>{t('kyc.clear')}</AppText>
      </Pressable>
      <Modal
        visible={showDocuments}
        transparent
        animationType={state.disableAnimations ? 'none' : 'fade'}
      >
        <View style={styles.modalBackdrop}>
          <View
            testID="kyc.documentList"
            style={[styles.modalCard, { backgroundColor: colors.card }]}
          >
            <AppText>{t('kyc.document')}</AppText>
            {DOCUMENT_TYPES.map(option => (
              <Pressable
                key={option}
                testID={`kyc.document.${option}`}
                accessibilityRole="button"
                accessibilityLabel={t(`kyc.document.${option}`)}
                onPress={() => chooseDocument(option)}
              >
                <AppText>{t(`kyc.document.${option}`)}</AppText>
              </Pressable>
            ))}
            <Pressable
              testID="kyc.documentCancel"
              accessibilityRole="button"
              accessibilityLabel={t('kyc.cancel')}
              onPress={() => setShowDocuments(false)}
            >
              <AppText>{t('kyc.cancel')}</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={picker !== null}
        transparent
        animationType={state.disableAnimations ? 'none' : 'fade'}
      >
        <View style={styles.modalBackdrop}>
          <View
            testID="kyc.fileList"
            style={[styles.modalCard, { backgroundColor: colors.card }]}
          >
            <AppText>{t('kyc.chooseFile')}</AppText>
            {KYC_FILES.map(file => (
              <Pressable
                key={file.id}
                testID={`kyc.file.${file.id}`}
                accessibilityRole="button"
                accessibilityLabel={file.name}
                onPress={() => chooseFile(file.id)}
              >
                <AppText>{formatKycFile(file)}</AppText>
              </Pressable>
            ))}
            <Pressable
              testID="kyc.fileCancel"
              accessibilityRole="button"
              accessibilityLabel={t('kyc.cancel')}
              onPress={() => setPicker(null)}
            >
              <AppText>{t('kyc.cancel')}</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={saved}
        transparent
        animationType={state.disableAnimations ? 'none' : 'fade'}
      >
        <View style={styles.modalBackdrop}>
          <View
            testID="kyc.successModal"
            style={[styles.modalCard, { backgroundColor: colors.card }]}
          >
            <AppText>{t('kyc.submitted')}</AppText>
            <Pressable
              testID="kyc.successOk"
              accessibilityRole="button"
              accessibilityLabel={t('kyc.ok')}
              onPress={() => setSaved(false)}
            >
              <AppText style={{ color: colors.primary }}>{t('kyc.ok')}</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function slotKind(error: KycFieldError): 'missing' | 'type' | 'size' {
  if (error.endsWith('-type')) {
    return 'type';
  }
  if (error.endsWith('-size')) {
    return 'size';
  }
  return 'missing';
}

function Field({
  label,
  error,
  errorId,
  children,
}: {
  label: string;
  error: string | null;
  errorId: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <AppText>{label}</AppText>
      {children}
      {error ? <AppText testID={errorId}>{error}</AppText> : null}
    </View>
  );
}

function UploadSlot({
  label,
  uploadId,
  fileId,
  removeId,
  fileLabel,
  hasFile,
  error,
  errorId,
  onUpload,
  onRemove,
}: {
  label: string;
  uploadId: string;
  fileId: string;
  removeId: string;
  fileLabel: string;
  hasFile: boolean;
  error: string | null;
  errorId: string;
  onUpload: () => void;
  onRemove: () => void;
}) {
  const { state, t } = useApp();
  const colors = palette[state.theme];
  return (
    <View style={styles.field}>
      <Pressable
        testID={uploadId}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onUpload}
        style={[
          styles.choice,
          { borderColor: colors.border, backgroundColor: colors.card },
        ]}
      >
        <AppText>{label}</AppText>
      </Pressable>
      <AppText testID={fileId}>{fileLabel}</AppText>
      {hasFile ? (
        <Pressable
          testID={removeId}
          accessibilityRole="button"
          accessibilityLabel={t('kyc.remove')}
          onPress={onRemove}
        >
          <AppText>{t('kyc.remove')}</AppText>
        </Pressable>
      ) : null}
      {error ? <AppText testID={errorId}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  field: { gap: 6 },
  choice: { borderWidth: 1, borderRadius: 8, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  box: { width: 22, height: 22, borderWidth: 2, borderRadius: 4 },
  button: { borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalCard: { borderRadius: 12, padding: 20, gap: 16 },
});
