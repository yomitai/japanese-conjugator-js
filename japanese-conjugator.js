/**
* Conjugation tables for Japanese verbs and adjectives, in one file with no dependencies. Works from a script tag (as the
* global JapaneseConjugator) and with require().
* japanese-conjugator-php is the same library in PHP: it takes the same arguments and returns the same result, so change
* them together.
*
* var table = JapaneseConjugator.conjugate("食べる", "たべる");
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
	var VARIANT_UTE = "ute"; //問う, 請う, 乞う, 恋う, and 訪う read とう: 問うて, not 問って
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
	var PATTERN_GODAN_KANA = /^(あざける|あせる|いじる|いびる|うらぎる|うねる|おちいる|おもいきる|かぎる|かじる|きしる|くぎる|くつがえる|くねる|ける|コピる|さえぎる|しくじる|しげる|しゃべる|しる|すべる|せびる|そしる|ダベる|だべる|ちぎる|ちる|つねる|トチる|とちる|なじる|にぎる|ねじる|ねそべる|ののしる|はいる|はしる|はりきる|ひっくりかえる|ひねる|ビビる|びびる|ひるがえる|へる|ほじる|ほてる|ほとばしる|まいる|まじる|みなぎる|むしる|めいる|もじる|やじる|よこぎる|よみがえる|わかがえる|わりきる)$|(かじ|しゃべ|たぎ|ちぎ|ちゃべ|つね|にじ|ひね|むし|もじ|よぎ|よじ|をひ|[にみい]ふけ|がすべ)る$|[イキギシジチニヒビピミリ]る$/; //ending in -iru or -eru, but godan, with their compounds (引きちぎる) and slang written in katakana (ポチる)
	var PATTERN_GODAN_KANJI = /([切斬伐入要煎炒返帰還孵知走奔疾趨齧噛嚙囓握散減捻耽毟陥頻抓捩練煉錬滑茂繁限反穿遮滾蹴翻照縊焦覆弄罵嘲耳湿喋競蘇甦参詣詰漲迸軋誹謗阿侍契猛哮痴畝翔]|[混交雑穿]じ|見くび|耽け|寝そべ|曲がりくね|野次|脂ぎ|駄弁|拉致|拒否|詐欺|湿気|裏目|[剪截躙陰])る$|[々㐀-䶿一-鿿].*[いきぎしじちにびみりえけげせてねべめれ]きる$/; //the same, written with kanji, and any verb with きる added: 読みきる
	var PATTERN_GODAN_SURU = /(^|を)(あてこ|か|こ|さ|す|な|なでさ|ゆ|当てこ|揺|撫でさ)する$/; //ending in する, but godan: こする
	var PATTERN_GODAN_ZURU = /(上|引)ずる$/; //ending in kanji + ずる, but godan: 上ずる
	var PATTERN_ICHIDAN_KANJI = /[見観視診看着寝寐得出似煮居射鋳経干]る$|(洒落|巫山戯)る$/; //no kana between the kanji and る to show the -iru or -eru
	var PATTERN_NA_ADJECTIVE = /(嫌い|きらい|ぎらい|きれい|ぎれい|違い|幸い|さいわい|ていねい|とくい|みたい|ゆうめい|ぞんざい|ドライ)$/; //ending in い, but na-adjectives
	var PATTERN_NA_ADJECTIVE_WORD = /^(いろいろ|おしゃれ|お洒落|かわいそう|げんき|さまざま|しずか|しんせつ|じょうず|すき|たいせつ|たいへん|たくさん|だいじょうぶ|だいすき|だめ|にぎやか|のんき|ひま|ふしぎ|ふべん|へた|べんり|まじめ|まっすぐ|まれ|めちゃくちゃ|わがまま|わずか|エレガント|クール|シック|シンプル|スマート|ソフト|ハンサム|ハード|ホット|モダン|ユニーク|リアル|ルーズ|ロマンチック|一様|一生懸命|一般的|丁寧|丈夫|上品|上手|上等|下品|下手|不便|不公平|不利|不可|不可欠|不吉|不器用|不安|不平|不幸|不当|不思議|不明|不正|不満|不潔|不自由|不要|不規則|不調|不足|不運|中途半端|主要|久しぶり|乱暴|余分|余計|便利|偉大|健全|健在|偶然|僅か|優位|優秀|優美|元気|公平|公正|共通|円満|円滑|冷淡|冷酷|冷静|几帳面|切実|利口|勇敢|勤勉|十分|半端|卑怯|単一|単純|単調|危険|厄介|厳か|厳密|厳重|可哀想|可哀相|可能|同じ|同一|同様|同等|呑気|善良|器用|困難|固有|地味|垂直|壮大|変|多忙|多様|夢中|大げさ|大丈夫|大事|大切|大変|大好き|大幅|大柄|大胆|大雑把|失礼|奇妙|好き|好調|妙|妥当|婉曲|嫌|孤独|安全|安易|安静|完全|完璧|容易|密か|密接|寛容|対等|小柄|巧み|巧妙|巨大|平ら|平凡|平和|平気|平等|平行|幸せ|幸福|幸運|弱気|強力|強引|強気|強烈|強硬|当たり前|得意|得手|微か|微妙|必死|必要|忠実|快適|怠慢|急|急激|急速|悲惨|惨め|愉快|意地悪|意外|愚か|慎重|憂鬱|手ごろ|手軽|手頃|敏感|新た|新鮮|明朗|明白|明瞭|明確|普通|暇|曖昧|有利|有力|有効|有名|有望|有益|有能|朗らか|未熟|本当|本気|柔軟|格別|案外|極端|楽|様々|正常|正式|正当|正直|正確|正規|残念|残酷|気の毒|気楽|気さく|気軽|水平|永久|永遠|沢山|活発|派手|深刻|清潔|温和|温暖|満足|滅茶苦茶|滑稽|無事|無効|無口|無念|無意味|無数|無理|無知|無能|無邪気|無難|無駄|熱心|物騒|特別|特有|特殊|独特|独自|猛烈|率直|生意気|生真面目|異常|疎か|痛切|的確|皮肉|盛ん|盛大|直接|真っ暗|真っ白|真っ直ぐ|真っ赤|真っ青|真剣|真面目|短気|確か|確実|神秘的|神聖|稀|積極的|窮屈|立派|簡単|簡潔|簡素|粋|粗末|精密|精巧|純粋|素敵|素朴|素直|細か|結構|綺麗|緊急|肝心|膨大|臆病|自在|自然|自由|良好|色々|苦手|莫大|華奢|華美|著名|虚ろ|複雑|見事|規則的|親切|誠実|謙虚|豊か|豊富|豪華|貧乏|貧困|貧弱|貴重|賢明|質素|贅沢|身近|軽快|軽率|迅速|迷惑|退屈|逆|透明|過剰|過多|達者|適切|適度|適当|邪魔|重大|重要|鈍感|陰気|陽気|雑|露骨|静か|面倒|順調|頑丈|頑固|頻繁|駄目|高価|高尚|高等|高級|高速|黄色)$|(^|[^い])[らや]か$|[^目]的$|のよう$|[なよ]さそう$/; //the common na-adjectives, and the endings most of the others have: 穏やか, 滑らか, 積極的
	var PATTERN_SURU_REGULAR = /[仇価位値凸与唾噂境屯得心恋損旅暇楽汗涙禊私糊組罪蓋視]する$/; //single kanji + する that conjugates like 勉強する: 損する
	var PATTERN_SURU_SPECIAL_SHI = /[佚僭偏冠列卒印反叛合喫圧失存察宣屈必扮接撰欲歿没決淫渇滅瀕熟熱発産律徹節絶結緘罰脱讃讒貧賛謁達逸鈍閲関面験検]する$/; //single kanji whose reading ends in っ or ん, used when the reading is not given: 達しない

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
		} else if (variant === VARIANT_UTE) {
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

	var buildTable = function(word, reading, hasReading, type) {
		if (isValidEnding(word, type) === false || isValidEnding(reading, type) === false) {
			throw new Error("The word or its reading is not the dictionary form of this type of word");
		}
		if (type === TYPE_GODAN && getLastCharacter(word) !== getLastCharacter(reading)) {
			throw new Error("The word and its reading do not have the same ending");
		}

		var variant = determineVariant(word, reading, hasReading, type);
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
	* @param {string} [type] One of the TYPE_ constants. When empty, the type is worked out from the spelling, which cannot settle
	* every word: きる is ichidan as 着る and godan as 切る
	* @return {Object} { word, reading, type, type_label, inflections: [{ form, affirmative, negative, affirmative_reading,
	* negative_reading }] }. A form that does not exist is ""
	* @throws {Error} When the word is not a verb or adjective, its ending does not fit its type, or the type is not one of the
	* TYPE_ constants
	*/
	var conjugate = function(word, reading, type) {
		word = trimText(word);
		reading = katakanaToHiragana(trimText(reading));
		type = trimText(type);
		if (word === "") {
			throw new Error("A word is required");
		}
		var hasReading = reading !== "";
		if (hasReading === false) {
			reading = word;
		}

		if (type === "") {
			type = guessType(word, reading);
			if (type === null) {
				throw new Error("The type of this word is not clear from its spelling: pass the type if it is a verb or adjective");
			}
		} else if ([TYPE_GODAN, TYPE_I_ADJECTIVE, TYPE_ICHIDAN, TYPE_KURU, TYPE_NA_ADJECTIVE, TYPE_SURU].indexOf(type) === -1) {
			throw new Error("The type is not one of godan, i_adjective, ichidan, kuru, na_adjective, suru");
		}
		if (type === TYPE_SURU && /(する|為る)$/.test(word) === false) {
			//a noun that takes する (勉強) conjugates as 勉強する
			word += "する";
			reading += "する";
		}
		return buildTable(word, reading, hasReading, type);
	};

	//pick out the irregular members of a word class from the spelling; hasReading is false when the reading was not given and
	//is a copy of the word
	var determineVariant = function(word, reading, hasReading, type) {
		switch (type) {
			case TYPE_GODAN:
				if (/([行逝往]|ゆ)く$/.test(word) || /[いゆ]く$/.test(reading)) {
					return VARIANT_IKU;
				}
				if (/(くださる|らっしゃる|なさる|おっしゃる|ござる)$/.test(reading) || /(下さる|為さる|仰る|御座る)$/.test(word)) {
					return VARIANT_ARU_HONORIFIC;
				}
				if (/(ある|有る|在る)$/.test(word)) {
					return VARIANT_ARU;
				}
				if (/[問請乞恋訪]う$/.test(word) && /おとなう$/.test(reading) === false) {
					return VARIANT_UTE; //訪う read おとなう is regular: 訪って
				}
				if (/(^|を|に)(とう|こう)$/.test(word)) {
					return VARIANT_UTE; //the same verbs written in kana, alone or after a particle (ゆるしをこう, つみにとう)
				}
				return VARIANT_NONE;
			case TYPE_ICHIDAN:
				if (/ずる$/.test(reading)) {
					return VARIANT_ZURU;
				}
				if (/(^|[てでを])くれる$|呉れる$/.test(word)) {
					return VARIANT_KURERU;
				}
				return VARIANT_NONE;
			case TYPE_SURU:
				//a single kanji with する, alone or at the end of a phrase: 愛する, 功を奏する
				if (/(^|相|[をにとく])[々㐀-䶿一-鿿]する$/.test(word) === false || PATTERN_SURU_REGULAR.test(word)) {
					return VARIANT_NONE;
				}
				if (/[っんッン]する$/.test(reading) || (hasReading === false && PATTERN_SURU_SPECIAL_SHI.test(word))) {
					return VARIANT_SURU_SPECIAL;
				}
				return VARIANT_SURU_SPECIAL_SA;
			case TYPE_I_ADJECTIVE:
				if (/(^|[々㐀-䶿一-鿿]|[のがにば]|[てで]も|かっこ|カッコ|かっこう|持ち|もち|ちょうど)(いい|イイ)$|[良好善]い$/.test(word)) {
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
		if (/[いイぃ]$/.test(word)) {
			if (PATTERN_NA_ADJECTIVE.test(word) || PATTERN_NA_ADJECTIVE.test(reading)) {
				return TYPE_NA_ADJECTIVE;
			}
			return TYPE_I_ADJECTIVE;
		}
		if (PATTERN_NA_ADJECTIVE_WORD.test(word)) {
			return TYPE_NA_ADJECTIVE;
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
		//くる after て, に, が or と is 来る (頭にくる), but not in 皮肉る written ひにくる
		if (/[来來]る$|(^|[てでがと]|[^ひ]に|頭|寄せ|迫り)くる$/.test(word) && /([来來]|く)る$/.test(reading)) {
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
				return /[\s\S][いイぃ]$/.test(text);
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
