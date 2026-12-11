type Exercise = readonly [passage: string, answer: string, distractors: readonly [string, string, string], explanation: string];

interface ExerciseGroup {
	skill: string;
	stem: string;
	technique: string;
	difficulty?: number;
	exercises: readonly Exercise[];
}

export const satReadingGroups: readonly ExerciseGroup[] = [
	{
		skill: 'central-ideas', stem: 'Which choice best states the main idea of the text?', technique: 'anchor-the-claim',
		exercises: [
			['A ceramics studio used to discard clay left over from classes. After installing a settling tank, it began collecting scraps and recovering usable clay. Six months later it was buying less new clay even though class sizes had grown.',
				'Recovering scraps let the studio use less new clay while serving more students.',
				['The studio reduced class sizes to conserve clay.', 'The settling tank made every class shorter.', 'The studio stopped buying new clay entirely.'],
				'The text connects recovering scraps to lower purchases, with growing classes as a contrast.'],
			['A botany team planted the same wildflowers on two roofs. One roof had a steady supply of water, while the other dried out in the afternoon. Both roofs attracted bees, but the wetter roof drew more species over the season.',
				'Both roofs attracted bees, and the wetter roof attracted a wider variety.',
				['Wildflowers only attract bees when planted at ground level.', 'The dry roof drew the greatest variety of bees.', 'The team identified which flowers each individual bee preferred.'],
				'Keep both outcomes in the summary. Bees visited both roofs, and diversity was higher on the wetter one.'],
			['The original harbor map marked shoals with symbols that its makers expected all sailors to know. A modern exhibit puts short definitions beside the symbols so that visitors can understand the map without a separate reference book.',
				'The exhibit adds definitions to make an older map more accessible to visitors.',
				['The exhibit corrects the original locations of the shoals.', 'The modern map introduces new symbols for sailors to memorize.', 'Sailors used the original map as a reference book.'],
				'The change is how the symbols are explained. The text makes no claim about errors in the map.'],
			['A theater offered the same performance twice, once with assigned seats and once with open seating. Patrons entered more quickly with assigned seats, but their satisfaction ratings afterward were similar in both sessions.',
				'Assigned seating sped up entry, while satisfaction was similar under both seating systems.',
				['Open seating improved ratings at the cost of longer waits.', 'Assigned seating helped because it shortened the performance.', 'The two performances differed in both content and seating policy.'],
				'Separate the measure that changed, entry time, from the measure that stayed similar, satisfaction.']
		]
	},
	{
		skill: 'inferences', stem: 'Which choice is most strongly supported by the text?', technique: 'anchor-the-claim',
		exercises: [
			['An orchard placed covered feeders at its eastern and western ends. After a storm knocked over the western cover, the team found fewer visits there. Visits at the eastern feeder followed their usual pattern.',
				'The storm was followed by a change at the western feeder that did not also appear at the eastern feeder.',
				['The storm reduced visits equally at both feeders.', 'All birds preferred feeding outdoors before the storm.', 'The orchard installed both feeders after the storm.'],
				'The two locations provide a comparison. Only the western feeder departed from its usual pattern.'],
			['For three summers, a museum sent repair staff to the same village school. This year the school bought its own equipment, but the museum still sent a trainer. The trainer taught pupils how to identify and document damage.',
				'The museum’s support shifted toward teaching when the school acquired equipment.',
				['The museum stopped supporting the school.', 'The trainer brought the only repair equipment in the village.', 'Pupils had already completed all the repairs before the trainer arrived.'],
				'The museum still contributed staff time, but the role described this year was instruction.'],
			['A ferry operator released a schedule with more evening departures. The total number of daily sailings remained unchanged. Some midday departures were absent from the new schedule.',
				'The updated schedule redistributes some service toward the evening.',
				['The updated schedule adds more sailings overall.', 'All midday sailings were removed.', 'The evening ferries follow a different route.'],
				'The daily total is fixed. More evening departures can therefore reflect a change in when service runs.'],
			['The first print run of a field guide sold slowly in local shops. A second run included a foldout index, but it was also sold at park entrances for the first time. The second run sold out.',
				'The sales figures do not isolate whether the index or the new sales locations contributed to the increase.',
				['The index alone must explain the increase.', 'Local shops sold out before the park stands opened.', 'The second run was less useful than the first.'],
				'Two things changed at once. The outcome cannot isolate the effect of either change.']
		]
	},
	{
		skill: 'text-purpose', stem: 'What is the main function of the final sentence?', technique: 'name-the-text-job',
		exercises: [
			['The archivist expected newer recordings to occupy more storage because they sounded clearer. She found that some older recordings were larger files instead. They had been preserved without compression, using a format designed to retain every recorded sample.',
				'It explains the unexpected size of some older recordings.',
				['It claims that newer recordings sound worse.', 'It gives instructions for compressing a file.', 'It introduces a second archivist with a different theory.'],
				'The final sentence gives the reason the older files could be larger. It resolves the apparent surprise.'],
			['A coastal survey counted mussels on rock and concrete surfaces. The initial counts looked higher on concrete. Because the concrete surfaces were larger, the researchers also compared the counts per square meter.',
				'It describes an extra comparison that accounts for a difference between the surfaces.',
				['It reports that rock had the highest raw count.', 'It recommends replacing all rock surfaces.', 'It establishes how the mussels first reached the coast.'],
				'Dividing by area makes the comparison more useful when the two surfaces differ in size.'],
			['An article on household insulation begins by discussing new buildings and modern materials. It then describes a family that made an old attic warmer by restoring damaged window seals. The example shows that useful improvements can also come from repairing what is already there.',
				'It connects a specific example to a broader point about improving buildings.',
				['It rejects the use of insulation in new buildings.', 'It lists every repair made by the family.', 'It compares the price of two modern materials.'],
				'The last sentence tells the reader why the family’s experience is relevant to the article’s wider point.'],
			['A librarian recorded the most common requests at the reference desk for one month. Requests for local maps topped the list. The counts cover only visitors who asked at the desk, so they may differ from searches on the library website.',
				'It limits how broadly the reported counts can be interpreted.',
				['It shows that online visitors requested more local maps.', 'It explains where the library bought the maps.', 'It changes the period studied from a month to a year.'],
				'The sentence identifies who was included in the counts and cautions against extending them to another group.']
		]
	},
	{
		skill: 'cross-text-connections', stem: 'How are the two texts related?', technique: 'name-the-text-job',
		exercises: [
			['Text 1: A lesson conducted outdoors often gives students more space to make observations. Some teachers also report that outdoor discussion is easier with a small group.\nText 2: A school tried outdoor lessons with both small and large groups. Teachers found the small groups easier to manage, while the larger groups needed more structured tasks.',
				'Text 2 supports the small-group observation in Text 1 with an example.',
				['Text 2 argues that outdoor lessons should end.', 'Text 1 describes an experiment whose results Text 2 reverses.', 'Both texts claim group size has no effect on an outdoor lesson.'],
				'The texts reach a similar point about small groups, with Text 2 adding observations from one school.'],
			['Text 1: A town should plant trees along its main walking routes to provide shade when the streets are hottest.\nText 2: Street trees can cool walking routes, but the planting plan must allow enough room for roots and keep crossings visible.',
				'Text 2 agrees with the benefit in Text 1 and adds practical conditions.',
				['Text 2 denies that trees can provide cooling.', 'Text 1 lists conditions that Text 2 says are unnecessary.', 'Both texts discuss shade only on private property.'],
				'Text 2 accepts the cooling benefit and adds limits the plan should consider.'],
			['Text 1: One small trial found that handwritten reminders were more often remembered than typed reminders.\nText 2: In a later study, handwritten reminders were remembered more often only when the typed reminders were kept on another device.',
				'Text 2 qualifies the earlier finding by identifying a condition under which it held.',
				['Text 2 claims that handwriting failed in every case.', 'Text 1 reports the later study under a different name.', 'Both texts conclude that where a reminder is kept makes no difference.'],
				'Notice the phrase “only when.” The second study narrows the earlier claim without discarding it.'],
			['Text 1: A composer credits an early mentor for introducing her to local folk melodies.\nText 2: A historian notes that the composer had written down several folk melodies before meeting the mentor, although their later work expanded her collection.',
				'Text 2 offers evidence that complicates the account given in Text 1.',
				['Text 2 says the mentor never worked with the composer.', 'Text 1 argues the composer began as a historian.', 'Both texts date the composer’s first encounter with the melodies to the same meeting.'],
				'The historian places some of the composer’s contact with folk melodies before the meeting, while still recognizing the mentor’s role.']
		]
	},
	{
		skill: 'rhetorical-synthesis', stem: 'Which choice uses the notes to accomplish the stated goal?', technique: 'choose-notes-for-the-task',
		exercises: [
			['Goal: Emphasize a difference in how the samples were dried.\nNotes: Both samples started with a mass of 200 grams. The sample labeled A was dried in sunlight. The sample labeled B was dried in an oven. Both samples were weighed after two hours.',
				'Sample A was dried in sunlight, whereas sample B was dried in an oven.',
				['Both samples started with the same mass.', 'The researchers weighed both samples after two hours.', 'The samples were labeled A and B.'],
				'The goal asks about the drying methods. Only this answer directly contrasts the two methods.'],
			['Goal: Introduce the mural to someone unfamiliar with it.\nNotes: The mural is on the south wall of the Maren Library. It shows fish migrating through a river. Students painted it over a weekend. The wall had been painted white the week before.',
				'A student-painted mural on the Maren Library’s south wall depicts fish migrating through a river.',
				['The south wall had been painted white the week before.', 'The students worked for a weekend.', 'The fish shown in the mural appear on a wall at the library.'],
				'An introduction should identify what the mural depicts and give enough context for a new reader to locate it.'],
			['Goal: Highlight the project’s effect on water use.\nNotes: A greenhouse began collecting rainwater in April. It installed two tanks beside the roof. Its use of municipal water fell by 18 percent that summer. The tanks were painted green.',
				'After the greenhouse began collecting rainwater, its use of municipal water fell by 18 percent that summer.',
				['The tanks were green and stood next to the roof.', 'The greenhouse installed two tanks in April.', 'The tanks were installed at a greenhouse during the spring.'],
				'The measured decrease in municipal water use is the result the goal calls for.'],
			['Goal: Explain why the replacement bridge can serve larger vehicles.\nNotes: The old bridge had one narrow lane and a five-ton weight limit. The replacement has two wider lanes and a fifteen-ton weight limit. Both bridges cross the Greve River. The old bridge opened in 1962.',
				'The replacement’s wider lanes and fifteen-ton weight limit allow it to carry larger vehicles than the old bridge.',
				['Both bridges were built across the same river.', 'The old bridge opened in 1962 and had a single lane.', 'The replacement bridge crosses the Greve River in two lanes.'],
				'The wider lanes and higher load limit both explain the increased vehicle capacity.']
		]
	}
];

export const expertReadingGroups: readonly ExerciseGroup[] = [
	{
		skill: 'evidence-reasoning', stem: 'Which finding would most directly support the proposed explanation?', technique: 'anchor-the-claim', difficulty: 5,
		exercises: [
			['A study found that seedlings near a stone wall survived colder nights. The researchers propose that the stones absorbed warmth during the day and released it overnight. Other researchers suggest that the wall instead protected seedlings by blocking wind.',
				'On nights without wind, soil by sun-warmed stone was warmer than soil by stone that had been shaded all day.',
				['More seedlings grew by the wall after it was made taller.', 'The stone wall blocked more wind than a fence of the same height.', 'The seedlings nearest the wall came from the same packet of seeds.'],
				'The windless comparison separates the warmth mechanism from protection against wind.'],
			['An online catalogue began displaying a brief summary beneath each product name. Fewer shoppers then opened the full product pages. The team proposes that summaries answered shoppers’ basic questions, while a rival explanation is that shoppers found the redesigned lists harder to navigate.',
				'Shoppers with summaries opened fewer product pages but found requested product facts just as accurately as shoppers without summaries.',
				['Shoppers spent more time deciding whether they liked the new color scheme.', 'Some products had larger images after the page was redesigned.', 'The redesign was launched in the same month as the previous catalogue.'],
				'Stable accuracy while opening fewer pages supports the idea that the facts were available in the summary.'],
			['Observers saw more dragonflies at ponds where reeds had recently been removed. A biologist proposes that removing the reeds made existing dragonflies easier to count. Another explanation is that removal increased the number of dragonflies present.',
				'Ground observers recorded more dragonflies after removal, while cameras above the ponds recorded no change in their number.',
				['The reeds grew back more quickly in the warmest ponds.', 'The same removal technique was used at every pond.', 'Dragonfly counts also increased in the overhead recordings.'],
				'The disagreement between counting methods supports visibility as the cause of the increase in ground counts.'],
			['After a city installed new signs, reported sightings of bats at parks increased. Park managers argue that the signs taught people how to recognize bats rather than changing the size of the bat population.',
				'The increase was confined to visitor reports, while fixed acoustic monitors recorded similar bat activity before and after the signs appeared.',
				['Visitors who read the signs spent more time reading signs of other kinds.', 'The signs were easiest to see in parks with newer paths.', 'Acoustic monitors showed a matching increase in bat activity.'],
				'The fixed monitors give an independent measure. Stable readings support the explanation that people changed how they reported what they saw.']
		]
	},
	{
		skill: 'cross-text-analysis', stem: 'How would the author of Text 2 most likely respond to the claim in Text 1?', technique: 'name-the-text-job', difficulty: 5,
		exercises: [
			['Text 1: Diaries from three merchant families show that the city’s residents widely adopted a new way of recording household expenses by 1840.\nText 2: The merchant families exchanged account books and copied each other’s formats. Records showing how households outside their network tracked expenses are scarce.',
				'The diaries document adoption within a connected group, but their similarity gives limited evidence about adoption elsewhere in the city.',
				['Merchants were unable to share accounting formats by 1840.', 'The diaries show that no household outside the network kept records.', 'The claims about the three families are invalid because household expenses cannot be studied historically.'],
				'Text 2 accepts the pattern in the diaries and challenges the step from a connected group to the city as a whole.'],
			['Text 1: Automated irrigation was associated with lower water use in a trial, so installing it should reduce water use at farms regardless of their current watering practices.\nText 2: During the trial, the largest reductions came from farms that had previously watered every day. Farms that already checked soil moisture showed little change.',
				'The benefit likely depends on whether the new system replaces wasteful or already efficient practices.',
				['The trial shows the system never reduced water use.', 'The system should be used exclusively at farms that already check soil moisture.', 'The two groups must have started with the same watering routine.'],
				'The comparison in Text 2 suggests that the effect depends on what the system replaces.'],
			['Text 1: A restoration team used a nineteenth-century drawing to restore a hall’s original windows, assuming the drawing showed how the completed hall looked.\nText 2: The drawing was filed with construction proposals before work began. The oldest photograph of the completed hall shows panes that differ from the drawing.',
				'The drawing may show an intended design and should be weighed alongside evidence from the completed hall.',
				['The oldest photograph must show an early renovation.', 'The drawing cannot come from the nineteenth century.', 'An architect’s proposal is always more reliable than a photograph.'],
				'Text 2 distinguishes a proposal from a record of what was built, then provides a competing source.'],
			['Text 1: A reading group grew after an author visited. The organizer credits the visit for increasing interest in the group.\nText 2: Membership records show that attendance had begun to rise weeks before the visit, after a teacher started inviting students from several classes.',
				'The visit may have reinforced interest, though the earlier rise makes it hard to attribute the growth to the visit alone.',
				['The visit cannot have had any effect on interest.', 'The group had never invited students before the visit.', 'The membership records support the visit as the sole cause of growth.'],
				'The earlier change in attendance supplies an alternative explanation without proving the visit had no effect.']
		]
	},
	{
		skill: 'rhetorical-revision', stem: 'Which choice uses the notes to accomplish both parts of the stated goal?', technique: 'choose-notes-for-the-task', difficulty: 5,
		exercises: [
			['Goal: Contrast the performance of the two products and qualify what the comparison can establish.\nNotes: The trial used one machine. Filter A took 18 minutes to complete its run; filter B took 12 minutes. The trial used clean water only. The products were made by different manufacturers.',
				'Filter B finished sooner than filter A in the clean-water trial, but the trial does not show how they compare with other kinds of water.',
				['Two different manufacturers made the filters that completed the trial.', 'Although the trial used clean water, neither filter can work with other kinds of water.', 'The two filters finished at different times, proving that B is the faster filter in all circumstances.'],
				'Report the observed performance difference and limit the claim to the conditions that were tested.'],
			['Goal: Show what stayed the same across the two performances and identify a plausible reason attendance differed.\nNotes: Both shows began at 7 p.m. Both used the same cast and ticket price. Saturday attendance was higher. Heavy rain was reported on Friday. The theater is near a bus stop.',
				'The shows used the same cast and ticket price, and Friday’s heavy rain may have contributed to its lower attendance.',
				['The shows had different ticket prices and different weather.', 'Saturday attendance was higher because audiences preferred a different cast.', 'Since both shows began at 7 p.m., the rain must have caused the attendance difference.'],
				'The answer names controlled similarities and treats rain as a possible explanation rather than a proven cause.'],
			['Goal: Describe the benefit observed in the trial and identify a group the trial did not cover.\nNotes: A planning app was tested with first-year students. Participants using it missed fewer deadlines. Results cover one term. No students from later years took part. The app sends reminders each week.',
				'First-year students using the app missed fewer deadlines during the trial, which did not include students from later years.',
				['The app sends weekly reminders to students in every year.', 'Students in later years missed fewer deadlines when using the app.', 'Over one term, the trial proved that the app would eliminate all missed deadlines across the university.'],
				'The answer gives the measured benefit and names the unrepresented population.'],
			['Goal: Explain why the two results differ without implying that the surveys contradict each other.\nNotes: One survey asked what residents planned to do. Fifty-six percent planned to bicycle at least once. A follow-up asked what residents actually did. Thirty-nine percent reported bicycling at least once. The questions covered the same week.',
				'The first survey measured intentions, while the follow-up measured reported behavior, so the two percentages describe different things.',
				['The follow-up corrected the first survey by identifying the true intentions of residents.', 'Since the surveys covered the same week, one percentage must be wrong.', 'The reported percentages were identical because both surveys asked about bicycles.'],
				'Intentions and reported actions are different measurements, even when the questions refer to the same period.']
		]
	}
];

export const ieltsGrammarGroup: ExerciseGroup = {
	skill: 'grammar', stem: 'Which choice completes the sentence in standard written English?', technique: 'check-the-clause',
	exercises: [
		['Although the bus was late, the travellers ___ the meeting before it began.', 'reached',
			['reach', 'will reach', 'have reach'], 'Both the delayed bus and the meeting are described in the past, so use reached.'],
		['The number of students who cycle to class ___ since last autumn.', 'has increased',
			['have increased', 'are increasing', 'have increase'], 'The subject is the singular number. Since last autumn connects the change to the present.'],
		['If the library extends its hours next month, more students ___ after class.', 'will be able to study',
			['would have studied', 'were able to study', 'had been able to study'], 'A possible future condition can take will in the result clause.'],
		['The report compares the two proposals by considering cost, safety, and how easily each ___ implemented.', 'can be',
			['can have', 'is being able to have', 'has been able'], 'An idea is implemented by someone, so use a modal followed by the passive form be implemented.'],
		['Neither the coach nor the players ___ available for yesterday’s interview.', 'were',
			['was', 'are', 'be'], 'Agreement follows the nearer subject, the plural players. Yesterday calls for the past tense.'],
		['The committee suggested ___ the survey before sending it to every household.', 'testing',
			['to test', 'test', 'tested'], 'Suggest can be followed directly by an -ing form.'],
		['The new footpath, ___ links the park to the library, opens on Monday.', 'which',
			['that', 'what', 'where'], 'The commas mark extra information about a thing. Which introduces this kind of relative clause.'],
		['By the time the technician arrived, the staff ___ the faulty printer.', 'had already unplugged',
			['have already unplugged', 'already unplugging', 'will already unplug'], 'Use the past perfect to place the earlier action before another time in the past.'],
		['Each of the three apartments has ___ own entrance.', 'its',
			['it’s', 'they’re', 'there'], 'Each apartment is singular, and the entrance belongs to it. The possessive spelling is its.'],
		['The researchers collected ___ information to check all three predictions.', 'enough',
			['many', 'several', 'a few'], 'Information is an uncountable noun, so enough works here. Many, several, and a few require countable plurals.'],
		['The museum stayed open ___ several visitors could finish the tour.', 'so that',
			['because of', 'in spite of', 'during'], 'So that introduces a clause that states a purpose. The other choices need a noun phrase here.'],
		['After the survey ___ tomorrow, the team will publish the results.', 'is completed',
			['will completes', 'is completing', 'will have complete'], 'Use a present-tense passive in this time clause about the future. The survey is the thing completed.'],
		['Completing the two courses ___ a requirement for the certificate.', 'is',
			['are', 'have', 'were'], 'The complete activity, completing the courses, is the singular subject.'],
		['The recycling service collects paper ___ plastic on Tuesdays.', 'as well as',
			['in order to', 'even though', 'since then'], 'As well as links two nouns when both materials are collected.'],
		['Mira put the wet umbrella beside the door ___ soaking the carpet.', 'to avoid',
			['avoids', 'avoided', 'to avoiding'], 'To avoid states the purpose of putting the umbrella there.'],
		['The less electricity the heater uses, the ___ the monthly bill will be.', 'lower',
			['lowest', 'low', 'most low'], 'The parallel comparison uses a comparative in both parts. Less is paired with lower.']
	]
};

export const ieltsVocabularyGroup: ExerciseGroup = {
	skill: 'academic-vocabulary', stem: 'Which choice is closest in meaning to the word in quotation marks?', technique: 'use-context-clues',
	exercises: [
		['The report identifies a “substantial” drop in delays, from forty a week to five.', 'large',
			['unexpected', 'temporary', 'gradual'], 'The figures show a large change. They do not tell us how quickly the change happened.'],
		['The author makes a “tentative” suggestion and says more evidence is needed before acting on it.', 'not final',
			['carefully illustrated', 'widely accepted', 'impossible to explain'], 'The need for more evidence shows the suggestion is provisional.'],
		['The survey committee found the plan “feasible” with the equipment and staff it already had.', 'possible to carry out',
			['hard to describe', 'popular with everyone', 'already complete'], 'The available equipment and staff make the plan possible.'],
		['The study “attributes” the delay to a shortage of trained staff.', 'explains as caused by',
			['compares with', 'protests against', 'counts separately from'], 'The sentence identifies the staff shortage as the reason for the delay.'],
		['The handbook gives an “explicit” instruction to switch off the machine before cleaning it.', 'stated clearly',
			['rarely followed', 'easy to ignore', 'given verbally'], 'The instruction specifies exactly what to do and when.'],
		['The trial was “replicated” at a second school with the same materials and procedures.', 'repeated',
			['canceled', 'made shorter', 'described in a report'], 'Using the same materials and procedures at another location means running the trial again.'],
		['The report describes a “gradual” shift in travel habits that took place over several years.', 'happening little by little',
			['happening all at once', 'limited to one person', 'difficult to measure'], 'The change took place over several years, which suggests it happened in steps.'],
		['The workshop schedule is “flexible” because groups can move their session to a different day.', 'able to be adjusted',
			['available only online', 'the same every week', 'shorter than expected'], 'Groups can change their session day, so the schedule can be adjusted.']
	]
};
