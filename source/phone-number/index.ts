import type { FlagCountry } from "@sharadox/icon-web-library/flag-svg";
import type { ReadPhoneNumber } from "@sharadox/graphical-user-interface-web-library/phone-number/type";

/**
 * Every country with a flag and its calling code, as one compact line (a country's two letters, then its code), so the
 * table stays a few kilobytes: no phone library to download.
 */
const TABLE =
  "AC247 AD376 AE971 AF93 AG1 AI1 AL355 AM374 AO244 AR54 AS1 AT43 AU61 AW297 AX358 AZ994 BA387 BB1 BD880 BE32 " +
  "BF226 BG359 BH973 BI257 BJ229 BL590 BM1 BN673 BO591 BQ599 BR55 BS1 BT975 BW267 BY375 BZ501 CA1 CC61 CD243 CF236 " +
  "CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CX61 CY357 CZ420 DE49 DJ253 DK45 DM1 DO1 DZ213 " +
  "EC593 EE372 EG20 EH212 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 FR33 GA241 GB44 GD1 GE995 GF594 GG44 GH233 " +
  "GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GT502 GU1 GW245 GY592 HK852 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IM44 " +
  "IN91 IO246 IQ964 IR98 IS354 IT39 JE44 JM1 JO962 JP81 KE254 KG996 KH855 KI686 KM269 KN1 KP850 KR82 KW965 KY1 KZ7 " +
  "LA856 LB961 LC1 LI423 LK94 LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MF590 MG261 MH692 MK389 " +
  "ML223 MM95 MN976 MO853 MP1 MQ596 MR222 MS1 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 " +
  "NI505 NL31 NO47 NP977 NR674 NU683 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PR1 PS970 PT351 PW680 " +
  "PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 SB677 SC248 SD249 SE46 SG65 SH290 SI386 SJ47 SK421 SL232 SM378 SN221 " +
  "SO252 SR597 SS211 ST239 SV503 SX1 SY963 SZ268 TA290 TC1 TD235 TG228 TH66 TJ992 TK690 TL670 TM993 TN216 TO676 TR90 " +
  "TT1 TV688 TW886 TZ255 UA380 UG256 US1 UY598 UZ998 VA39 VC1 VE58 VG1 VI1 VN84 VU678 WF681 WS685 XK383 YE967 YT262 " +
  "ZA27 ZM260 ZW263";

/**
 * Every country's calling code (digits, without the `+`), by its ISO 3166-1 alpha-2 code: the 245 countries that have
 * a flag. Several countries share some codes (+1, +7, +44…).
 *
 * @example
 * DIAL_CODES.PT; // "351"
 */
export const DIAL_CODES = Object.fromEntries(
  TABLE.split(" ").map((entry) => [entry.slice(0, 2), entry.slice(2)]),
) as Readonly<Record<FlagCountry, string>>;

/** The country a shared code means when nothing says otherwise. */
const MAIN: Readonly<Record<string, FlagCountry>> = {
  "1": "US",
  "7": "RU",
  "39": "IT",
  "44": "GB",
  "47": "NO",
  "61": "AU",
  "212": "MA",
  "262": "RE",
  "290": "SH",
  "358": "FI",
  "590": "GP",
  "599": "CW",
};

/** The countries whose leading zero is part of the number, not a trunk prefix dropped when dialled from abroad. */
const ZERO_KEPT: ReadonlySet<string> = new Set(["IT", "VA", "SM", "CI"]);

/** The most digits a phone number may have, its calling code's included (E.164). */
const MOST_DIGITS = 15;

const digitsOf = (text: string) => text.replace(/\D/g, "");

/**
 * A national number as an E.164 number (`+` then the calling code and the digits, 15 at most): its spaces and signs
 * go, and a leading trunk zero too where it isn't dialled from abroad (07911 in Great Britain is +44 7911). Empty
 * when it has no digit.
 *
 * @example
 * internationalPhoneNumber("PT", "912 345 678"); // "+351912345678"
 */
export function internationalPhoneNumber(country: FlagCountry, nationalNumber: string): string {
  const digits = digitsOf(nationalNumber);
  if (digits === "") return "";
  const national = ZERO_KEPT.has(country) ? digits : digits.replace(/^0/, "");
  return `+${(DIAL_CODES[country] + national).slice(0, MOST_DIGITS)}`;
}

/**
 * Reads an international number (starting with `+` or `00`, with any spaces and signs): its country (by the longest
 * calling code it starts with; for a code several share, `preferred` when it is one of them, else the code's main
 * country) and its national number's digits. Nothing for a number that isn't international or has no known code.
 *
 * @example
 * readPhoneNumber("+351 912 345 678"); // { country: "PT", nationalNumber: "912345678" }
 * readPhoneNumber("+1 416 555 0100", "CA"); // { country: "CA", nationalNumber: "4165550100" }
 */
export function readPhoneNumber(text: string, preferred?: FlagCountry): ReadPhoneNumber | undefined {
  const trimmed = text.replace(/[\s().-]/g, "");
  if (!/^(\+|00)/.test(trimmed)) return undefined;
  const digits = digitsOf(trimmed.replace(/^00/, ""));
  for (const length of [3, 2, 1]) {
    const code = digits.slice(0, length);
    const sharing = (Object.keys(DIAL_CODES) as FlagCountry[]).filter((country) => DIAL_CODES[country] === code);
    if (code.length < length || sharing.length === 0) continue;
    const country = preferred && sharing.includes(preferred) ? preferred : (MAIN[code] ?? sharing[0]!);
    return { country, nationalNumber: digits.slice(length) };
  }
  return undefined;
}
