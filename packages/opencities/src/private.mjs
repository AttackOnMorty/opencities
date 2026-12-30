// Phone numbers and email addresses that mappers typed into the wrong field, such as a mobile number where the house number belongs. We never show them.

const EMAIL = /[\p{L}\d._+-]+@[\p{L}\d-]+(\.[\p{L}\d-]+)*\.\p{L}{2,}/giu;
/** An international number, eight digits in a row, or an area code that starts with 0 and the number after it. */
const PHONE = /\+\d[\d ()-]{7,}\d|\d{8,}|(?<!\d)0\d{1,3}[ -]\d{3,4}-?\d{4}(?!\d)/g;
/** Writes ٠, ۰, ० and the digits of other alphabets as 0 to 9, one for one, so every place in the text stays the same. Each alphabet has its ten digits in a row, from 0. */
const latin = (s) => s.replace(/[^\P{Nd}0-9]/gu, (c) => {
  const at = c.codePointAt(0);
  let zero = at;
  while (at - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
  return String(at - zero).padEnd(c.length);
});
/** Whether an address or a name holds a phone number. */
export const phoneIn = (s) => latin(s).search(PHONE) >= 0;
/** The house number from the map, or nothing when it is a phone number. */
export const houseNumber = (s) => (s && !phoneIn(s) && s.search(EMAIL) < 0 ? s : undefined);
/** A name without phone numbers and email addresses. It can end up empty. */
export function nameOnly(s) {
  if (!phoneIn(s) && s.search(EMAIL) < 0) return s;
  const bare = s.replace(EMAIL, " "), digits = latin(bare);
  let out = "", last = 0;
  for (const m of digits.matchAll(PHONE)) { out += `${bare.slice(last, m.index)} `; last = m.index + m[0].length; }
  return (out + bare.slice(last)).replace(/\s+/g, " ").replace(/^[\s,;:|/-]+|[\s,;:|/-]+$/g, "");
}
