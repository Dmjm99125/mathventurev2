# MathVenture Topic TOS: Sequencing

> **Document status:** Draft for curriculum and assessment validation
> **Subject:** Numeracy / Mathematics
> **Grade:** Kindergarten
> **Topic:** Sequencing
> **Game count:** 9
> **School year:** 2025–2026

This topic-level Table of Specifications translates all nine Sequencing games
into observable learner evidence. It is aligned with the summary matrix in
[`../table-of-specifications.md`](../table-of-specifications.md). The
competency codes and official wording are drawn from the [DepEd K to 12
Kindergarten Curriculum Guide (May 2016)](https://www.deped.gov.ph/wp-content/uploads/2019/01/Kinder-CG_0.pdf),
with the game-level objectives identifying how each activity applies the
curriculum competency.

## Topic-level alignment

| Field | Draft specification |
|---|---|
| Curriculum domain | Sequencing, ordering, patterns, and logical progression |
| Working competency | Arrange numbers, symbols, objects, parts, routines, and repeating patterns in an intended order. |
| Suggested content | Number order, alphabetic order, size and length order, part-to-whole construction, repeating AB and ABC patterns, and familiar routine sequences. |
| Suggested performance standard | The learner arranges or completes a visual sequence and explains or demonstrates the ordering rule with age-appropriate support. |
| Proposed evidence type | Selected response, constructed sequence, and performance observation |
| Proposed cognitive coverage | Applying and Analyzing, with teacher observation of independence and explanation |
| Topic alignment status | Curriculum-aligned draft; ready for classroom pilot |

## Game evidence within the Sequencing TOS

The following entries document the evidence contributed by each game. They are
not separate TOS documents; the complete TOS for this lesson is this file.

### A. Arrange Numbers

| Field | Specification |
|---|---|
| Game ID | `sequencing:0` |
| Catalog title | Arrange Numbers |
| Component | `frontend/src/components/games/3-sequencing/ArrangeNumbers.tsx` |
| Competency code | `MKC-00-6` |
| Competency | Arrange three numbers from least to greatest/greatest to least |
| Curriculum application | The game applies the same ordering competency to five numerals instead of three. |
| Unpacked objective | Given numerals 1 to 5 in shuffled order, the learner selects and places each numeral from least to greatest. |
| Content | Numerals 1 to 5; ascending sequence |
| Learner action | Click, place, remove, and reorder numerals |
| Response type | Constructed sequence with selected visual elements |
| Difficulty | Beginner; five familiar numerals and one direction |
| Rounds/items | 1 sequence with 5 position opportunities |
| POI assignment | POI 13–14: number ordering evidence |
| Cognitive level | Applying |
| Evidence captured | Position accuracy, incorrect attempts, removals, independence, and completion |
| Scoring | Correct positions over 5; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | Independently completes at least 4 of 5 positions with no more than 1 teacher prompt |
| Feedback/intervention | Visual error message and removable placed numerals; teacher reinforces least-to-greatest language |
| Language/accessibility | English numerals and visual ordering; large high-contrast buttons; no reading required for the core task; Filipino oral scaffolding may be provided |
| Assessment role | Practice and formative evidence |
| Validation status | Curriculum-aligned; ready for classroom pilot |

### B. Alphabet Express

| Field | Specification |
|---|---|
| Game ID | `sequencing:1` |
| Catalog title | Alphabet Express |
| Component | `frontend/src/components/games/3-sequencing/ArrangeLetters.tsx` |
| Competency code | `LLKAK-Ih-3` |
| Competency | Identify the letters of the alphabet (mother tongue, orthography) |
| Curriculum application | The game applies letter identification through ordering familiar uppercase letter symbols alphabetically. |
| Unpacked objective | Given four consecutive letters in shuffled order, the learner places them in the correct alphabetic sequence. |
| Content | Uppercase English letters; contiguous groups of four from A to Z |
| Learner action | Click, place, remove, and reorder letters |
| Response type | Constructed sequence with selected visual elements |
| Difficulty | Beginner to developing; the letter group changes each round |
| Rounds/items | 1 randomized sequence with 4 position opportunities |
| POI assignment | Supporting Sequencing evidence; not separately weighted in the 20-item summary |
| Cognitive level | Applying |
| Evidence captured | Position accuracy, incorrect attempts, removals, independence, and completion |
| Scoring | Correct positions over 4; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | Independently completes at least 3 of 4 positions using familiar letter symbols |
| Feedback/intervention | Filipino error prompt identifies the expected next letter; teacher may ask the learner to say the sequence aloud |
| Language/accessibility | English letter symbols with Filipino feedback; large targets and visual slots; no sentence reading required |
| Assessment role | Practice and formative evidence |
| Validation status | Curriculum-aligned application; ready for classroom pilot |

### C. Size Sorter

| Field | Specification |
|---|---|
| Game ID | `sequencing:2` |
| Catalog title | Size Sorter |
| Component | `frontend/src/components/games/3-sequencing/SizeSorter.tsx` |
| Competency code | `MKSC-00-10` |
| Competency | Arrange objects one after another in a series/sequence according to a given attribute (size, length) and describe their relationship (big/bigger/biggest or long/longer/longest) |
| Unpacked objective | Given five differently sized colored circles and a displayed direction, the learner orders the circles according to size. |
| Content | Five relative sizes; ascending or descending order |
| Learner action | Observe, compare, click, place, remove, and reorder circles |
| Response type | Constructed sequence with visual objects |
| Difficulty | Developing; direction is randomized between small-to-big and big-to-small |
| Rounds/items | 1 randomized order with 5 position opportunities |
| POI assignment | POI 5: ordering objects by size |
| Cognitive level | Applying |
| Evidence captured | Position accuracy, incorrect attempts, direction followed, removals, and completion |
| Scoring | Correct positions over 5; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | Independently orders at least 4 of 5 objects and follows the displayed direction |
| Feedback/intervention | Visual error prompt; teacher asks which object is smaller or larger |
| Language/accessibility | English direction text with color and size cues; large touch-friendly targets; Filipino oral translation may be provided |
| Assessment role | Formative evidence for comparison and ordering |
| Validation status | Curriculum-aligned; ready for classroom pilot |

### D. Shortest to Longest

| Field | Specification |
|---|---|
| Game ID | `sequencing:3` |
| Catalog title | Shortest to Longest |
| Component | `frontend/src/components/games/3-sequencing/ShortestLongest.tsx` |
| Competency code | `MKSC-00-10` |
| Competency | Arrange objects one after another in a series/sequence according to a given attribute (size, length) and describe their relationship (big/bigger/biggest or long/longer/longest) |
| Unpacked objective | Given four caterpillar representations of different lengths, the learner places them from shortest to longest. |
| Content | Relative length; four visual lengths |
| Learner action | Compare, click, place, remove, and reorder caterpillars |
| Response type | Constructed sequence with visual objects |
| Difficulty | Beginner to developing; one direction and four differentiated lengths |
| Rounds/items | 1 sequence with 4 position opportunities |
| POI assignment | Supporting Sequencing evidence; not separately weighted in the 20-item summary |
| Cognitive level | Applying |
| Evidence captured | Position accuracy, incorrect attempts, removals, independence, and completion |
| Scoring | Correct positions over 4; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | Independently completes at least 3 of 4 placements and uses shortest/longest language with support |
| Feedback/intervention | Visual error prompt; teacher reinforces direct comparison and length vocabulary |
| Language/accessibility | English labels and visual caterpillars; large high-contrast objects; no calculation required |
| Assessment role | Formative evidence for length comparison |
| Validation status | Curriculum-aligned; ready for classroom pilot |

### E. Smallest to Biggest Cake

| Field | Specification |
|---|---|
| Game ID | `sequencing:4` |
| Catalog title | Smallest to Biggest Cake |
| Component | `frontend/src/components/games/3-sequencing/SmallestLargestCake.tsx` |
| Competency code | `MKSC-00-10` |
| Competency | Arrange objects one after another in a series/sequence according to a given attribute (size, length) and describe their relationship (big/bigger/biggest or long/longer/longest) |
| Unpacked objective | Given four cakes with increasing visual sizes, the learner builds an ordered row from the smallest cake to the biggest cake. |
| Content | Four relative cake sizes; smallest-to-biggest order |
| Learner action | Compare, click, place, remove, and reorder cakes |
| Response type | Constructed sequence with visual objects |
| Difficulty | Beginner; four objects and one fixed direction |
| Rounds/items | 1 sequence with 4 position opportunities |
| POI assignment | Supporting Sequencing evidence; not separately weighted in the 20-item summary |
| Cognitive level | Applying |
| Evidence captured | Position accuracy, incorrect attempts, removals, independence, and completion |
| Scoring | Correct positions over 4; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | Independently completes at least 3 of 4 placements and identifies the smallest and biggest objects |
| Feedback/intervention | Visual error prompt and progress display; teacher reinforces smallest, bigger, and biggest vocabulary |
| Language/accessibility | English labels with visual cakes; large high-contrast targets; no fine-motor drag requirement |
| Assessment role | Practice and formative evidence |
| Validation status | Curriculum-aligned; ready for classroom pilot |

### F. Surprise Sequencing

| Field | Specification |
|---|---|
| Game ID | `sequencing:5` |
| Catalog title | Surprise Sequencing |
| Component | `frontend/src/components/games/3-sequencing/SurpriseSequencing.tsx` |
| Competency code | `MKSC-00-9` |
| Competency | Identify sequence of events (before, after, first, next, last) |
| Curriculum application | The game applies sequence-order language to familiar visual sets of numbers, colors, animals, and fruit. |
| Unpacked objective | Given a visual guide and a randomized bank of numbers, colors, animals, or fruit, the learner completes five increasingly long sequences. |
| Content | Four sequence banks; levels of 3, 4, and 5 items; five levels total |
| Learner action | Infer the guide, select items, and construct each sequence |
| Response type | Constructed sequence with selected visual elements |
| Difficulty | Developing to advanced; bank, start position, and sequence length are randomized |
| Rounds/items | 5 levels with 19 total position opportunities: 3, 3, 4, 4, and 5 |
| POI assignment | Supporting Sequencing evidence; not separately weighted in the 20-item summary |
| Cognitive level | Analyzing |
| Evidence captured | Position accuracy, sequence rule used, incorrect attempts, independence, level completion, and persistence |
| Scoring | Correct positions over 19 possible positions; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | At least 80% correct positions across five levels with no more than two teacher prompts |
| Feedback/intervention | Visual error prompt, level progression, and score display; teacher asks the learner to name the rule |
| Language/accessibility | English visual guides and symbols; large targets; no sentence reading required for the sequence; Filipino oral scaffolding may be provided |
| Assessment role | Practice and formative evidence |
| Validation status | Curriculum-aligned application; ready for classroom pilot |

### G. Mega Animal & Vehicle Builder

| Field | Specification |
|---|---|
| Game ID | `sequencing:6` |
| Catalog title | Mega Animal & Vehicle Builder |
| Component | `frontend/src/components/games/3-sequencing/AnimalVehicleBuilder.tsx` |
| Competency code | `MKSC-00-9` |
| Competency | Identify sequence of events (before, after, first, next, last) |
| Curriculum application | The game applies sequence-order language to the ordered parts of a familiar animal or vehicle. |
| Unpacked objective | Given five randomly selected animal or vehicle puzzles, the learner places each visual piece in order to complete the whole object. |
| Content | Ten possible visual subjects; five selected puzzles per run; each puzzle has 3 to 6 pieces |
| Learner action | Observe a target, select pieces, and construct the whole from ordered parts |
| Response type | Performance or constructed sequence |
| Difficulty | Developing to advanced; piece count and subject change by run |
| Rounds/items | 5 puzzles with a variable total of 17 to 25 piece-position opportunities |
| POI assignment | Supporting Sequencing evidence; not separately weighted in the 20-item summary |
| Cognitive level | Analyzing |
| Evidence captured | Piece-position accuracy, incorrect attempts, puzzle completion, independence, and persistence |
| Scoring | Correct piece positions over selected puzzles; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | Completes at least 80% of piece positions independently across five puzzles |
| Feedback/intervention | Visual error prompt and completed merged image; teacher asks about the part-to-whole relationship |
| Language/accessibility | English labels and visual prompts; primarily nonverbal construction; large pieces and buttons; no drag required |
| Assessment role | Formative performance evidence |
| Validation status | Curriculum-aligned application; ready for classroom pilot |

### H. Pattern Academy

| Field | Specification |
|---|---|
| Game ID | `sequencing:7` |
| Catalog title | Pattern Academy |
| Component | `frontend/src/components/games/3-sequencing/PatternTrainAcademy.tsx` |
| Competency code | `MKSC-00-19` |
| Competency | Complete patterns |
| Unpacked objective | Given a six-carriage repeating pattern with one or two missing carriages, the learner selects the item that completes the train pattern. |
| Content | Ten levels; AB patterns in levels 1 to 5 and 9 to 10, ABC patterns in levels 6 to 8; 12 total missing-slot opportunities |
| Learner action | Inspect the train, infer the repeating rule, and fill each missing carriage |
| Response type | Selected response with constructed pattern completion |
| Difficulty | Beginner to advanced; one missing slot in levels 1 to 8 and two in hard levels 9 to 10 |
| Rounds/items | 10 levels with 12 missing-slot opportunities |
| POI assignment | POI 15–16: repeating-pattern completion evidence |
| Cognitive level | Analyzing |
| Evidence captured | Missing-slot accuracy, pattern rule recognition, incorrect attempts, level completion, and independence |
| Scoring | Correct missing slots over 12 possible slots; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | At least 10 of 12 missing slots correct with no more than two teacher prompts |
| Feedback/intervention | Visual error prompt and progressive difficulty; teacher asks the learner to state or demonstrate the repeating rule |
| Language/accessibility | English prompts with visual train patterns; large choice buttons; no reading required for the pattern; Filipino oral scaffolding may be provided |
| Assessment role | Formative evidence for pattern analysis |
| Validation status | Curriculum-aligned; ready for classroom pilot |

### I. Sandwich Maker

| Field | Specification |
|---|---|
| Game ID | `sequencing:8` |
| Catalog title | Sandwich Maker |
| Component | `frontend/src/components/games/3-sequencing/SandwichMaker.tsx` |
| Competency code | `MKSC-00-9` |
| Competency | Identify sequence of events (before, after, first, next, last) |
| Curriculum application | The game applies sequence-order language to the first, next, and last components of a familiar sandwich routine. |
| Unpacked objective | Given a visual recipe target, the learner selects the bread and fillings in the exact order shown to build three sandwiches of increasing length. |
| Content | Three levels with 3, 4, and 6 layers; bread plus randomly selected fillings |
| Learner action | Inspect the recipe, select ingredients, and construct the sandwich in order |
| Response type | Performance or constructed sequence |
| Difficulty | Developing to advanced; recipe length increases and fillings are randomized |
| Rounds/items | 3 levels with 13 total layer-position opportunities |
| POI assignment | Supporting Sequencing evidence; not separately weighted in the 20-item summary |
| Cognitive level | Applying |
| Evidence captured | Layer-position accuracy, incorrect attempts, recipe completion, independence, and persistence |
| Scoring | Correct layer positions over 13 possible positions; callback reports correct items and correct items plus wrong attempts |
| Mastery rule | At least 11 of 13 positions correct independently across all three recipes |
| Feedback/intervention | Visual error prompt and recipe check marks; teacher reinforces first, next, and last language |
| Language/accessibility | English labels and visual recipe sequence; large ingredient buttons; no drag or sentence reading required for the core task |
| Assessment role | Practice and formative performance evidence |
| Validation status | Curriculum-aligned application; ready for classroom pilot |

## Topic validation checklist

- Confirm that each game measures the stated learner behavior rather than only speed or game completion.
- Confirm that the curriculum application notes match the actual learner action in the game.
- Use the listed POIs for the summary TOS; supporting games remain unweighted practice/formative evidence.
- Record whether the learner completed each sequence independently or with prompts.
- Review the randomized games across multiple runs before using them for formal evidence.
- Separate practice/free-play results from classroom assessment evidence.
