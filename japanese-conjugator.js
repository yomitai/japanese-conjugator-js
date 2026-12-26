/**
* Conjugation tables for Japanese verbs and adjectives, in one file with no dependencies. Works from a script tag (as the
* global JapaneseConjugator) and with require().
* japanese-conjugator-php is the same library in PHP: it takes the same arguments and returns the same result, so change
* them together.
*
* var table = JapaneseConjugator.conjugate("食べる", "たべる", "ichidan");
*/
;(function(root, factory) {
	"use strict";

	if (typeof module === "object" && module !== null && module.exports) {
		module.exports = factory();
	} else {
		root.JapaneseConjugator = factory();
	}
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function() {
	"use strict";

	var TYPE_GODAN = "godan";
	var TYPE_I_ADJECTIVE = "i_adjective";
	var TYPE_ICHIDAN = "ichidan";
	var TYPE_KURU = "kuru";
	var TYPE_NA_ADJECTIVE = "na_adjective";
	var TYPE_SURU = "suru";

	//irregular members of a word class, see determineVariant()
	var VARIANT_ARU = "aru"; //ある: the negative is ない, not あらない
	var VARIANT_ARU_HONORIFIC = "aru_honorific"; //下さる, いらっしゃる, なさる, おっしゃる, ござる: くださいます and ください, not くださります and くだされ
	var VARIANT_IKU = "iku"; //行く and its compounds: 行って, not 行いて
	var VARIANT_II = "ii"; //いい and its compounds (格好いい): よくない, not いくない
	var VARIANT_KURERU = "kureru"; //くれる: the imperative is くれ, not くれろ
	var VARIANT_NONE = "";
	var VARIANT_SURU_SPECIAL = "suru_special"; //single kanji + する (達する): the potential is 達せる, not 達できる
	var VARIANT_SURU_SPECIAL_SA = "suru_special_sa"; //the same, when the kanji reading does not end in っ or ん: 愛さない, 属さない, but 達しない, 関しない
	var VARIANT_ZURU = "zuru"; //信ずる: conjugates as 信じる apart from 信ずる and 信ずれば

	//the last kana of a godan verb => its a, i, e and o rows
	var GODAN_ROWS = {
		"う": { a: "わ", i: "い", e: "え", o: "お" },
		"く": { a: "か", i: "き", e: "け", o: "こ" },
		"ぐ": { a: "が", i: "ぎ", e: "げ", o: "ご" },
		"す": { a: "さ", i: "し", e: "せ", o: "そ" },
		"つ": { a: "た", i: "ち", e: "て", o: "と" },
		"ぬ": { a: "な", i: "に", e: "ね", o: "の" },
		"ぶ": { a: "ば", i: "び", e: "べ", o: "ぼ" },
		"む": { a: "ま", i: "み", e: "め", o: "も" },
		"る": { a: "ら", i: "り", e: "れ", o: "ろ" }
	};

	//the patterns below are only used to work out the type of a word from its spelling, see guessType()
	var PATTERN_GODAN_KANA = /^(あざける|あせる|いじる|いびる|うらぎる|うねる|おちいる|おもいきる|かぎる|かじる|きしる|くぎる|くつがえる|くねる|ける|コピる|さえぎる|しくじる|しげる|しゃべる|しる|すべる|せびる|そしる|ダベる|だべる|ちぎる|ちる|つねる|トチる|とちる|なじる|にぎる|ねじる|ねそべる|ののしる|はいる|はしる|はりきる|ひっくりかえる|ひねる|ビビる|びびる|ひるがえる|へる|ほじる|ほてる|ほとばしる|まいる|まじる|みなぎる|むしる|めいる|もじる|やじる|よこぎる|よみがえる|わかがえる|わりきる)$/; //ending in -iru or -eru, but godan
	var PATTERN_GODAN_KANJI = /([切斬伐入要煎炒返帰還孵知走奔疾趨齧噛嚙囓握散減捻耽毟陥頻抓捩練煉錬滑茂繁限反穿遮滾蹴翻照縊焦覆弄罵嘲耳湿喋競蘇甦参詣詰漲迸軋誹謗阿侍契猛哮痴畝翔]|[混交雑穿]じ|見くび|耽け|寝そべ|曲がりくね|野次)る$|[々㐀-䶿一-鿿].*[いきぎしじちにびみりえけげせてねべめれ]きる$/; //the same, written with kanji, and any verb with きる added: 読みきる
	var PATTERN_GODAN_SURU = /^(あてこ|か|こ|さ|す|な|なでさ|ゆ|当てこ|揺|撫でさ)する$/; //ending in する, but godan: こする
	var PATTERN_GODAN_ZURU = /(上|引)ずる$/; //ending in kanji + ずる, but godan: 上ずる
	var PATTERN_ICHIDAN_KANJI = /[見観視診看着寝寐得出似煮居射鋳経干]る$/; //no kana between the kanji and る to show the -iru or -eru
	var PATTERN_NA_ADJECTIVE = /(嫌い|きらい|ぎらい|きれい|ぎれい|違い|幸い|さいわい|ていねい|とくい|みたい|ゆうめい)$/; //ending in い, but na-adjectives
	var PATTERN_SURU_REGULAR = /^[仇価位値凸与唾噂境屯得心恋損旅暇楽汗涙禊私糊組罪蓋視]する$/; //single kanji + する that conjugates like 勉強する: 損する
	var PATTERN_SURU_SPECIAL_SHI = /^[佚僭偏冠列卒印反叛合喫圧失存察宣屈必扮接撰欲歿没決淫渇滅瀕熟熱発産律徹節絶結緘罰脱讃讒貧賛謁達逸鈍閲関面験検]する$/; //single kanji whose reading ends in っ or ん, used when the reading is not given: 達しない

	var buildForms = function(base, type, variant) {
		switch (type) {
			case TYPE_GODAN:
				return buildGodan(base, variant);
			case TYPE_ICHIDAN:
				return buildIchidan(base, variant);
			case TYPE_SURU:
				return buildSuru(base, variant);
			case TYPE_KURU:
				return buildKuru(base);
			case TYPE_I_ADJECTIVE:
				return buildIAdjective(base, variant);
			default:
				return buildNaAdjective(base);
		}
	};

	var buildGodan = function(base, variant) {
		var last = getLastCharacter(base);
		var stem = removeLastCharacter(base);
		var row = GODAN_ROWS[last];
		var te;
		var ta;

		//te / ta forms depend on the final syllable, with 行く and the うて verbs (問う, 請う, 乞う, 恋う, 訪う) irregular
		if (variant === VARIANT_IKU) {
			//行く is 行って; its reading ゆく borrows いって
			te = stem.replace(/ゆ$/, "い") + "って";
			ta = stem.replace(/ゆ$/, "い") + "った";
		} else if (["問う", "請う", "乞う", "恋う", "訪う", "とう", "こう"].indexOf(base) !== -1) {
			te = base + "て";
			ta = base + "た";
		} else if (last === "く") {
			te = stem + "いて";
			ta = stem + "いた";
		} else if (last === "ぐ") {
			te = stem + "いで";
			ta = stem + "いだ";
		} else if (last === "す") {
			te = stem + "して";
			ta = stem + "した";
		} else if (last === "う" || last === "つ" || last === "る") {
			te = stem + "って";
			ta = stem + "った";
		} else {
			te = stem + "んで";
			ta = stem + "んだ";
		}

		//the honorific -aru verbs (下さる, いらっしゃる) drop the り of the polite stem and imperative: くださいます, ください
		var polite = stem + row.i;
		var imperative = stem + row.e;
		if (variant === VARIANT_ARU_HONORIFIC) {
			polite = stem + "い";
			imperative = stem + "い";
		}
		//ある has no あらない: its negative is ない
		var negative = stem + row.a;
		if (variant === VARIANT_ARU) {
			negative = base.replace(/(ある|有る|在る)$/, "");
		}

		return [
			buildRow("Non-past", base, negative + "ない"),
			buildRow("Non-past, polite", polite + "ます", polite + "ません"),
			buildRow("Past", ta, negative + "なかった"),
			buildRow("Past, polite", polite + "ました", polite + "ませんでした"),
			buildRow("Te-form", te, negative + "なくて"),
			buildRow("Potential", stem + row.e + "る", stem + row.e + "ない"),
			buildRow("Passive", stem + row.a + "れる", stem + row.a + "れない"),
			buildRow("Causative", stem + row.a + "せる", stem + row.a + "せない"),
			buildRow("Causative passive", stem + row.a + "せられる", stem + row.a + "せられない"),
			buildRow("Imperative", imperative, base + "な"),
			buildRow("Volitional", stem + row.o + "う", ""),
			buildRow("Conditional (ば)", stem + row.e + "ば", negative + "なければ"),
			buildRow("Conditional (たら)", ta + "ら", negative + "なかったら")
		];
	};

	var buildIAdjective = function(base, variant) {
		var stem = removeLastCharacter(base);
		if (variant === VARIANT_II && /(いい|イイ)$/.test(base)) {
			//いい and its compounds (格好いい) conjugate on よ: よくない, 格好よかった
			stem = removeLastCharacter(stem) + "よ";
		}
		return [
			buildRow("Non-past", base, stem + "くない"),
			buildRow("Non-past, polite", base + "です", stem + "くないです"),
			buildRow("Past", stem + "かった", stem + "くなかった"),
			buildRow("Past, polite", stem + "かったです", stem + "くなかったです"),
			buildRow("Te-form", stem + "くて", stem + "くなくて"),
			buildRow("Adverbial", stem + "く", ""),
			buildRow("Conditional (ば)", stem + "ければ", stem + "くなければ"),
			buildRow("Conditional (たら)", stem + "かったら", stem + "くなかったら"),
			buildRow("Volitional", stem + "かろう", "")
		];
	};

	var buildIchidan = function(base, variant) {
		var stem = removeLastCharacter(base);
		var conjugatingStem = stem;
		if (variant === VARIANT_ZURU) {
			//信ずる conjugates as 信じる (信じない, 信じます) except for the dictionary form and 信ずれば
			conjugatingStem = removeLastCharacter(stem) + "じ";
		}
		var imperative = conjugatingStem + "ろ";
		if (variant === VARIANT_KURERU) {
			//くれる is the one ichidan verb whose imperative has no ろ
			imperative = stem;
		}
		return [
			buildRow("Non-past", base, conjugatingStem + "ない"),
			buildRow("Non-past, polite", conjugatingStem + "ます", conjugatingStem + "ません"),
			buildRow("Past", conjugatingStem + "た", conjugatingStem + "なかった"),
			buildRow("Past, polite", conjugatingStem + "ました", conjugatingStem + "ませんでした"),
			buildRow("Te-form", conjugatingStem + "て", conjugatingStem + "なくて"),
			buildRow("Potential", conjugatingStem + "られる", conjugatingStem + "られない"),
			buildRow("Passive", conjugatingStem + "られる", conjugatingStem + "られない"),
			buildRow("Causative", conjugatingStem + "させる", conjugatingStem + "させない"),
			buildRow("Causative passive", conjugatingStem + "させられる", conjugatingStem + "させられない"),
			buildRow("Imperative", imperative, base + "な"),
			buildRow("Volitional", conjugatingStem + "よう", ""),
			buildRow("Conditional (ば)", stem + "れば", conjugatingStem + "なければ"),
			buildRow("Conditional (たら)", conjugatingStem + "たら", conjugatingStem + "なかったら")
		];
	};

	var buildKuru = function(base) {
		//written in kana the stem changes (きます, こない, くる); written 来る the kanji hides it
		var ku = removeLastCharacter(base);
		var ki = ku;
		var ko = ku;
		if (getLastCharacter(ku) === "く") {
			ki = removeLastCharacter(ku) + "き";
			ko = removeLastCharacter(ku) + "こ";
		}
		return [
			buildRow("Non-past", base, ko + "ない"),
			buildRow("Non-past, polite", ki + "ます", ki + "ません"),
			buildRow("Past", ki + "た", ko + "なかった"),
			buildRow("Past, polite", ki + "ました", ki + "ませんでした"),
			buildRow("Te-form", ki + "て", ko + "なくて"),
			buildRow("Potential", ko + "られる", ko + "られない"),
			buildRow("Passive", ko + "られる", ko + "られない"),
			buildRow("Causative", ko + "させる", ko + "させない"),
			buildRow("Causative passive", ko + "させられる", ko + "させられない"),
			buildRow("Imperative", ko + "い", base + "な"),
			buildRow("Volitional", ko + "よう", ""),
			buildRow("Conditional (ば)", ku + "れば", ko + "なければ"),
			buildRow("Conditional (たら)", ki + "たら", ko + "なかったら")
		];
	};

	var buildNaAdjective = function(base) {
		return [
			buildRow("Non-past", base + "だ", base + "ではない"),
			buildRow("Non-past, polite", base + "です", base + "ではありません"),
			buildRow("Past", base + "だった", base + "ではなかった"),
			buildRow("Past, polite", base + "でした", base + "ではありませんでした"),
			buildRow("Te-form", base + "で", base + "ではなくて"),
			buildRow("Adverbial", base + "に", ""),
			buildRow("Conditional (なら)", base + "なら", base + "でなければ"),
			buildRow("Conditional (たら)", base + "だったら", base + "ではなかったら"),
			buildRow("Volitional", base + "だろう", "")
		];
	};

	var buildRow = function(form, affirmative, negative) {
		return { form: form, affirmative: affirmative, negative: negative };
	};

	var buildSuru = function(base, variant) {
		var stem = base.replace(/(する|為る)$/, "");
		var potential = stem + "でき";
		if (variant === VARIANT_SURU_SPECIAL || variant === VARIANT_SURU_SPECIAL_SA) {
			//single kanji + する (愛する, 達する) has the godan potential 愛せる, not 愛できる
			potential = stem + "せ";
		}
		var negative = stem + "し";
		if (variant === VARIANT_SURU_SPECIAL_SA) {
			//愛する has the negative of 愛す, 愛さない; 達する and 関する keep しない
			negative = stem + "さ";
		}
		return [
			buildRow("Non-past", base, negative + "ない"),
			buildRow("Non-past, polite", stem + "します", stem + "しません"),
			buildRow("Past", stem + "した", negative + "なかった"),
			buildRow("Past, polite", stem + "しました", stem + "しませんでした"),
			buildRow("Te-form", stem + "して", negative + "なくて"),
			buildRow("Potential", potential + "る", potential + "ない"),
			buildRow("Passive", stem + "される", stem + "されない"),
			buildRow("Causative", stem + "させる", stem + "させない"),
			buildRow("Causative passive", stem + "させられる", stem + "させられない"),
			buildRow("Imperative", stem + "しろ", base + "な"),
			buildRow("Volitional", stem + "しよう", ""),
			buildRow("Conditional (ば)", stem + "すれば", negative + "なければ"),
			buildRow("Conditional (たら)", stem + "したら", negative + "なかったら")
		];
	};

	var buildTable = function(word, reading, hasReading, type, partOfSpeech) {
		if (isValidEnding(word, type) === false || isValidEnding(reading, type) === false) {
			throw new Error("The word or its reading is not the dictionary form of this type of word");
		}
		if (type === TYPE_GODAN && getLastCharacter(word) !== getLastCharacter(reading)) {
			throw new Error("The word and its reading do not have the same ending");
		}

		var variant = determineVariant(word, reading, hasReading, type, partOfSpeech);
		var written = buildForms(word, type, variant);
		var spoken = buildForms(reading, type, variant);

		var inflections = [];
		for (var i = 0; i < written.length; i++) {
			inflections.push({
				form: written[i].form,
				affirmative: written[i].affirmative,
				negative: written[i].negative,
				affirmative_reading: spoken[i].affirmative,
				negative_reading: spoken[i].negative
			});
		}

		return {
			word: word,
			reading: reading,
			type: type,
			type_label: getTypeLabel(type, word),
			inflections: inflections
		};
	};

	/**
	* Build every conjugation of a verb or adjective.
	* @param {string} word The dictionary form, usually with kanji (食べる)
	* @param {string} [reading] The dictionary form in kana (たべる). When empty, the readings in the result repeat the written forms
	* @param {string} [partOfSpeech] One of the TYPE_ constants, or part of speech text from JMdict ("Godan verb with 'ru'
	* ending") or MeCab (動詞 五段・ラ行). When empty, the type is worked out from the spelling, which can be wrong
	* @return {Object} { word, reading, type, type_label, inflections: [{ form, affirmative, negative, affirmative_reading,
	* negative_reading }], alternatives: further tables in the same shape for a word that also conjugates as another class }.
	* A form that does not exist is ""
	* @throws {Error} When the word is not a verb or adjective, or its ending does not fit its type
	*/
	var conjugate = function(word, reading, partOfSpeech) {
		word = trimText(word);
		reading = katakanaToHiragana(trimText(reading));
		partOfSpeech = trimText(partOfSpeech);
		if (word === "") {
			throw new Error("A word is required");
		}
		var hasReading = reading !== "";
		if (hasReading === false) {
			reading = word;
		}

		var type = determineType(word, reading, partOfSpeech);
		var takesSuru = /takes the aux\. verb suru/i.test(partOfSpeech);
		if ((type === null && takesSuru === true) || (type === TYPE_SURU && /(する|為る)$/.test(word) === false)) {
			//a noun that takes する (勉強) conjugates as 勉強する
			word += "する";
			reading += "する";
			type = TYPE_SURU;
		}
		if (type === null) {
			throw new Error("Only verbs and adjectives can be conjugated");
		}

		var result = buildTable(word, reading, hasReading, type, partOfSpeech);
		result.alternatives = [];
		if (takesSuru === true && type !== TYPE_SURU) {
			//a word of another class that also takes する (心配 is a na-adjective) gets the する table as well
			result.alternatives.push(buildTable(word + "する", reading + "する", hasReading, TYPE_SURU, partOfSpeech));
		}
		return result;
	};

	//decide the word class from the part of speech, then from the spelling; null when the word cannot be conjugated
	var determineType = function(word, reading, partOfSpeech) {
		if (partOfSpeech === "") {
			return guessType(word, reading);
		}
		if ([TYPE_GODAN, TYPE_I_ADJECTIVE, TYPE_ICHIDAN, TYPE_KURU, TYPE_NA_ADJECTIVE, TYPE_SURU].indexOf(partOfSpeech) !== -1) {
			return partOfSpeech;
		}

		//JMdict part of speech text, and MeCab's conjugation classes; its サ変・−ズル (信ずる) conjugates as 信じる, see VARIANT_ZURU
		if (/ichidan|一段|サ変・.?ズル/i.test(partOfSpeech)) {
			return TYPE_ICHIDAN;
		}
		if (/kuru verb|カ変/i.test(partOfSpeech)) {
			return TYPE_KURU;
		}
		if (/suru verb|サ変・/i.test(partOfSpeech)) {
			return TYPE_SURU;
		}
		//MeCab tags する and くる as 五段 when they stand alone, and 持って来る by its first word (持つ)
		if (/五段/.test(partOfSpeech)) {
			if (word === "する" || word === "為る") {
				return TYPE_SURU;
			}
			if (guessType(word, reading) === TYPE_KURU) {
				return TYPE_KURU;
			}
		}
		//a 'su verb - precursor to the modern suru' (愛す) conjugates as a godan verb with a す ending (愛さない), not as
		//a suru verb; the archaic nidan and yodan classes are not read as godan, so a word that has only those is left to
		//the archaic check below (受く has no modern table), while one with a modern class too (得る) matches it above
		if (/godan|su verb - precursor|五段/i.test(partOfSpeech)) {
			return TYPE_GODAN;
		}
		if (/keiyodoshi|adjectival noun|na-adjective|形状詞|形容動詞/i.test(partOfSpeech)) {
			return TYPE_NA_ADJECTIVE;
		}
		if (/keiyoushi|^adjective \(|i-adjective|yoi\/ii class/i.test(partOfSpeech)) {
			return TYPE_I_ADJECTIVE;
		}

		//text that names no conjugation class above is an auxiliary (ます), a noun that takes する (勉強), an expression, a
		//'taru' adjective, an interjection (感動詞, which contains 動詞) or an archaic class; none of these conjugate as a verb
		if (/auxiliary|suffix|prefix|expression|noun|particle|copula|unspecified|archaic|'taru'|助動詞|感動詞|四段・|[上下]二・|ラ変/i.test(partOfSpeech)) {
			return null;
		}

		//only "verb" or "adjective": the spelling has to tell the class
		var type = guessType(word, reading);
		if (/adjective|形容詞/i.test(partOfSpeech)) {
			return type === TYPE_I_ADJECTIVE ? TYPE_I_ADJECTIVE : TYPE_NA_ADJECTIVE;
		}
		if (/verb(?!ial)|動詞/i.test(partOfSpeech) && /adverb/i.test(partOfSpeech) === false && type !== TYPE_I_ADJECTIVE && type !== TYPE_NA_ADJECTIVE) {
			return type;
		}
		return null;
	};

	//pick out the irregular members of a word class from the JMdict part of speech, then from the spelling; hasReading is
	//false when the reading was not given and is a copy of the word
	var determineVariant = function(word, reading, hasReading, type, partOfSpeech) {
		switch (type) {
			case TYPE_GODAN:
				if (/iku\/yuku|カ行促音便/i.test(partOfSpeech) || /行く$/.test(word) || /(^|[てで])いく$|^ゆく$/.test(reading)) {
					return VARIANT_IKU;
				}
				if (/-aru special class|五段・ラ行特殊/i.test(partOfSpeech) || /(くださる|いらっしゃる|なさる|おっしゃる|ござる)$/.test(reading) || /(下さる|為さる|仰る|御座る)$/.test(word)) {
					return VARIANT_ARU_HONORIFIC;
				}
				if (/(^|[がでのはも])(ある|有る|在る)$/.test(word) || (/irregular verb/i.test(partOfSpeech) && /(ある|有る|在る)$/.test(word))) {
					return VARIANT_ARU;
				}
				return VARIANT_NONE;
			case TYPE_ICHIDAN:
				if (/ずる$/.test(reading)) {
					return VARIANT_ZURU;
				}
				if (/kureru special class/i.test(partOfSpeech) || word === "くれる" || word === "呉れる") {
					return VARIANT_KURERU;
				}
				return VARIANT_NONE;
			case TYPE_SURU:
				var isSpecial;
				if (/suru verb|aux\. verb suru/i.test(partOfSpeech)) {
					isSpecial = /suru verb - special class/i.test(partOfSpeech);
				} else {
					isSpecial = /^[々㐀-䶿一-鿿]する$/.test(word) && PATTERN_SURU_REGULAR.test(word) === false;
				}
				if (isSpecial === false) {
					return VARIANT_NONE;
				}
				if (/[っんッン]する$/.test(reading) || (hasReading === false && PATTERN_SURU_SPECIAL_SHI.test(word))) {
					return VARIANT_SURU_SPECIAL;
				}
				return VARIANT_SURU_SPECIAL_SA;
			case TYPE_I_ADJECTIVE:
				if (/yoi\/ii class/i.test(partOfSpeech) || /(^|[々㐀-䶿一-鿿]|の|が|かっこ|カッコ|かっこう|もち|気持ち|ちょうど)(いい|イイ)$|[良好善]い$/.test(word)) {
					return VARIANT_II;
				}
				return VARIANT_NONE;
			default:
				return VARIANT_NONE;
		}
	};

	var getLastCharacter = function(text) {
		return text.slice(-1);
	};

	var getTypeLabel = function(type, word) {
		switch (type) {
			case TYPE_GODAN:
				return "Godan verb";
			case TYPE_ICHIDAN:
				return "Ichidan verb";
			case TYPE_SURU:
				return (word === "する" || word === "為る") ? "Irregular verb (する)" : "Suru verb";
			case TYPE_KURU:
				return "Irregular verb (来る)";
			case TYPE_I_ADJECTIVE:
				return "I-adjective";
			default:
				return "Na-adjective";
		}
	};

	//work out the word class from the spelling alone, null when it does not tell. Most words are clear, but some are not:
	//きる is ichidan as 着る and godan as 切る, and a na-adjective looks like any noun
	var guessType = function(word, reading) {
		if (/[いイ]$/.test(word)) {
			if (PATTERN_NA_ADJECTIVE.test(word) || PATTERN_NA_ADJECTIVE.test(reading)) {
				return TYPE_NA_ADJECTIVE;
			}
			return TYPE_I_ADJECTIVE;
		}
		if (GODAN_ROWS.hasOwnProperty(getLastCharacter(word)) === false) {
			return null;
		}

		//irregular verbs, judged on the written form: 刷る is read する and 譲る ゆずる, and both are godan
		if (/(する|為る)$/.test(word)) {
			return PATTERN_GODAN_SURU.test(word) ? TYPE_GODAN : TYPE_SURU;
		}
		if (/[々㐀-䶿一-鿿ん]ずる$/.test(word) && PATTERN_GODAN_ZURU.test(word) === false) {
			return TYPE_ICHIDAN; //信ずる conjugates as 信じる, see VARIANT_ZURU
		}
		if (/出[来來]る$/.test(word)) {
			return TYPE_ICHIDAN;
		}
		if (/[来來]る$|(^|[てで])くる$/.test(word) && /([来來]|く)る$/.test(reading)) {
			return TYPE_KURU;
		}

		//verbs ending in -iru / -eru are usually ichidan
		if (PATTERN_GODAN_KANA.test(word) || PATTERN_GODAN_KANJI.test(word)) {
			return TYPE_GODAN;
		}
		if (/[いきしちにひみりぎじぢびぴえけせてねへめれげぜでべぺ]る$/.test(katakanaToHiragana(reading))) {
			return TYPE_ICHIDAN;
		}
		if (word === reading && PATTERN_ICHIDAN_KANJI.test(word)) {
			return TYPE_ICHIDAN;
		}
		return TYPE_GODAN;
	};

	var isValidEnding = function(text, type) {
		switch (type) {
			case TYPE_GODAN:
				return GODAN_ROWS.hasOwnProperty(getLastCharacter(text));
			case TYPE_ICHIDAN:
				return /[\s\S]る$/.test(text);
			case TYPE_SURU:
				return /(する|為る)$/.test(text);
			case TYPE_KURU:
				return /(来る|來る|くる)$/.test(text);
			case TYPE_I_ADJECTIVE:
				return /[\s\S][いイ]$/.test(text);
			default:
				return true;
		}
	};

	//the hiragana ぁ to ゔ sit 0x60 below the katakana ァ to ヴ in Unicode; ヵ and ヶ are left as they are
	var katakanaToHiragana = function(text) {
		return text.replace(/[ァ-ヴ]/g, function(character) {
			return String.fromCharCode(character.charCodeAt(0) - 0x60);
		});
	};

	var removeLastCharacter = function(text) {
		return text.slice(0, -1);
	};

	var trimText = function(text) {
		if (text === undefined || text === null) {
			return "";
		}
		return String(text).replace(/^[\s\uFEFF]+|[\s\uFEFF]+$/g, "");
	};

	return {
		TYPE_GODAN: TYPE_GODAN,
		TYPE_I_ADJECTIVE: TYPE_I_ADJECTIVE,
		TYPE_ICHIDAN: TYPE_ICHIDAN,
		TYPE_KURU: TYPE_KURU,
		TYPE_NA_ADJECTIVE: TYPE_NA_ADJECTIVE,
		TYPE_SURU: TYPE_SURU,
		conjugate: conjugate
	};
});
