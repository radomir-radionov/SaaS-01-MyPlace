/** Single source of truth for the in-app privacy policy version. */
export const PRIVACY_POLICY_VERSION = "2026-07-09";

/** Single source of truth for the in-app terms of service version. */
export const TERMS_OF_SERVICE_VERSION = "2026-07-09";

const DEV_OPERATOR_NAME = "[OPERATOR NAME]";
const DEV_OPERATOR_EMAIL = "[EMAIL]";
const DEV_OPERATOR_ADDRESS = "[ADDRESS]";

export type LegalOperatorDetails = Readonly<{
  name: string;
  email: string;
  address: string;
}>;

function pickConfiguredValue(
  value: string | undefined,
  fallback: string,
): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function readPrimaryLegalOperatorDetails(): LegalOperatorDetails {
  return {
    name: pickConfiguredValue(
      process.env.LEGAL_OPERATOR_NAME,
      DEV_OPERATOR_NAME,
    ),
    email: pickConfiguredValue(
      process.env.LEGAL_OPERATOR_EMAIL,
      DEV_OPERATOR_EMAIL,
    ),
    address: pickConfiguredValue(
      process.env.LEGAL_OPERATOR_ADDRESS,
      DEV_OPERATOR_ADDRESS,
    ),
  };
}

/** Default operator details (primary / RU locale). */
export function getLegalOperatorDetails(): LegalOperatorDetails {
  return readPrimaryLegalOperatorDetails();
}

/**
 * Operator details for legal pages. When `locale` is `en`, optional
 * `LEGAL_OPERATOR_*_EN` env vars override name/address/email if set.
 */
export function getLegalOperatorDetailsForLocale(
  locale: string,
): LegalOperatorDetails {
  const primary = readPrimaryLegalOperatorDetails();
  if (locale !== "en") {
    return primary;
  }

  return {
    name: pickConfiguredValue(process.env.LEGAL_OPERATOR_NAME_EN, primary.name),
    email: pickConfiguredValue(
      process.env.LEGAL_OPERATOR_EMAIL_EN,
      primary.email,
    ),
    address: pickConfiguredValue(
      process.env.LEGAL_OPERATOR_ADDRESS_EN,
      primary.address,
    ),
  };
}

export function hasConfiguredLegalOperatorDetails(): boolean {
  const { name, email, address } = getLegalOperatorDetails();
  return (
    name !== DEV_OPERATOR_NAME &&
    email !== DEV_OPERATOR_EMAIL &&
    address !== DEV_OPERATOR_ADDRESS
  );
}
