export const KYC_AS_OF = '2026-01-01';
export const KYC_MIN_DOB = '1900-01-01';
export const KYC_MAX_DOB = '2008-01-01';
export const KYC_MAX_BYTES = 5000000;
export const KYC_REFERENCE = 'KYC-0001';

export const KYC_FILES = [
  {
    id: 'passport-front',
    name: 'passport-front.png',
    mime: 'image/png',
    bytes: 240000,
  },
  {
    id: 'license-front',
    name: 'license-front.jpg',
    mime: 'image/jpeg',
    bytes: 180000,
  },
  {
    id: 'license-back',
    name: 'license-back.jpg',
    mime: 'image/jpeg',
    bytes: 190000,
  },
  {
    id: 'national-id-front',
    name: 'national-id-front.png',
    mime: 'image/png',
    bytes: 200000,
  },
  {
    id: 'national-id-back',
    name: 'national-id-back.png',
    mime: 'image/png',
    bytes: 205000,
  },
  { id: 'selfie', name: 'selfie.png', mime: 'image/png', bytes: 210000 },
  { id: 'proof', name: 'proof.pdf', mime: 'application/pdf', bytes: 320000 },
  { id: 'notes', name: 'notes.txt', mime: 'text/plain', bytes: 1200 },
  { id: 'oversized', name: 'oversized.png', mime: 'image/png', bytes: 6000000 },
] as const;

export type KycFileId = (typeof KYC_FILES)[number]['id'];
export type KycDocumentType = 'passport' | 'license' | 'national-id';

export type KycFile = {
  id: KycFileId;
  name: string;
  mime: string;
  bytes: number;
};

export type KycSubmission = {
  fullName: string;
  dateOfBirth: string;
  documentType: KycDocumentType;
  front: KycFile;
  back: KycFile | null;
  selfie: KycFile;
  reference: typeof KYC_REFERENCE;
};

export type KycDraft = {
  fullName: string;
  dateOfBirth: string;
  documentType: KycDocumentType | null;
  frontId: KycFileId | null;
  backId: KycFileId | null;
  selfieId: KycFileId | null;
  consent: boolean;
};

export type KycFieldError =
  | 'name'
  | 'date-required'
  | 'date-format'
  | 'date-range'
  | 'document'
  | 'front-missing'
  | 'front-type'
  | 'front-size'
  | 'back-missing'
  | 'back-type'
  | 'back-size'
  | 'selfie-missing'
  | 'selfie-type'
  | 'selfie-size'
  | 'consent';

export type KycDecision =
  | { status: 'invalid'; errors: KycFieldError[] }
  | { status: 'success'; submission: KycSubmission };

const ACCEPTED_MIME = new Set(['image/png', 'image/jpeg', 'application/pdf']);

export function kycFileById(id: KycFileId): KycFile {
  const file = KYC_FILES.find(item => item.id === id);
  if (!file) {
    throw new Error(`Unknown KYC file ${id}`);
  }
  return { id: file.id, name: file.name, mime: file.mime, bytes: file.bytes };
}

export function formatKycFile(file: KycFile): string {
  return `${file.name} (${file.bytes})`;
}

export function kycNeedsBack(documentType: KycDocumentType | null): boolean {
  return documentType === 'license' || documentType === 'national-id';
}

export function evaluateKyc(draft: KycDraft): KycDecision {
  const errors: KycFieldError[] = [];
  const fullName = draft.fullName.trim();
  if (fullName.length === 0) {
    errors.push('name');
  }

  const dateError = dateProblem(draft.dateOfBirth);
  if (dateError) {
    errors.push(dateError);
  }

  if (draft.documentType === null) {
    errors.push('document');
  }

  const frontError = fileProblem('front', draft.frontId, true);
  if (frontError) {
    errors.push(frontError);
  }
  const backRequired = kycNeedsBack(draft.documentType);
  const backError = fileProblem('back', draft.backId, backRequired);
  if (backError) {
    errors.push(backError);
  }
  const selfieError = fileProblem('selfie', draft.selfieId, true);
  if (selfieError) {
    errors.push(selfieError);
  }
  if (!draft.consent) {
    errors.push('consent');
  }

  if (
    errors.length > 0 ||
    draft.documentType === null ||
    draft.frontId === null ||
    draft.selfieId === null
  ) {
    return { status: 'invalid', errors };
  }
  if (backRequired && draft.backId === null) {
    return { status: 'invalid', errors };
  }

  return {
    status: 'success',
    submission: {
      fullName,
      dateOfBirth: draft.dateOfBirth,
      documentType: draft.documentType,
      front: kycFileById(draft.frontId),
      back: backRequired && draft.backId ? kycFileById(draft.backId) : null,
      selfie: kycFileById(draft.selfieId),
      reference: KYC_REFERENCE,
    },
  };
}

export function sanitizeKyc(value: unknown): KycSubmission | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as Partial<KycSubmission>;
  if (
    typeof record.fullName !== 'string' ||
    typeof record.dateOfBirth !== 'string'
  ) {
    return null;
  }
  if (
    record.documentType !== 'passport' &&
    record.documentType !== 'license' &&
    record.documentType !== 'national-id'
  ) {
    return null;
  }
  const front = storedFile(record.front);
  const selfie = storedFile(record.selfie);
  const back = record.back === null ? null : storedFile(record.back);
  if (!front || !selfie || (record.back !== null && !back)) {
    return null;
  }
  const decision = evaluateKyc({
    fullName: record.fullName,
    dateOfBirth: record.dateOfBirth,
    documentType: record.documentType,
    frontId: front.id,
    backId: back ? back.id : null,
    selfieId: selfie.id,
    consent: true,
  });
  if (decision.status !== 'success') {
    return null;
  }
  if (
    record.reference !== KYC_REFERENCE ||
    record.fullName !== decision.submission.fullName
  ) {
    return null;
  }
  if (
    !sameFile(front, decision.submission.front) ||
    !sameFile(selfie, decision.submission.selfie)
  ) {
    return null;
  }
  if (decision.submission.back === null) {
    return back === null ? decision.submission : null;
  }
  return back && sameFile(back, decision.submission.back)
    ? decision.submission
    : null;
}

function dateProblem(value: string): KycFieldError | null {
  if (value.trim().length === 0) {
    return 'date-required';
  }
  if (!isRealDate(value)) {
    return 'date-format';
  }
  if (value < KYC_MIN_DOB || value > KYC_MAX_DOB) {
    return 'date-range';
  }
  return null;
}

function isRealDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function fileProblem(
  slot: 'front' | 'back' | 'selfie',
  id: KycFileId | null,
  required: boolean,
): KycFieldError | null {
  if (id === null) {
    return required ? `${slot}-missing` : null;
  }
  const file = kycFileById(id);
  if (!ACCEPTED_MIME.has(file.mime)) {
    return `${slot}-type`;
  }
  if (file.bytes > KYC_MAX_BYTES) {
    return `${slot}-size`;
  }
  return null;
}

function storedFile(value: unknown): KycFile | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as Partial<KycFile>;
  const known = KYC_FILES.find(item => item.id === record.id);
  if (!known) {
    return null;
  }
  if (
    record.name !== known.name ||
    record.mime !== known.mime ||
    record.bytes !== known.bytes
  ) {
    return null;
  }
  return {
    id: known.id,
    name: known.name,
    mime: known.mime,
    bytes: known.bytes,
  };
}

function sameFile(left: KycFile, right: KycFile): boolean {
  return (
    left.id === right.id &&
    left.name === right.name &&
    left.mime === right.mime &&
    left.bytes === right.bytes
  );
}
