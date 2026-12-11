import type { EvidenceFigureData } from '#lib/content/types.ts';

type Choices<T> = readonly [T, T, T, T];
type Value = (row: number, column?: number) => number;
type Claim = readonly [text: string, supported: (value: Value) => boolean];

interface EvidencePrompt {
	id: string;
	passage: string;
	stem: string;
	explanation: string;
	difficulty: 2 | 3 | 4 | 5;
}

type EvidenceExercise = EvidencePrompt & (
	| { figure?: undefined; choices: Choices<string> }
	| { figure: EvidenceFigureData; choices: Choices<Claim> }
);

// The first choice is the answer. The reading bank assigns its displayed position.
export const evidenceExercises: readonly EvidenceExercise[] = [
	{
		id: 'orchard-ledgers', difficulty: 4,
		passage: 'Several nineteenth-century orchard ledgers record payment to crews for collecting bruised apples after the main harvest. A historian proposes that the orchards recovered this fruit for local cider makers, who could press bruised apples. Another historian argues that crews collected the apples chiefly to keep fallen fruit from attracting pests.',
		stem: 'Which finding would most directly support the first historian’s explanation?',
		choices: [
			'On the collection dates, cider makers recorded deliveries of bruised apples from the same orchards.',
			'Orchards that removed fallen apples reported fewer pests the following spring.',
			'The same ledgers show that collecting bruised apples took less time than the main harvest.',
			'Household inventories in the region frequently list containers for storing cider.'
		],
		explanation: 'Matching deliveries link the collected fruit to cider production. Regional cider storage alone does not identify what happened to the apples.'
	},
	{
		id: 'station-number', difficulty: 3,
		passage: 'In a short story, a caretaker has recently reopened an abandoned station as a meeting hall. A reader argues that the caretaker takes pride in leaving traces of the station’s past visible.',
		stem: 'Which quotation from the story best supports the reader’s interpretation?',
		choices: [
			'“She scraped paint from the old platform number and smiled when the last blue digit came clear.”',
			'“She counted the folding chairs twice, then moved six of them closer to the stove.”',
			'“The last train had left before she was born, on a morning no one seemed to remember.”',
			'“From the road, she could see the hall’s new lamps burning above the entrance.”'
		],
		explanation: 'Revealing the old platform number preserves a visible trace, and the caretaker’s smile shows how she feels about it.'
	},
	{
		id: 'seedling-trays', difficulty: 4,
		passage: 'A greenhouse team reported that seedlings in trays lined with pale paper grew taller than seedlings in bare trays. The team attributed the difference to reflected light. The lined trays, however, were closer to a warm pipe than the bare trays were.',
		stem: 'Which result would most weaken the team’s explanation?',
		choices: [
			'In a follow-up, seedlings near the pipe grew taller regardless of lining, while lined and bare trays at equal temperatures produced similar growth.',
			'A light meter showed that pale paper reflected more light toward the seedlings than the bare tray surface did.',
			'Seedlings from the same batch grew taller under brighter lamps when all trays were kept at one temperature.',
			'After changing the trays’ positions each day to equalize temperatures, the team still observed taller seedlings in lined trays.'
		],
		explanation: 'The follow-up separates temperature from lining. Growth follows temperature and the lining advantage disappears when temperatures match.'
	},
	{
		id: 'river-murals', difficulty: 3,
		passage: 'An essayist describes a riverside mural that residents repaint after each flood. Most of the scene is restored from photographs, but the artists paint a narrow line at the latest high-water mark and leave every earlier flood line visible. The essayist argues that the mural acts as a record even though it is repeatedly repainted.',
		stem: 'Which detail most directly supports the essayist’s argument?',
		choices: [
			'The accumulating flood lines preserve the heights reached during different floods.',
			'The artists use photographs to restore most of the scene.',
			'The residents repaint the mural themselves each time.',
			'The mural occupies a wall beside the river.'
		],
		explanation: 'Retaining earlier marks while adding new ones preserves a record of multiple floods.'
	},
	{
		id: 'market-signs', difficulty: 5,
		passage: 'An urban historian argues that enamel shop signs caught on across a region because traveling sign painters demonstrated the technique. Her examples all come from towns on the same rail line. A second historian suggests that the shops on the route instead bought most of their signs from a single mail-order supplier.',
		stem: 'Which finding would best distinguish between the two explanations for the signs in the rail towns?',
		choices: [
			'Receipts from early adopters identify whether the shops paid visiting painters or placed orders with the supplier.',
			'The oldest surviving signs in the rail towns share several features with one another.',
			'Rail towns preserved more enamel signs than towns served by roads alone.',
			'The period when the signs appeared coincides with increases in both mail service and passenger travel.'
		],
		explanation: 'Receipts can identify which source actually provided signs to the shops. Similar designs and the timing of rail expansion can fit either account.'
	},
	{
		id: 'evening-paper', difficulty: 4,
		passage: 'A researcher claims that a small evening newspaper broadened its intended audience after a printing cooperative bought it. She notes that the paper had mainly devoted its early issues to municipal notices and shipping schedules. Her claim concerns editorial choices, irrespective of how many copies were sold.',
		stem: 'Which finding would most directly support the researcher’s claim?',
		choices: [
			'After the purchase, editors added regular columns on school events, tenant concerns, and neighborhood performances while retaining the older sections.',
			'After the purchase, the cooperative used faster presses and shipped more copies to the paper’s existing vendors.',
			'Readers in several neighborhoods shared copies of the paper before the purchase.',
			'The paper’s municipal notices occupied more space after the city updated its licensing rules.'
		],
		explanation: 'New recurring coverage aimed at several groups directly shows a broader editorial focus. Distribution figures measure reach.'
	},
	{
		id: 'crossing-bells', difficulty: 2,
		passage: 'In a novel, Reina is preparing to leave the island where she grew up. A critic argues that Reina has already begun to think of the ordinary sounds of the island as things worth remembering.',
		stem: 'Which quotation from the novel most clearly supports the critic’s claim?',
		choices: [
			'“At six the ferry bell rang, and Reina stopped packing so she could listen to it fade over the roofs.”',
			'“Reina folded her ticket into a square small enough to tuck inside her glove.”',
			'“A vendor called from the pier, and two children hurried past her toward the stall.”',
			'“By nightfall the harbor was quiet, and the tide had covered the lowest step.”'
		],
		explanation: 'Reina deliberately interrupts her packing to attend to a familiar sound. The vendor’s call is described without a response from her.'
	},
	{
		id: 'translated-maps', difficulty: 5,
		passage: 'An archivist observes that a series of translated trail guides retains several older place names that were absent from official maps by the time of publication. The archivist proposes that the translator consulted local guides directly. A colleague counters that the translator could simply have copied the names from an earlier printed guide.',
		stem: 'Which finding would best support the archivist’s explanation over the colleague’s?',
		choices: [
			'The translator’s dated field notebook attributes the names to named guides at specific stops, and several of the names are missing from earlier printed guides.',
			'The translator owned an earlier guide that spells most of the older names the same way.',
			'Reviewers praised the published translations for retaining place names missing from official maps.',
			'One library’s copy of the translation has handwritten notes supplied by a reader who walked the trails.'
		],
		explanation: 'The notebook documents direct conversations, including names unlikely to have come from the earlier printed sources examined.'
	},
	{
		id: 'street-temperatures', difficulty: 5,
		passage: 'Planners measured street-surface temperatures on clear days. They claim that, within each paving material, the difference between sunny and shaded locations was larger in the afternoon than in the morning.',
		stem: 'Which comparison best supports the planners’ claim?',
		figure: {
			kind: 'table', title: 'Mean street-surface temperature (°C)', rowHeading: 'Time and light',
			columns: ['Brick', 'Concrete'], rows: [
				['Morning sun', 25, 24], ['Morning shade', 22, 22], ['Afternoon sun', 39, 37], ['Afternoon shade', 30, 30]
			]
		},
		choices: [
			['The sunny–shaded gaps rose from 3°C to 9°C for brick and from 2°C to 7°C for concrete.', v =>
				v(0) - v(1) === 3 && v(2) - v(3) === 9 && v(0, 1) - v(1, 1) === 2 && v(2, 1) - v(3, 1) === 7],
			['For both materials, the morning sunny–shaded gap was larger than the afternoon gap.', v =>
				v(0) - v(1) > v(2) - v(3) && v(0, 1) - v(1, 1) > v(2, 1) - v(3, 1)],
			['The afternoon sunny–shaded gaps were 7°C for brick and 9°C for concrete.', v =>
				v(2) - v(3) === 7 && v(2, 1) - v(3, 1) === 9],
			['Concrete was warmer in morning shade than in morning sun.', v => v(1, 1) > v(0, 1)]
		],
		explanation: 'Subtract shade from sun within each time and material. The gap grows from 3 to 9 for brick and from 2 to 7 for concrete.'
	},
	{
		id: 'tide-pool-film', difficulty: 3,
		passage: 'A field team recorded how many crab burrows were occupied in pools at three sites. Each site was observed at two stages of the tide. A student claims that the same site had the highest count at both stages.',
		stem: 'Which finding best supports the student’s claim?',
		figure: {
			kind: 'table', title: 'Occupied crab burrows by tide stage', rowHeading: 'Site',
			columns: ['Ebb tide', 'Flood tide'], rows: [['North', 16, 11], ['East', 23, 18], ['South', 15, 17]]
		},
		choices: [
			['East had the highest count at ebb tide and at flood tide.', v => v(1) > Math.max(v(0), v(2)) && v(1, 1) > Math.max(v(0, 1), v(2, 1))],
			['South had the highest count at flood tide.', v => v(2, 1) > Math.max(v(0, 1), v(1, 1))],
			['North and East tied for the highest count at ebb tide.', v => v(0) === v(1) && v(0) > v(2)],
			['North had more occupied burrows at flood tide than at ebb tide.', v => v(0, 1) > v(0)]
		],
		explanation: 'Compare down each column. East leads with 23 burrows at ebb tide and 18 at flood tide.'
	},
	{
		id: 'oral-history-index', difficulty: 4,
		passage: 'Archivists used either paragraph summaries or keyword lists to index recordings. They counted how many of 40 searches were successful for each method in each topic. An archivist claims that summaries worked best for the first two topics, while keyword lists worked best for the last topic.',
		stem: 'Which choice cites the pattern that supports the archivist’s claim?',
		figure: {
			kind: 'table', title: 'Successful searches out of 40', rowHeading: 'Recording topic',
			columns: ['Summaries', 'Keyword lists'], rows: [['Work', 31, 24], ['School', 28, 26], ['Food', 22, 29]]
		},
		choices: [
			['Summaries led for Work and School, while keyword lists led for Food.', v => v(0) > v(0, 1) && v(1) > v(1, 1) && v(2) < v(2, 1)],
			['Summaries led for all three topics.', v => v(0) > v(0, 1) && v(1) > v(1, 1) && v(2) > v(2, 1)],
			['The methods were equally successful for School.', v => v(1) === v(1, 1)],
			['Keyword lists led for Work and Food, while summaries led for School.', v => v(0) < v(0, 1) && v(1) > v(1, 1) && v(2) < v(2, 1)]
		],
		explanation: 'Compare the methods within each topic. Summaries lead 31 to 24 and 28 to 26 before trailing 22 to 29.'
	},
	{
		id: 'binding-trials', difficulty: 4,
		passage: 'A book conservator compared three repaired bindings after 500 openings each. She sought a repair with fewer than 5 detached pages and at least 80 percent of the original spine material retained.',
		stem: 'Which conclusion about the binding trials is supported by the table?',
		figure: {
			kind: 'table', title: 'Results of three binding repairs', rowHeading: 'Repair',
			columns: ['Detached pages', 'Spine retained (%)'], rows: [['Linen hinge', 3, 85], ['Paper hinge', 5, 91], ['Cloth strip', 2, 74]]
		},
		choices: [
			['Only the linen hinge met both requirements.', v => v(0) < 5 && v(0, 1) >= 80 && v(1) >= 5 && v(2, 1) < 80],
			['The paper hinge and linen hinge both met both requirements.', v => v(1) < 5 && v(1, 1) >= 80 && v(0) < 5 && v(0, 1) >= 80],
			['The cloth strip met both requirements.', v => v(2) < 5 && v(2, 1) >= 80],
			['No repair retained at least 80 percent of the original spine.', v => Math.max(v(0, 1), v(1, 1), v(2, 1)) < 80]
		],
		explanation: 'The linen hinge satisfies both limits. Five is outside the strict page limit, and the cloth strip falls below the retention threshold.'
	},
	{
		id: 'pottery-deposits', difficulty: 5,
		passage: 'Archaeologists compared the depths of pottery fragments in two trenches. One researcher proposed that in both trenches, the deepest layer contained more fragments than the two shallower layers combined.',
		stem: 'Which choice accurately describes how the data bear on that proposal?',
		figure: {
			kind: 'table', title: 'Pottery fragments found by depth', rowHeading: 'Depth (cm)',
			columns: ['Trench A', 'Trench B'], rows: [['0–19', 7, 12], ['20–39', 11, 8], ['40–59', 24, 19]]
		},
		choices: [
			['The deepest layer exceeded the combined shallower count in Trench A, but fell short of it in Trench B.', v =>
				v(2) > v(0) + v(1) && v(2, 1) < v(0, 1) + v(1, 1)],
			['The deepest layer exceeded the combined shallower count in both trenches.', v => v(2) > v(0) + v(1) && v(2, 1) > v(0, 1) + v(1, 1)],
			['The deepest layer matched the combined shallower count in Trench A.', v => v(2) === v(0) + v(1)],
			['The 20–39 cm layer produced more fragments than the deepest layer in Trench B.', v => v(1, 1) > v(2, 1)]
		],
		explanation: 'Trench A has 24 deep fragments versus 18 shallower ones. Trench B has 19 deep fragments versus 20 shallower ones.'
	},
	{
		id: 'roof-runoff', difficulty: 3,
		passage: 'Engineers collected runoff from two small roof models after applying the same amount of water. A student says the planted model released less water during the first half hour and more during the last half hour than the gravel model.',
		stem: 'Which choice describes the data that support the student’s statement?',
		figure: {
			kind: 'table', title: 'Collected runoff by time interval (liters)', rowHeading: 'Minutes elapsed',
			columns: ['Planted', 'Gravel'], rows: [['0–30', 12, 22], ['30–60', 9, 10], ['60–90', 7, 3]]
		},
		choices: [
			['The planted model released 12 liters versus 22 initially and 7 liters versus 3 in the last interval.', v =>
				v(0) === 12 && v(0, 1) === 22 && v(2) === 7 && v(2, 1) === 3],
			['The planted model released more than the gravel model in all three intervals.', v => v(0) > v(0, 1) && v(1) > v(1, 1) && v(2) > v(2, 1)],
			['The gravel model released 3 liters in the first interval and 22 in the last.', v => v(0, 1) === 3 && v(2, 1) === 22],
			['The models released the same amount in the last interval.', v => v(2) === v(2, 1)]
		],
		explanation: 'The comparison reverses. The planted model trails 12 to 22 in the first interval and leads 7 to 3 in the last.'
	},
	{
		id: 'sound-panels', difficulty: 2,
		passage: 'A small theater tested panels made from three materials and a wall with no panel. During each test the theater played the same sound and measured how long it took to fade. A director says that felt produced the shortest fade time, including when compared with the uncovered wall.',
		stem: 'Which choice cites the chart data that support the director’s statement?',
		figure: {
			kind: 'bar', maximum: 2, title: 'Time for sound to fade', rowHeading: 'Wall treatment',
			columns: ['Seconds'], rows: [['No panel', 1.6], ['Cork', 1.1], ['Felt', 0.7], ['Plywood', 1.3]]
		},
		choices: [
			['Felt took 0.7 seconds, less time than all three other treatments.', v => v(2) === 0.7 && v(2) < Math.min(v(0), v(1), v(3))],
			['Felt and plywood both took 0.7 seconds.', v => v(2) === 0.7 && v(3) === 0.7],
			['Cork took less time than felt.', v => v(1) < v(2)],
			['The uncovered wall took less time than all the treatments with panels.', v => v(0) < Math.min(v(1), v(2), v(3))]
		],
		explanation: 'The felt bar is shortest at 0.7 seconds. Each other value is at least 1.1 seconds.'
	},
	{
		id: 'library-lockers', difficulty: 4,
		passage: 'A library counted the share of requested items collected after closing at three trial lockers. The coordinator reports that Hill had the greatest increase in this share from March to May, even though it still trailed Center in May.',
		stem: 'Which comparison supports the coordinator’s report?',
		figure: {
			kind: 'bar', maximum: 100, title: 'Share collected after closing (%)', rowHeading: 'Locker',
			columns: ['March', 'May'], rows: [['Center', 55, 59], ['Hill', 31, 52], ['Park', 40, 53]]
		},
		choices: [
			['Hill gained 21 percentage points, more than the other sites, and finished below Center’s 59 percent.', v =>
				v(1, 1) - v(1) === 21 && v(1, 1) - v(1) > Math.max(v(0, 1) - v(0), v(2, 1) - v(2)) && v(1, 1) < v(0, 1) && v(0, 1) === 59],
			['Hill finished with the highest share in May.', v => v(1, 1) > Math.max(v(0, 1), v(2, 1))],
			['Center gained 21 percentage points between March and May.', v => v(0, 1) - v(0) === 21],
			['Park’s share dropped from March to May.', v => v(2, 1) < v(2)]
		],
		explanation: 'Hill rose from 31 to 52, a 21-point increase. Center rose 4 points and Park rose 13, yet Center still ended at 59.'
	},
	{
		id: 'bus-queue', difficulty: 3,
		passage: 'A transit team moved a stop from the corner to the middle of the block. The team compared median wait times in three periods before and after the move. The team reports that waits shortened during both rush hours, but lengthened at midday.',
		stem: 'Which choice accurately describes the chart data that support the report?',
		figure: {
			kind: 'bar', maximum: 12, title: 'Median bus wait (minutes)', rowHeading: 'Period',
			columns: ['Before', 'After'], rows: [['Morning rush', 9, 7], ['Midday', 6, 8], ['Evening rush', 11, 6]]
		},
		choices: [
			['Waits fell from 9 to 7 and from 11 to 6 during the rush hours, but rose from 6 to 8 at midday.', v =>
				v(0) === 9 && v(0, 1) === 7 && v(2) === 11 && v(2, 1) === 6 && v(1) === 6 && v(1, 1) === 8],
			['Waits shortened in every period after the move.', v => v(0, 1) < v(0) && v(1, 1) < v(1) && v(2, 1) < v(2)],
			['Midday waits shortened by 2 minutes.', v => v(1) - v(1, 1) === 2],
			['Evening-rush waits were longer after the move.', v => v(2, 1) > v(2)]
		],
		explanation: 'Compare each pair in the order Before, After. Both rush-hour numbers drop and the midday number rises.'
	},
	{
		id: 'leaf-litter', difficulty: 5,
		passage: 'Ecologists measured leaf-litter cover in sample plots in three sections of a park. They tested the expectation that every section would gain cover over the winter. A student argues that the overall pattern includes an exception.',
		stem: 'Which comparison most directly supports the student’s argument?',
		figure: {
			kind: 'bar', maximum: 100, title: 'Ground covered by leaf litter (%)', rowHeading: 'Section',
			columns: ['November', 'February'], rows: [['Meadow', 18, 30], ['Ridge', 36, 31], ['Grove', 49, 62]]
		},
		choices: [
			['Cover on the ridge decreased from 36 percent to 31 percent, while cover in the other sections increased.', v =>
				v(1) === 36 && v(1, 1) === 31 && v(0, 1) > v(0) && v(2, 1) > v(2)],
			['Cover in the grove decreased, while cover in the meadow increased.', v => v(2, 1) < v(2) && v(0, 1) > v(0)],
			['Cover on the ridge was the same in both months.', v => v(1, 1) === v(1)],
			['Cover in the meadow and on the ridge both increased by 12 percentage points.', v => v(0, 1) - v(0) === 12 && v(1, 1) - v(1) === 12]
		],
		explanation: 'The ridge is the exception because its February bar is shorter than its November bar. Both the meadow and the grove gained cover.'
	},
	{
		id: 'archive-prints', difficulty: 4,
		passage: 'Archivists estimated production dates for landscape and portrait prints. They propose that the count of landscape prints was at least twice the count of portraits in exactly one of the date ranges.',
		stem: 'Which comparison supports the archivists’ proposal?',
		figure: {
			kind: 'bar', maximum: 30, title: 'Prints in an archive by estimated date', rowHeading: 'Date range',
			columns: ['Landscape', 'Portrait'], rows: [['1880–1889', 14, 9], ['1890–1899', 20, 10], ['1900–1909', 24, 13]]
		},
		choices: [
			['Only in 1890–1899 was the landscape count at least double the portrait count.', v =>
				v(0) < 2 * v(0, 1) && v(1) >= 2 * v(1, 1) && v(2) < 2 * v(2, 1)],
			['The landscape count was at least double the portrait count in the earliest and latest ranges.', v => v(0) >= 2 * v(0, 1) && v(2) >= 2 * v(2, 1)],
			['In 1900–1909, the number of portraits was exactly half the number of landscapes.', v => v(2) === 2 * v(2, 1)],
			['No date range had at least twice as many landscapes as portraits.', v => v(0) < 2 * v(0, 1) && v(1) < 2 * v(1, 1) && v(2) < 2 * v(2, 1)]
		],
		explanation: 'Twenty is twice ten. The other landscape counts, 14 and 24, fall below twice their portrait counts, 18 and 26.'
	},
	{
		id: 'water-jars', difficulty: 3,
		passage: 'An exhibit demonstrates how porous clay jars can cool water. Staff tested four jar coverings, starting each jar at the same temperature. One presenter claims that using a wet wrap cooled the water more than any other treatment.',
		stem: 'Which result best supports the presenter’s claim?',
		figure: {
			kind: 'bar', maximum: 8, title: 'Water temperature decrease after 30 minutes', rowHeading: 'Covering',
			columns: ['Decrease (°C)'], rows: [['None', 3], ['Loose cloth', 4], ['Wet wrap', 7], ['Foil', 2]]
		},
		choices: [
			['The wet wrap produced a 7°C decrease, larger than the decrease with any other treatment.', v =>
				v(2) === 7 && v(2) > Math.max(v(0), v(1), v(3))],
			['The loose cloth and the wet wrap produced equal decreases.', v => v(1) === v(2)],
			['The foil produced a greater decrease than the wet wrap.', v => v(3) > v(2)],
			['The uncovered jar produced the greatest decrease.', v => v(0) > Math.max(v(1), v(2), v(3))]
		],
		explanation: 'The values are decreases, so the greatest value means the most cooling. Seven degrees is greater than the other decreases of 3, 4, and 2.'
	}
];

export function validateEvidenceBank(exercises = evidenceExercises) {
	const ids = new Set<string>();
	const passages = new Set<string>();
	for (const exercise of exercises) {
		const { id, passage, stem, explanation, figure } = exercise;
		const fail = (reason: string): never => { throw new Error(`SAT evidence ${id}: ${reason}`); };
		if (!/^[a-z]+(?:-[a-z]+)*$/.test(id) || ids.has(id)) fail('invalid or duplicate ID');
		if (!passage.trim() || passages.has(passage.trim()) || !stem.trim() || !explanation.trim()) {
			fail('missing or repeated question text');
		}
		ids.add(id);
		passages.add(passage.trim());

		const choices = figure ? exercise.choices.map(([text]) => text) : exercise.choices;
		const normalized = choices.map(text => text.trim().toLowerCase());
		if (normalized.length !== 4 || normalized.includes('') || new Set(normalized).size !== 4) {
			fail('expected four distinct nonempty choices');
		}
		if (!figure) continue;

		const { title, kind, rowHeading, columns, rows } = figure;
		if (!title.trim() || !rowHeading.trim() || !columns.length || rows.length < 2 ||
			columns.some(label => !label.trim()) || new Set(columns).size !== columns.length ||
			new Set(rows.map(([label]) => label)).size !== rows.length || rows.some(([label, ...values]) =>
				!label.trim() || values.length !== columns.length || values.some(n => !Number.isFinite(n)))) {
			fail('invalid figure labels or values');
		}
		if (kind === 'bar' && (!Number.isFinite(figure.maximum) || figure.maximum <= 0 ||
			rows.some(([, ...values]) => values.some(n => n < 0 || n > figure.maximum)))) {
			fail('bar value falls outside the chart scale');
		}
		const value: Value = (row, column = 0) => {
			const cell = rows[row]?.[column + 1];
			return typeof cell === 'number' ? cell : fail('claim references a missing cell');
		};
		for (const [index, [, supported]] of exercise.choices.entries()) {
			if (supported(value) !== (index === 0)) fail(`figure contradicts the key for choice ${index + 1}`);
		}
	}
}
