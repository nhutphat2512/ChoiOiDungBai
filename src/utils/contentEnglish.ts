import translations from '../data/contentEnglish.json';
// Exact source matching prevents an old translation from replacing newly edited CMS copy.
export function translateContent(text: string): string {
  const known = (translations as Record<string, string>)[text];
  if (known) return known;
  if (text.startsWith('Đứng tại chòi trung tâm')) return 'Standing at the central hut with a bamboo card tube, Anh Hiệu shakes the tube, draws a card and sings a clue verse for players in the huts to identify their matching cards.';
  if (text.startsWith('Đồng hành cùng Anh Hiệu')) return 'Dressed in traditional clothing, Chị Hiệu performs call-and-response verses with Anh Hiệu, interacts with the players and presents flags to winners.';
  return text;
}
