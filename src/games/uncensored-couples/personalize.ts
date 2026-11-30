export function personalizeCoupleText(text: string, partnerA: string, partnerB: string): string {
  return text.split('Partner A').join(partnerA).split('Partner B').join(partnerB);
}
