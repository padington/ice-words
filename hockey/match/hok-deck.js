// Each draw has its own stream: changing the exercises must not reshuffle the v1 deck.
function hokShuffle(seed) {
  let state = 0;
  for (const ch of String(seed)) state = (Math.imul(state, 31) + ch.charCodeAt(0)) >>> 0;
  return function shuffle(cards) {
    for (let i = cards.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((state / 4294967296) * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  };
}

// Keep Russian qualifiers, but not grammar blanks, English examples or task metadata.
function hokVocabulary(topics, phrases = false) {
  const pattern = phrases ? /^[a-z]+( [a-z]+){1,5}$/i : /^[a-z]+$/i;
  const vocabulary = new Map();
  const translations = new Map();
  for (const topic of topics) {
    for (const card of topic.items) {
      const [prompt, answer] = card;
      if (typeof answer !== 'string' || !pattern.test(answer) || typeof prompt !== 'string') continue;
      const word = answer.toLowerCase();
      const clue = prompt.trim().replace(/\([a-z]+…\)$/i, '(букв: ' + word.length + ')');
      if (!/[а-яё]/i.test(clue) || /[a-z_\n]/i.test(clue)) continue;
      const key = clue.toLowerCase().replace(/ё/g, 'е');
      if (!translations.has(key)) translations.set(key, word);
      else if (translations.get(key) !== word) translations.set(key, null);
      if (!vocabulary.has(word)) vocabulary.set(word, {clue: phrases ? prompt : clue, key, answer});
    }
  }
  for (const [word, {key}] of vocabulary) {
    if (!translations.get(key)) vocabulary.delete(word);
  }
  return vocabulary;
}

// A match is reproducible from the same vocabulary, practice history and seed.
function hokDeck(topics, practicedWords, seed) {
  const shuffle = hokShuffle(seed);
  const vocabulary = hokVocabulary(topics);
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

// v2: one topic for all three periods. Store the actual prompts, keys and display
// order; never look up the current topic or a lesson while restoring a match.
function hokExercises(theme, practicedWords, seed) {
  if (!Array.isArray(theme?.items) || !theme.items.length) return [];
  const shuffle = hokShuffle('exercises:' + seed);
  function choices(answer, vocabulary) {
    const wrong = shuffle([...vocabulary].filter(w => w !== answer)).slice(0, 2);
    return shuffle([answer, ...wrong]);
  }
  function assemble([prompt, answer]) {
    const options = shuffle(answer.split(' '));
    if (options.join(' ').toLowerCase() === answer.toLowerCase()) options.push(options.shift());
    return [prompt, answer, '', {kind: 4, options}];
  }

  // Track each prompt in both formats. Keep a short answer cooldown even
  // across periods; only tiny custom dictionaries need a shorter interval.
  function practicePool(items) {
    const pool = items.map(card => ({card, key: card[1].toLowerCase(), counts: [0, 0]}));
    const gap = Math.min(2, new Set(pool.map(row => row.key)).size - 1);
    const recent = [];
    return format => {
      let best;
      for (const row of pool) {
        if (recent.includes(row.key)) continue;
        if (!best || row.counts[format] < best.counts[format] ||
            (row.counts[format] === best.counts[format] && row.counts[1-format] < best.counts[1-format])) best = row;
      }
      best.counts[format]++;
      recent.push(best.key);
      if (recent.length > gap) recent.shift();
      // Preserve the priority order for first encounters, vary ties on review.
      if (pool.every(row => row.counts[0] || row.counts[1])) shuffle(pool);
      return best.card;
    };
  }
  function alternate(items, render) {
    const next = practicePool(shuffle(items.slice()));
    return Array.from({length: 60}, (_, i) => render(next(i % 2), i % 2));
  }

  // A subject starts the English line; a possessive fills a gap inside it.
  // Retain the cue and focus for Activities.showGap, not its lesson or review ID.
  if (theme.items.every(([prompt]) => prompt.includes('\n') && prompt.includes('___'))) {
    const subjects = new Set(), owners = new Set();
    const group = prompt => prompt.includes('\n___') ? subjects : owners;
    for (const [prompt, answer] of theme.items) group(prompt).add(answer);
    return alternate(theme.items, ([prompt, answer, hint, {focus}], kind) => {
      const meta = {kind, pronoun: true, focus};
      if (kind) meta.options = choices(answer, group(prompt));
      return [prompt, kind ? answer : answer.toLowerCase(), hint, meta];
    });
  }

  const words = hokDeck([theme], practicedWords, seed);
  const phrases = [...hokVocabulary([theme], true).values()]
    .filter(({answer}) => new Set(answer.toLowerCase().split(' ')).size > 1)
    .map(({clue, answer}) => [clue, answer]);
  if (!words.length) {
    if (!phrases.length) return [];
    return alternate(phrases, (pair, type) => type ? [pair[0], pair[1].toLowerCase()] : assemble(pair));
  }
  // Leave room for partial input on both opening turns, the second one first.
  for (let i = 1; i >= 0; i--) {
    if (words[i][1].length >= 2) continue;
    const j = words.findIndex(([, word]) => word.length >= 2 && (i === 1 || word !== words[1][1]));
    if (j >= 0) [words[i], words[j]] = [words[j], words[i]];
  }
  const vocabulary = new Set(words.map(([, word]) => word));
  const canChoose = vocabulary.size >= 3;
  const nextWord = practicePool(words.slice(0, vocabulary.size));
  const prompts = new Map(theme.items.map(([prompt, answer]) => [answer, prompt]));

  // The first shift introduces all three controls. Pairs keep runs below three
  // even across periods; spread the topic's 2–7 phrases throughout each period.
  const rhythm = hokShuffle('rhythm:' + seed);
  const order = [0, 0, 1, 0, 1, 0];
  while (order.length < 60) order.push(...rhythm([0, 1]));
  const cards = [];
  let used = 0;
  for (let period = 0; period < 3; period++) {
    const round = shuffle(phrases.slice());
    const start = period === 0 ? 3 : rhythm([1, 2, 3])[0];
    const slots = new Set(round.map((_, i) => start + Math.floor(i * (20 - start) / round.length)));
    let phraseIndex = 0;
    for (let i = 0; i < 20; i++) {
      if (canChoose ? slots.has(i) : round.length && cards.length % 3 === 2) {
        cards.push(assemble(round[phraseIndex++ % round.length]));
        continue;
      }
      const [clue, word] = canChoose ? nextWord(order[used]) : words[used];
      const card = [prompts.get(word) || clue, word];
      if (canChoose && order[used]) card.push('', {kind: 1, options: choices(word, vocabulary)});
      cards.push(card);
      used++;
    }
  }
  return cards;
}

// Restore only self-contained activities. Never resolve a course, lesson or
// audio asset from the pilot journal. The displayed order is part of the draw.
function validHokDeck(cards, version) {
  if (![1, 2].includes(version) || !Array.isArray(cards) || cards.length !== 60) return false;
  return cards.every(card => {
    if (!Array.isArray(card) || typeof card[0] !== 'string' || typeof card[1] !== 'string') return false;
    const [prompt, answer, hint, meta] = card;
    if (card.length === 2) return version === 1 ? /^[a-z]+$/.test(answer) : /^[a-z]+( [a-z]+){0,5}$/.test(answer);
    if (version !== 2 || card.length !== 4 || !meta) return false;
    const {kind, options} = meta;
    const fields = Object.keys(meta).length;
    if (meta.pronoun === true) {
      if (!/^[^_\n]+\n[^_\n]*___[^_\n]+$/.test(prompt) || typeof hint !== 'string' || !hint ||
          typeof meta.focus !== 'string' || !meta.focus || !prompt.split('\n')[0].includes(meta.focus)) return false;
      if (kind === 0) return fields === 3 && /^[a-z]+$/.test(answer);
      if (kind !== 1 || fields !== 4) return false;
    } else if (hint !== '' || fields !== 2) return false;
    if (!Array.isArray(options) || !options.every(v => typeof v === 'string')) return false;
    if (kind === 1) {
      const word = meta.pronoun ? /^(I|[a-z]{2,})$/ : /^[a-z]+$/;
      return options.length === 3 && new Set(options).size === 3 &&
        options.every(v => word.test(v)) && options.includes(answer);
    }
    if (kind !== 4 || !/^[a-z]+( [a-z]+){1,5}$/i.test(answer)) return false;
    const words = answer.split(' ').sort();
    return words.length === options.length && [...options].sort().every((v, i) => v === words[i]);
  });
}

function validHokProgress([, answer,,meta], {typed, high}) {
  if (!Number.isSafeInteger(high) || high < typed.length || high >= answer.length || !answer.startsWith(typed)) return false;
  if (!meta?.kind) return true; // Both plain typing and typed gaps allow undo.
  if (high !== typed.length) return false;
  return !typed || (meta.kind === 4 && typed.endsWith(' '));
}
