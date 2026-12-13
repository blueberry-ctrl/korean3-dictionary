import { describe, expect, it } from 'vitest';
import { decomposeSyllable } from '../logic/koreanSort';
import { DICTIONARY_WORDS, ORDERING_STAGES } from './dictionaryWords';

const DOUBLE_CONSONANTS = new Set(['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ']);

describe('dictionaryWords dataset integrity', () => {
  it('모든 라운드의 낱말이 DICTIONARY_WORDS 사전에 등록되어 있다', () => {
    for (const stage of ORDERING_STAGES) {
      for (const round of stage.rounds) {
        expect(round.length).toBeGreaterThanOrEqual(4);
        const uniqueWords = new Set(round);
        expect(uniqueWords.size).toBe(round.length);

        for (const word of round) {
          const entry = DICTIONARY_WORDS[word];
          expect(entry, `${stage.id} 라운드의 '${word}' 뜻풀이가 누락됨`).toBeDefined();
          expect(entry.meaning.trim().length).toBeGreaterThan(0);
          expect(entry.example.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('기초 단계(쌍자음 단계 제외) 낱말에는 쌍자음(ㄲ, ㄸ, ㅃ, ㅆ, ㅉ)이 포함되지 않는다', () => {
    for (const stage of ORDERING_STAGES) {
      if (stage.id === 'double_consonant') continue;
      for (const round of stage.rounds) {
        for (const word of round) {
          for (const ch of word) {
            const dec = decomposeSyllable(ch);
            expect(dec).not.toBeNull();
            if (dec) {
              expect(
                DOUBLE_CONSONANTS.has(dec.cho),
                `'${word}'의 초성 '${dec.cho}'에 쌍자음이 포함됨`,
              ).toBe(false);
              expect(
                DOUBLE_CONSONANTS.has(dec.jong),
                `'${word}'의 받침 '${dec.jong}'에 쌍자음이 포함됨`,
              ).toBe(false);
            }
          }
        }
      }
    }
  });
});
