# japanese-conjugator-js

Conjugate Japanese verbs and adjectives in JavaScript: 食べる → 食べない, 食べます, 食べて, 食べられる and so on, each with its kana reading.

- One file, no dependencies
- Godan, ichidan, する and 来る verbs, i-adjectives and na-adjectives, including the irregular ones
- Accepts part of speech text from JMdict and MeCab, or works the type out from the spelling

The same library is available for PHP as [japanese-conjugator-php](https://github.com/yomitai/japanese-conjugator-php). Both take the same arguments and return the same result.

## Install

Copy `japanese-conjugator.js` into your project, or install it from GitHub:

```sh
npm install github:yomitai/japanese-conjugator-js
```

It runs in any browser or JavaScript runtime with ES5.

## Usage

With Node.js or a bundler:

```javascript
const JapaneseConjugator = require("japanese-conjugator-js");
// or: import JapaneseConjugator from "japanese-conjugator-js";

const table = JapaneseConjugator.conjugate("食べる", "たべる", "ichidan");

for (const row of table.inflections) {
	console.log(row.form + ": " + row.affirmative + " / " + row.negative);
}
// Non-past: 食べる / 食べない
// Non-past, polite: 食べます / 食べません
// ...
```

In a page (served as UTF-8), the script adds one global, `JapaneseConjugator`:

```html
<script src="japanese-conjugator.js"></script>
<script>
	var table = JapaneseConjugator.conjugate("食べる", "たべる", "ichidan");
	console.log(table.inflections[4].affirmative); // 食べて
</script>
```

## `conjugate(word, reading, partOfSpeech)`

| Argument | |
|---|---|
| `word` | The dictionary form: `食べる`, `高い`, `静か` |
| `reading` | Optional. The dictionary form in kana. Without it, the `_reading` fields repeat the written forms |
| `partOfSpeech` | Optional, but recommended. The type of word, see below |

`partOfSpeech` can be:

- one of the types: `godan`, `ichidan`, `suru`, `kuru`, `i_adjective`, `na_adjective` (also available as constants, such as `JapaneseConjugator.TYPE_GODAN`)
- the full part of speech text from JMdict, such as `Godan verb with 'ru' ending`. The short codes (`v5r`) are not recognised
- the part of speech and conjugation type from MeCab with IPAdic, such as `動詞 五段・ラ行`. Analyse the dictionary form on its own. MeCab tags a few words wrongly (割る as 一段), and the type it gives is used as it is

A noun passed as `suru` gets する added: `勉強` is conjugated as `勉強する`.

### Leaving out the part of speech

The type is then worked out from the spelling. This is right for most words, including common exceptions such as 走る and 帰る, but spelling cannot settle everything:

- きる is conjugated as 着る (ichidan), not 切る (godan). Write the kanji or pass the type.
- Most na-adjectives look like nouns, so `静か` without a type is an error. Pass `na_adjective`.

### Result

```json
{
	"word": "食べる",
	"reading": "たべる",
	"type": "ichidan",
	"type_label": "Ichidan verb",
	"inflections": [
		{
			"form": "Non-past",
			"affirmative": "食べる",
			"negative": "食べない",
			"affirmative_reading": "たべる",
			"negative_reading": "たべない"
		}
	],
	"alternatives": []
}
```

`inflections` has one entry per form, always in this order:

- **Verbs:** Non-past; Non-past, polite; Past; Past, polite; Te-form; Potential; Passive; Causative; Causative passive; Imperative; Volitional; Conditional (ば); Conditional (たら)
- **I-adjectives:** Non-past; Non-past, polite; Past; Past, polite; Te-form; Adverbial; Conditional (ば); Conditional (たら); Volitional
- **Na-adjectives:** as i-adjectives, with Conditional (なら) in place of Conditional (ば)

A form that does not exist, such as the negative volitional, is an empty string.

`alternatives` holds further tables of the same shape. It is only filled when JMdict text says that a word of another type also takes する: 心配 is a na-adjective, with 心配する as an alternative.

### Errors

`conjugate()` throws an `Error` when the word is empty, is not a verb or adjective, or does not have the ending its type requires.

## Irregular words

These are handled: する, 来る, 行く, ある, いい and its compounds (格好いい), くれる, the honorific verbs (下さる, いらっしゃる, なさる, おっしゃる, ござる), 問う and similar (問うて), 信ずる and similar, and single kanji with する (愛さない, 達しない).

## Tests

```sh
npm test
```

The expected results are in `test/cases.json`, which is the same file in both libraries. To report a wrong conjugation, open an issue with the word, its reading, the part of speech you passed and the form you expected.

## License

[MIT](LICENSE)
