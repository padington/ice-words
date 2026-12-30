// A match is reproducible from the same vocabulary, practice history and seed.
function hokDeck(topics, practicedWords, seed) {
  let state = 0;
  for (const ch of String(seed)) state = (Math.imul(state, 31) + ch.charCodeAt(0)) >>> 0;
  function shuffle(cards) {
    for (let i = cards.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((state / 4294967296) * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }

  // Keep Russian qualifiers, but not grammar blanks, English examples or task metadata.
  const vocabulary = new Map();
  const translations = new Map();
  for (const topic of topics) {
    for (const card of topic.items) {
      const [prompt, answer] = card;
      if (typeof answer !== 'string' || !/^[a-z]+$/i.test(answer) || typeof prompt !== 'string') continue;
      const word = answer.toLowerCase();
      const clue = prompt.trim().replace(/\([a-z]+…\)$/i, '(букв: ' + word.length + ')');
      if (!/[а-яё]/i.test(clue) || /[a-z_\n]/i.test(clue)) continue;
      const key = clue.toLowerCase().replace(/ё/g, 'е');
      if (!translations.has(key)) translations.set(key, word);
      else if (translations.get(key) !== word) translations.set(key, null);
      if (!vocabulary.has(word)) vocabulary.set(word, {clue, key});
    }
  }
  for (const [word, {key}] of vocabulary) {
    if (!translations.get(key)) vocabulary.delete(word);
  }
  if (!vocabulary.size) return [];

  // History is newest first. Shuffle the selection, not the cutoff for recent words.
  const practiced = [];
  for (const word of Array.isArray(practicedWords) ? practicedWords : []) {
    if (!vocabulary.has(word)) continue;
    practiced.push([vocabulary.get(word).clue, word]);
    vocabulary.delete(word);
    if (practiced.length === 60) break;
  }
  const short = [], longer = [];
  for (const [word, {clue}] of vocabulary) {
    (word.length <= 4 ? short : longer).push([clue, word]);
  }
  const deck = shuffle(practiced).concat(shuffle(short), shuffle(longer)).slice(0, 60);
  // Small custom dictionaries: exhaust each round and avoid a repeat at the seam.
  const pool = deck.slice();
  while (deck.length < 60) {
    shuffle(pool);
    if (pool.length > 1 && pool[0][1] === deck[deck.length - 1][1]) {
      [pool[0], pool[1]] = [pool[1], pool[0]];
    }
    for (const card of pool) {
      deck.push(card.slice());
      if (deck.length === 60) break;
    }
  }
  return deck;
}
