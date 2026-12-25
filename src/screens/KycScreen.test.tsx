import { fireEvent, render, screen } from '@testing-library/react-native';
import { defaultState } from '../model/logic';
import { AppProvider } from '../state/AppContext';
import { KycScreen } from './KycScreen';

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return function DateTimePicker({
    onChange,
  }: {
    onChange: (event: { type: string }, date?: Date) => void;
  }) {
    return React.createElement(
      Pressable,
      {
        testID: 'kyc.datePickerTest',
        onPress: () => onChange({ type: 'set' }, new Date(2000, 0, 15, 12)),
      },
      React.createElement(Text, null, 'pick'),
    );
  };
});

async function renderKyc() {
  await render(
    <AppProvider initialState={defaultState()}>
      <KycScreen />
    </AppProvider>,
  );
}

describe('KYC screen', () => {
  test('starts empty and lists every missing upload', async () => {
    await renderKyc();
    expect(screen.getByTestId('kyc.status')).toHaveTextContent('not submitted');
    expect(screen.getByTestId('kyc.reference')).toHaveTextContent('');
    expect(screen.getByTestId('kyc.front.file')).toHaveTextContent('None');
    await fireEvent.press(screen.getByTestId('kyc.submitButton'));
    expect(screen.getByTestId('kyc.error.name')).toHaveTextContent(
      'Name is required',
    );
    expect(screen.getByTestId('kyc.error.date')).toHaveTextContent(
      'Date of birth is required',
    );
    expect(screen.getByTestId('kyc.error.document')).toHaveTextContent(
      'Choose a document',
    );
    expect(screen.getByTestId('kyc.error.front')).toHaveTextContent(
      'Upload the front of the document',
    );
    expect(screen.queryByTestId('kyc.error.back')).toBeNull();
    expect(screen.getByTestId('kyc.error.selfie')).toHaveTextContent(
      'Upload a selfie',
    );
    expect(screen.getByTestId('kyc.error.consent')).toHaveTextContent(
      'Accept the identity check to continue',
    );
  });

  test('rejects a text file, then submits a passport', async () => {
    await renderKyc();
    await fireEvent.changeText(
      screen.getByTestId('kyc.fullNameInput'),
      'Ada Lovelace',
    );
    await fireEvent.press(screen.getByTestId('kyc.dateButton'));
    await fireEvent.press(screen.getByTestId('kyc.datePickerTest'));
    expect(screen.getByTestId('kyc.dateValue')).toHaveTextContent('2000-01-15');

    await fireEvent.press(screen.getByTestId('kyc.documentSelect'));
    await fireEvent.press(screen.getByTestId('kyc.document.passport'));
    expect(screen.getByTestId('kyc.documentValue')).toHaveTextContent(
      'Passport',
    );
    expect(screen.queryByTestId('kyc.back.upload')).toBeNull();

    await fireEvent.press(screen.getByTestId('kyc.front.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.notes'));
    expect(screen.getByTestId('kyc.front.file')).toHaveTextContent(
      'notes.txt (1200)',
    );
    await fireEvent.press(screen.getByTestId('kyc.consentCheckbox'));
    await fireEvent.press(screen.getByTestId('kyc.selfie.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.selfie'));
    await fireEvent.press(screen.getByTestId('kyc.submitButton'));
    expect(screen.getByTestId('kyc.error.front')).toHaveTextContent(
      'Use a PNG, JPEG, or PDF',
    );

    await fireEvent.press(screen.getByTestId('kyc.front.remove'));
    expect(screen.getByTestId('kyc.front.file')).toHaveTextContent('None');
    await fireEvent.press(screen.getByTestId('kyc.front.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.passport-front'));
    await fireEvent.press(screen.getByTestId('kyc.submitButton'));

    expect(await screen.findByText('KYC submitted')).toBeTruthy();
    expect(screen.getByTestId('kyc.successModal')).toBeTruthy();
    expect(screen.getByTestId('kyc.status')).toHaveTextContent('pending');
    expect(screen.getByTestId('kyc.reference')).toHaveTextContent('KYC-0001');
    expect(screen.getByTestId('kyc.front.file')).toHaveTextContent(
      'passport-front.png (240000)',
    );

    await fireEvent.press(screen.getByTestId('kyc.successOk'));
    await fireEvent.press(screen.getByTestId('kyc.clearButton'));
    expect(screen.getByTestId('kyc.status')).toHaveTextContent('not submitted');
    expect(screen.getByTestId('kyc.reference')).toHaveTextContent('');
    expect(screen.getByTestId('kyc.fullNameInput').props.value).toBe('');
  });

  test('requires the back of a driver license', async () => {
    await renderKyc();
    await fireEvent.changeText(
      screen.getByTestId('kyc.fullNameInput'),
      'Ada Lovelace',
    );
    await fireEvent.press(screen.getByTestId('kyc.dateButton'));
    await fireEvent.press(screen.getByTestId('kyc.datePickerTest'));
    await fireEvent.press(screen.getByTestId('kyc.documentSelect'));
    await fireEvent.press(screen.getByTestId('kyc.document.license'));
    await fireEvent.press(screen.getByTestId('kyc.front.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.oversized'));
    await fireEvent.press(screen.getByTestId('kyc.selfie.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.selfie'));
    await fireEvent.press(screen.getByTestId('kyc.consentCheckbox'));
    await fireEvent.press(screen.getByTestId('kyc.submitButton'));
    expect(screen.getByTestId('kyc.error.front')).toHaveTextContent(
      'File must be 5 MB or smaller',
    );
    expect(screen.getByTestId('kyc.error.back')).toHaveTextContent(
      'Upload the back of the document',
    );

    await fireEvent.press(screen.getByTestId('kyc.front.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.license-front'));
    await fireEvent.press(screen.getByTestId('kyc.back.upload'));
    await fireEvent.press(screen.getByTestId('kyc.file.license-back'));
    await fireEvent.press(screen.getByTestId('kyc.submitButton'));
    expect(await screen.findByText('KYC submitted')).toBeTruthy();
  });
});
