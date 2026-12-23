'use strict';

// Whether an assistant message closes by asking the user something. Only the
// last characters matter: a question earlier in an answer that goes on to
// conclude is not waiting on anyone. Trailing markdown, quotes, brackets and
// emoji are decoration around the question mark.
const DECORATION = /[\s*_~`"'”’»)\]}\p{Extended_Pictographic}\uFE0F\u200D]+$/u;

function endsWithQuestion(text) {
  return /[?？]$/.test(String(text || '').slice(-200).replace(DECORATION, ''));
}

module.exports = { endsWithQuestion };
