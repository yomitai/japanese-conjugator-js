"use strict";

//run with: npm test (or: node --test)
//cases.json is shared with japanese-conjugator-php, so that both libraries are held to the same results
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const JapaneseConjugator = require("../japanese-conjugator.js");
const cases = require("./cases.json");

const describe = function(args) {
	return args.map(function(value) { return value === "" ? "(none)" : value; }).join(" / ");
};

for (const item of cases.tables) {
	test("full table: " + describe(item.arguments), function() {
		const table = JapaneseConjugator.conjugate(...item.arguments);
		assert.equal(table.word, item.arguments[0]);
		assert.equal(table.reading, item.arguments[1]);
		assert.equal(table.type, item.type);
		assert.equal(table.type_label, item.type_label);
		assert.deepEqual(table.alternatives, []);
		assert.deepEqual(table.inflections.map(function(row) {
			return [row.form, row.affirmative, row.negative, row.affirmative_reading, row.negative_reading];
		}), item.inflections);
	});
}

for (const item of cases.forms) {
	test("forms: " + describe(item.arguments), function() {
		const table = JapaneseConjugator.conjugate(...item.arguments);
		assert.equal(table.type, item.type);
		for (const [form, side, expected] of item.forms) {
			assert.equal(table.inflections.find(function(row) { return row.form === form; })[side], expected);
		}
	});
}

for (const args of cases.errors) {
	test("error: " + describe(args), function() {
		assert.throws(function() { JapaneseConjugator.conjugate(...args); }, Error);
	});
}

test("a noun passed as suru gets する added", function() {
	const table = JapaneseConjugator.conjugate(...cases.noun_with_suru.arguments);
	assert.equal(table.word, cases.noun_with_suru.word);
	assert.equal(table.reading, cases.noun_with_suru.reading);
});

test("a na-adjective that also takes する has an alternative table", function() {
	const table = JapaneseConjugator.conjugate(...cases.alternative.arguments);
	assert.equal(table.type, cases.alternative.type);
	assert.equal(table.alternatives.length, 1);
	assert.equal(table.alternatives[0].type, cases.alternative.alternative_type);
	assert.equal(table.alternatives[0].word, cases.alternative.alternative_word);
});

test("a katakana reading is returned in hiragana", function() {
	assert.equal(JapaneseConjugator.conjugate(...cases.katakana_reading.arguments).reading, cases.katakana_reading.reading);
});

test("the reading and part of speech can be left out", function() {
	assert.equal(JapaneseConjugator.conjugate("食べる").type, JapaneseConjugator.TYPE_ICHIDAN);
});

test("a script tag adds the global JapaneseConjugator", function() {
	const context = vm.createContext({});
	vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "japanese-conjugator.js"), "utf8"), context);
	assert.equal(vm.runInContext("JapaneseConjugator.conjugate('食べる').type", context), "ichidan");
});
