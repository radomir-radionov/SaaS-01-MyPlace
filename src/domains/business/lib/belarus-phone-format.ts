const BELARUS_COUNTRY_DIGITS = "375";
const BELARUS_SUBSCRIBER_DIGITS = 9;

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Formats user input as Belarus national number: +375 XX XXXXXXX (12 digits incl. country).
 */
export function formatBelarusPhoneInput(raw: string): string {
  const digits = digitsOnly(raw);
  if (!digits.length) {
    return "";
  }

  let national = digits;
  if (national.startsWith(BELARUS_COUNTRY_DIGITS)) {
    national = national.slice(BELARUS_COUNTRY_DIGITS.length);
  }
  national = national.slice(0, BELARUS_SUBSCRIBER_DIGITS);

  let result = "+375";
  if (national.length > 0) {
    result += ` ${national.slice(0, 2)}`;
  }
  const subscriber = national.slice(2);
  if (subscriber.length > 0) {
    result += ` ${subscriber}`;
  }
  return result;
}

/** Normalizes stored phone for `tel:` links (E.164-style, no spaces). */
export function belarusPhoneToTelHref(phone: string): string {
  const digits = digitsOnly(phone);
  if (!digits.length) {
    return "";
  }
  return `+${digits}`;
}
