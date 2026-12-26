# japanese-conjugator-js

Conjugate Japanese verbs and adjectives in JavaScript: 食べる → 食べない, 食べます, 食べて, 食べられる and so on, each with its kana reading.

- One file, no dependencies
- Godan, ichidan, する and 来る verbs, i-adjectives and na-adjectives, including the irregular ones
- Works out the type of word from its spelling, so the word is usually all you need to pass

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

const table = JapaneseConjugator.conjugate("食べる", "たべる");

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
	var table = JapaneseConjugator.conjugate("食べる", "たべる");
	console.log(table.inflections[4].affirmative); // 食べて
</script>
```

### More examples

Each call returns every form. This helper picks out one of them:

```javascript
const form = function(table, name, side) {
	return table.inflections.find(function(row) { return row.form === name; })[side];
};

// A godan verb
console.log(form(JapaneseConjugator.conjugate("書く"), "Te-form", "affirmative")); // 書いて

// An ichidan verb
console.log(form(JapaneseConjugator.conjugate("食べる"), "Past, polite", "affirmative")); // 食べました

// The irregular verbs
console.log(form(JapaneseConjugator.conjugate("する"), "Potential", "affirmative")); // できる
console.log(form(JapaneseConjugator.conjugate("来る", "くる"), "Non-past", "negative_reading")); // こない
console.log(form(JapaneseConjugator.conjugate("行く"), "Past", "affirmative")); // 行った

// Adjectives
console.log(form(JapaneseConjugator.conjugate("高い"), "Past", "negative")); // 高くなかった
console.log(form(JapaneseConjugator.conjugate("いい"), "Non-past", "negative")); // よくない
console.log(form(JapaneseConjugator.conjugate("静か"), "Te-form", "affirmative")); // 静かで

// Spelled the same: 切る or 着る
console.log(form(JapaneseConjugator.conjugate("きる", "", "godan"), "Non-past", "negative")); // きらない
console.log(form(JapaneseConjugator.conjugate("きる", "", "ichidan"), "Non-past", "negative")); // きない

// A noun that takes する
console.log(form(JapaneseConjugator.conjugate("勉強", "べんきょう", "suru"), "Volitional", "affirmative")); // 勉強しよう

// Not a verb or adjective
try {
	JapaneseConjugator.conjugate("ありがとうございました");
} catch (error) {
	console.log(error.message); // The type of this word is not clear from its spelling: pass the type if it is a verb or adjective
}
```

## `conjugate(word, reading, type)`

| Argument | |
|---|---|
| `word` | The dictionary form: `食べる`, `高い`, `静か` |
| `reading` | Optional. The dictionary form in kana. Without it, the `_reading` fields repeat the written forms |
| `type` | Optional. `godan`, `ichidan`, `suru`, `kuru`, `i_adjective` or `na_adjective`, also available as constants such as `JapaneseConjugator.TYPE_GODAN` |

### When to pass the type

Without a type, it is worked out from the spelling. That covers nearly all verbs and i-adjectives, including exceptions such as 走る and 帰る, and the common na-adjectives. Pass the type for:

- **Words that are spelled the same.** きる is conjugated as 着る (ichidan), not 切る (godan). Writing the kanji also settles it.
- **Less common na-adjectives.** They look like nouns, so without a type they are an error.
- **Nouns that take する.** `勉強` with the type `suru` is conjugated as `勉強する`.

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
	]
}
```

`inflections` has one entry per form, always in this order:

- **Verbs:** Non-past; Non-past, polite; Past; Past, polite; Te-form; Potential; Passive; Causative; Causative passive; Imperative; Volitional; Conditional (ば); Conditional (たら)
- **I-adjectives:** Non-past; Non-past, polite; Past; Past, polite; Te-form; Adverbial; Conditional (ば); Conditional (たら); Volitional
- **Na-adjectives:** as i-adjectives, with Conditional (なら) in place of Conditional (ば)

A form that does not exist, such as the negative volitional, is an empty string.

### Errors

`conjugate()` throws an `Error` when the word is empty, is not a verb or adjective, does not have the ending its type requires, or the type is not one of the six.

## Irregular words

These are handled: する, 来る, 行く, ある, いい and its compounds (格好いい), くれる, the honorific verbs (下さる, いらっしゃる, なさる, おっしゃる, ござる), 問う and similar (問うて), 信ずる and similar, and single kanji with する (愛さない, 達しない).

## Tests

```sh
npm test
```

The expected results are in `test/cases.json`, which is the same file in both libraries. To report a wrong conjugation, open an issue with the word, its reading, the type you passed and the form you expected.

## License

[MIT](LICENSE)
