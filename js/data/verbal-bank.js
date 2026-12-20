/* CORTEX — curated verbal question bank.
 * Tiers 1 (easy) … 5 (hard). Distractors are hand-written so every item
 * has exactly one defensible answer. Add entries freely — the generators
 * pick by tier and never repeat an item within a session. */
(function () {
  'use strict';
  const C = window.CORTEX;

  /* Analogies: [A, B, C, answer, [3 distractors], tier, explanation] */
  const analogies = [
    ['bird', 'sky', 'fish', 'water', ['tree', 'sand', 'mountain'], 1, 'A bird moves through the sky; a fish moves through water.'],
    ['puppy', 'dog', 'kitten', 'cat', ['mouse', 'milk', 'bird'], 1, 'A puppy grows into a dog; a kitten grows into a cat.'],
    ['pen', 'write', 'knife', 'cut', ['fork', 'sharp', 'kitchen'], 1, 'A pen is used to write; a knife is used to cut.'],
    ['eye', 'see', 'ear', 'hear', ['sound', 'head', 'nose'], 1, 'Eyes are for seeing; ears are for hearing.'],
    ['hot', 'cold', 'day', 'night', ['sun', 'warm', 'morning'], 1, 'Hot is the opposite of cold; day is the opposite of night.'],
    ['snail', 'slow', 'cheetah', 'fast', ['spotted', 'cat', 'loud'], 1, 'A snail is known for being slow; a cheetah for being fast.'],
    ['hand', 'glove', 'foot', 'sock', ['toe', 'leg', 'hat'], 1, 'A glove covers a hand; a sock covers a foot.'],
    ['dog', 'bark', 'cat', 'meow', ['roar', 'tail', 'milk'], 1, 'A dog barks; a cat meows.'],
    ['bee', 'hive', 'bird', 'nest', ['feather', 'worm', 'song'], 1, 'A bee lives in a hive; a bird lives in a nest.'],
    ['book', 'read', 'song', 'sing', ['music', 'radio', 'loud'], 1, 'You read a book; you sing a song.'],
    ['doctor', 'hospital', 'teacher', 'school', ['student', 'lesson', 'desk'], 2, 'A doctor works in a hospital; a teacher works in a school.'],
    ['caterpillar', 'butterfly', 'tadpole', 'frog', ['pond', 'fish', 'egg'], 2, 'A caterpillar becomes a butterfly; a tadpole becomes a frog.'],
    ['ice', 'cold', 'fire', 'hot', ['smoke', 'red', 'wood'], 2, 'Ice is cold; fire is hot.'],
    ['sun', 'day', 'moon', 'night', ['star', 'sky', 'light'], 2, 'The sun is seen by day; the moon by night.'],
    ['hungry', 'eat', 'tired', 'sleep', ['yawn', 'bed', 'night'], 2, 'You eat when hungry; you sleep when tired.'],
    ['library', 'books', 'gallery', 'paintings', ['artists', 'tickets', 'walls'], 2, 'A library holds books; a gallery holds paintings.'],
    ['brick', 'wall', 'word', 'sentence', ['letter', 'book', 'voice'], 2, 'Bricks are combined to build a wall; words are combined to build a sentence.'],
    ['feather', 'bird', 'scale', 'fish', ['water', 'ocean', 'boat'], 2, 'Feathers cover a bird; scales cover a fish.'],
    ['carnivore', 'meat', 'herbivore', 'plants', ['insects', 'fish', 'blood'], 2, 'A carnivore eats meat; a herbivore eats plants.'],
    ['day', 'week', 'month', 'year', ['calendar', 'hour', 'date'], 2, 'Days make up a week; months make up a year.'],
    ['author', 'novel', 'composer', 'symphony', ['orchestra', 'piano', 'conductor'], 3, 'An author creates a novel; a composer creates a symphony.'],
    ['pilot', 'aircraft', 'captain', 'ship', ['crew', 'ocean', 'anchor'], 3, 'A pilot commands an aircraft; a captain commands a ship.'],
    ['thermometer', 'temperature', 'scale', 'weight', ['kitchen', 'metal', 'heavy'], 3, 'A thermometer measures temperature; a scale measures weight.'],
    ['whisper', 'shout', 'walk', 'sprint', ['stroll', 'path', 'legs'], 3, 'A shout is a much stronger whisper; a sprint is a much stronger walk.'],
    ['chapter', 'book', 'scene', 'play', ['actor', 'stage', 'curtain'], 3, 'A chapter is a section of a book; a scene is a section of a play.'],
    ['flock', 'sheep', 'pack', 'wolves', ['bees', 'cows', 'fish'], 3, 'A group of sheep is a flock; a group of wolves is a pack.'],
    ['famine', 'food', 'drought', 'water', ['heat', 'desert', 'crops'], 3, 'A famine is a lack of food; a drought is a lack of water.'],
    ['oasis', 'desert', 'island', 'ocean', ['sand', 'beach', 'palm'], 3, 'An oasis is an isolated spot in a desert; an island is an isolated spot in an ocean.'],
    ['metre', 'length', 'second', 'time', ['clock', 'speed', 'number'], 3, 'A metre is a unit of length; a second is a unit of time.'],
    ['hammer', 'nail', 'screwdriver', 'screw', ['wrench', 'wood', 'drill'], 3, 'A hammer drives a nail; a screwdriver drives a screw.'],
    ['cartographer', 'maps', 'lexicographer', 'dictionaries', ['poems', 'atlases', 'newspapers'], 4, 'A cartographer compiles maps; a lexicographer compiles dictionaries.'],
    ['ornithologist', 'birds', 'entomologist', 'insects', ['words', 'fossils', 'stars'], 4, 'An ornithologist studies birds; an entomologist studies insects.'],
    ['novice', 'expert', 'apprentice', 'master', ['student', 'tool', 'workshop'], 4, 'A novice develops into an expert; an apprentice develops into a master.'],
    ['archipelago', 'islands', 'constellation', 'stars', ['sky', 'telescope', 'moons'], 4, 'An archipelago is a group of islands; a constellation is a group of stars.'],
    ['clock', 'time', 'odometer', 'distance', ['speed', 'fuel', 'engine'], 4, 'A clock records time; an odometer records distance travelled.'],
    ['cub', 'bear', 'joey', 'kangaroo', ['rabbit', 'deer', 'horse'], 4, 'A cub is a young bear; a joey is a young kangaroo.'],
    ['miser', 'money', 'glutton', 'food', ['kitchen', 'weight', 'sleep'], 4, 'A miser craves money; a glutton craves food.'],
    ['loquacious', 'talkative', 'taciturn', 'reserved', ['angry', 'generous', 'curious'], 5, 'Loquacious means talkative; taciturn means reserved (the pairs are synonyms).'],
    ['benevolent', 'malevolent', 'candid', 'deceptive', ['honest', 'brief', 'curious'], 5, 'Benevolent is the opposite of malevolent; candid is the opposite of deceptive.'],
    ['ephemeral', 'permanent', 'scarce', 'abundant', ['rare', 'costly', 'hidden'], 5, 'Ephemeral is the opposite of permanent; scarce is the opposite of abundant.'],
    ['pugilist', 'boxing', 'equestrian', 'riding', ['swimming', 'fencing', 'archery'], 5, 'A pugilist practises boxing; an equestrian practises horse riding.'],
    ['ichthyology', 'fish', 'herpetology', 'reptiles', ['birds', 'insects', 'mammals'], 5, 'Ichthyology is the study of fish; herpetology is the study of reptiles and amphibians.'],
    ['sanguine', 'optimistic', 'lugubrious', 'mournful', ['cheerful', 'sluggish', 'wealthy'], 5, 'Sanguine means optimistic; lugubrious means mournful.'],
    ['obdurate', 'stubborn', 'placid', 'calm', ['stormy', 'brave', 'flat'], 5, 'Obdurate means stubborn; placid means calm.'],
    ['stanza', 'poem', 'movement', 'symphony', ['conductor', 'tempo', 'sonnet'], 5, 'A stanza is a section of a poem; a movement is a section of a symphony.'],
    ['anachronism', 'time', 'misnomer', 'name', ['place', 'error', 'rhyme'], 5, 'An anachronism is something placed in the wrong time; a misnomer is a wrong or misleading name.'],
  ];

  /* Opposites: [word, antonym, [3 distractors — often synonyms], tier] */
  const opposites = [
    ['hot', 'cold', ['warm', 'sunny', 'fire'], 1], ['happy', 'sad', ['glad', 'funny', 'calm'], 1],
    ['big', 'small', ['huge', 'round', 'heavy'], 1], ['fast', 'slow', ['quick', 'loud', 'early'], 1],
    ['open', 'closed', ['wide', 'empty', 'door'], 1], ['full', 'empty', ['heavy', 'packed', 'round'], 1],
    ['begin', 'end', ['start', 'middle', 'try'], 1], ['above', 'below', ['over', 'near', 'beside'], 1],
    ['win', 'lose', ['play', 'score', 'beat'], 1], ['early', 'late', ['soon', 'first', 'quick'], 1],
    ['ancient', 'modern', ['old', 'historic', 'tall'], 2], ['brave', 'cowardly', ['bold', 'strong', 'kind'], 2],
    ['generous', 'stingy', ['kind', 'wealthy', 'giving'], 2], ['rough', 'smooth', ['coarse', 'hard', 'bumpy'], 2],
    ['victory', 'defeat', ['triumph', 'battle', 'prize'], 2], ['expand', 'contract', ['grow', 'stretch', 'explode'], 2],
    ['noisy', 'quiet', ['loud', 'busy', 'crowded'], 2], ['rare', 'common', ['scarce', 'precious', 'odd'], 2],
    ['accept', 'refuse', ['take', 'agree', 'receive'], 2], ['ascend', 'descend', ['climb', 'rise', 'float'], 2],
    ['abundant', 'scarce', ['plentiful', 'wealthy', 'large'], 3], ['humble', 'arrogant', ['modest', 'poor', 'gentle'], 3],
    ['transparent', 'opaque', ['clear', 'glassy', 'thin'], 3], ['vague', 'precise', ['unclear', 'hazy', 'quiet'], 3],
    ['temporary', 'permanent', ['brief', 'short', 'fragile'], 3], ['optimist', 'pessimist', ['dreamer', 'believer', 'enthusiast'], 3],
    ['reveal', 'conceal', ['show', 'display', 'expose'], 3], ['praise', 'criticize', ['compliment', 'admire', 'applaud'], 3],
    ['artificial', 'natural', ['synthetic', 'fake', 'plastic'], 3], ['include', 'exclude', ['contain', 'involve', 'add'], 3],
    ['benevolent', 'malevolent', ['kind', 'charitable', 'wealthy'], 4], ['candid', 'evasive', ['frank', 'honest', 'sincere'], 4],
    ['frugal', 'extravagant', ['thrifty', 'careful', 'poor'], 4], ['diligent', 'negligent', ['careful', 'hardworking', 'busy'], 4],
    ['ephemeral', 'enduring', ['fleeting', 'brief', 'delicate'], 4], ['verbose', 'concise', ['wordy', 'loud', 'lengthy'], 4],
    ['amiable', 'hostile', ['friendly', 'pleasant', 'calm'], 4], ['zenith', 'nadir', ['peak', 'summit', 'apex'], 4],
    ['lucid', 'obscure', ['clear', 'bright', 'sane'], 4], ['augment', 'diminish', ['increase', 'enlarge', 'boost'], 4],
    ['loquacious', 'taciturn', ['talkative', 'garrulous', 'cheerful'], 5], ['ostentatious', 'understated', ['showy', 'flashy', 'wealthy'], 5],
    ['obstinate', 'compliant', ['stubborn', 'headstrong', 'rigid'], 5], ['magnanimous', 'petty', ['generous', 'noble', 'large'], 5],
    ['laconic', 'verbose', ['terse', 'brief', 'succinct'], 5], ['ameliorate', 'worsen', ['improve', 'enhance', 'repair'], 5],
    ['sanguine', 'gloomy', ['cheerful', 'hopeful', 'confident'], 5], ['tenacious', 'irresolute', ['persistent', 'determined', 'stubborn'], 5],
    ['esoteric', 'commonplace', ['obscure', 'mysterious', 'arcane'], 5], ['impetuous', 'cautious', ['rash', 'hasty', 'impulsive'], 5],
  ];

  /* Vocabulary: [word, definition, tier, meaning-group] — distractor
   * definitions are never drawn from the same meaning-group. */
  const vocab = [
    ['enormous', 'very large', 1, 'size'], ['tiny', 'very small', 1, 'size'], ['ancient', 'very old', 1, 'age'],
    ['rapid', 'very fast', 1, 'speed'], ['damp', 'slightly wet', 1, 'wet'], ['fragile', 'easily broken', 1, 'weak'],
    ['silent', 'making no sound', 1, 'quiet'], ['brave', 'willing to face danger', 1, 'brave'], ['weary', 'very tired', 1, 'tired'],
    ['furious', 'extremely angry', 1, 'angry'],
    ['generous', 'willing to give freely', 2, 'kind'], ['cautious', 'careful to avoid danger', 2, 'careful'],
    ['reluctant', 'unwilling or hesitant', 2, 'unwilling'], ['vivid', 'bright and intense', 2, 'bright'],
    ['obscure', 'not well known', 2, 'unclear'], ['ample', 'more than enough', 2, 'size'],
    ['durable', 'able to last a long time', 2, 'last'], ['hostile', 'unfriendly and aggressive', 2, 'angry'],
    ['precise', 'exact and accurate', 2, 'careful'], ['candid', 'honest and direct', 2, 'honest'],
    ['ambiguous', 'open to more than one interpretation', 3, 'unclear'], ['meticulous', 'showing great attention to detail', 3, 'careful'],
    ['benevolent', 'kind and well-meaning', 3, 'kind'], ['frugal', 'careful with money', 3, 'money'],
    ['inevitable', 'certain to happen', 3, 'certain'], ['tedious', 'long and boring', 3, 'boring'],
    ['resilient', 'able to recover quickly', 3, 'last'], ['elated', 'extremely happy', 3, 'happy'],
    ['scrutinize', 'to examine closely', 3, 'careful'], ['arid', 'very dry', 3, 'wet'],
    ['ephemeral', 'lasting a very short time', 4, 'last'], ['ubiquitous', 'found everywhere', 4, 'everywhere'],
    ['pragmatic', 'dealing with things practically', 4, 'practical'], ['eloquent', 'fluent and persuasive in speech', 4, 'words'],
    ['tenacious', 'holding firmly to a goal', 4, 'stubborn'], ['lethargic', 'sluggish and lacking energy', 4, 'tired'],
    ['gregarious', 'fond of the company of others', 4, 'social'], ['meander', 'to follow a winding course', 4, 'wander'],
    ['ominous', 'suggesting something bad will happen', 4, 'threat'], ['zealous', 'full of eager devotion', 4, 'eager'],
    ['obfuscate', 'to make deliberately unclear', 5, 'unclear'], ['sycophant', 'a person who flatters to gain favour', 5, 'flatter'],
    ['perfunctory', 'done with minimal effort or care', 5, 'careless'], ['laconic', 'using very few words', 5, 'words'],
    ['ineffable', 'too great to be expressed in words', 5, 'great'], ['recalcitrant', 'stubbornly uncooperative', 5, 'stubborn'],
    ['quixotic', 'idealistic but impractical', 5, 'practical'], ['pusillanimous', 'lacking courage', 5, 'brave'],
    ['sesquipedalian', 'given to using long words', 5, 'words'], ['equanimity', 'calmness under stress', 5, 'calm'],
  ];

  /* Categories for Odd One Out and Categorise. `family` groups related
   * categories (used for harder distractors); `clash` lists categories
   * whose words could be confused with this one and must never be mixed. */
  const categories = [
    { name: 'Mammals', label: 'mammals', family: 'animals', tier: 1, words: ['horse', 'tiger', 'rabbit', 'elephant', 'giraffe', 'squirrel', 'camel', 'zebra'] },
    { name: 'Birds', label: 'birds', family: 'animals', tier: 1, words: ['eagle', 'sparrow', 'parrot', 'owl', 'penguin', 'swan', 'robin', 'falcon'] },
    { name: 'Fish', label: 'fish', family: 'animals', tier: 2, words: ['salmon', 'trout', 'tuna', 'cod', 'carp', 'herring', 'sardine', 'mackerel'] },
    { name: 'Insects', label: 'insects', family: 'animals', tier: 2, words: ['ant', 'beetle', 'wasp', 'moth', 'grasshopper', 'ladybird', 'mosquito', 'dragonfly'] },
    { name: 'Reptiles', label: 'reptiles', family: 'animals', tier: 3, words: ['lizard', 'crocodile', 'turtle', 'iguana', 'cobra', 'gecko', 'alligator', 'tortoise'] },
    { name: 'Fruits', label: 'fruits', family: 'food', tier: 1, words: ['apple', 'banana', 'cherry', 'mango', 'grape', 'pear', 'peach', 'plum'] },
    { name: 'Vegetables', label: 'vegetables', family: 'food', tier: 1, words: ['carrot', 'potato', 'onion', 'cabbage', 'spinach', 'celery', 'broccoli', 'lettuce'] },
    { name: 'Grains', label: 'grains', family: 'food', tier: 3, words: ['wheat', 'rice', 'barley', 'oats', 'rye', 'millet', 'sorghum', 'spelt'] },
    { name: 'Spices', label: 'spices', family: 'food', tier: 3, words: ['cinnamon', 'nutmeg', 'cumin', 'paprika', 'saffron', 'turmeric', 'clove', 'cardamom'] },
    { name: 'Furniture', label: 'furniture', family: 'objects', tier: 1, words: ['chair', 'table', 'sofa', 'wardrobe', 'bed', 'desk', 'bookcase', 'stool'] },
    { name: 'Workshop tools', label: 'workshop tools', family: 'objects', tier: 1, words: ['hammer', 'saw', 'wrench', 'chisel', 'drill', 'pliers', 'screwdriver', 'crowbar'] },
    { name: 'Kitchen utensils', label: 'kitchen utensils', family: 'objects', tier: 2, words: ['spatula', 'ladle', 'whisk', 'colander', 'tongs', 'grater', 'peeler', 'sieve'] },
    { name: 'Clothing', label: 'clothing', family: 'objects', tier: 1, words: ['shirt', 'jacket', 'scarf', 'trousers', 'sweater', 'coat', 'sock', 'blouse'] },
    { name: 'Vehicles', label: 'vehicles', family: 'objects', tier: 1, words: ['bus', 'truck', 'bicycle', 'train', 'tram', 'scooter', 'van', 'taxi'] },
    { name: 'Musical instruments', label: 'musical instruments', family: 'arts', tier: 1, words: ['violin', 'piano', 'flute', 'trumpet', 'drum', 'guitar', 'cello', 'clarinet'] },
    { name: 'Dances', label: 'dances', family: 'arts', tier: 3, words: ['waltz', 'tango', 'salsa', 'foxtrot', 'polka', 'flamenco', 'rumba', 'ballet'] },
    { name: 'Trees', label: 'trees', family: 'nature', tier: 2, words: ['oak', 'maple', 'pine', 'birch', 'willow', 'cedar', 'elm', 'beech'] },
    { name: 'Flowers', label: 'flowers', family: 'nature', tier: 2, words: ['rose', 'tulip', 'daisy', 'lily', 'orchid', 'daffodil', 'sunflower', 'carnation'] },
    { name: 'Weather', label: 'weather', family: 'nature', tier: 2, words: ['rain', 'snow', 'hail', 'fog', 'sleet', 'thunder', 'drizzle', 'blizzard'] },
    { name: 'Gemstones', label: 'gemstones', family: 'materials', tier: 3, clash: ['Colours', 'Metals'], words: ['ruby', 'emerald', 'sapphire', 'topaz', 'opal', 'amethyst', 'garnet', 'jade'] },
    { name: 'Metals', label: 'metals', family: 'materials', tier: 3, clash: ['Colours', 'Gemstones'], words: ['iron', 'copper', 'silver', 'gold', 'zinc', 'nickel', 'tin', 'aluminium'] },
    { name: 'Colours', label: 'colours', family: 'visual', tier: 1, clash: ['Gemstones', 'Metals', 'Flowers'], words: ['red', 'blue', 'green', 'yellow', 'purple', 'brown', 'grey', 'pink'] },
    { name: 'Shapes', label: 'shapes', family: 'visual', tier: 1, words: ['circle', 'square', 'triangle', 'hexagon', 'oval', 'pentagon', 'rectangle', 'octagon'] },
    { name: 'Emotions', label: 'emotions', family: 'human', tier: 2, words: ['joy', 'anger', 'fear', 'sadness', 'pride', 'envy', 'guilt', 'surprise'] },
    { name: 'Body parts', label: 'body parts', family: 'human', tier: 1, words: ['elbow', 'knee', 'shoulder', 'ankle', 'wrist', 'chin', 'thumb', 'ear'] },
    { name: 'Professions', label: 'professions', family: 'human', tier: 1, words: ['doctor', 'teacher', 'lawyer', 'plumber', 'pilot', 'nurse', 'chef', 'farmer'] },
    { name: 'Sports', label: 'sports', family: 'activities', tier: 1, words: ['tennis', 'football', 'golf', 'hockey', 'rugby', 'volleyball', 'baseball', 'badminton'] },
    { name: 'Planets', label: 'planets', family: 'space', tier: 2, words: ['Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'] },
    { name: 'Units of length', label: 'units of length', family: 'measures', tier: 3, words: ['metre', 'inch', 'mile', 'yard', 'kilometre', 'centimetre', 'furlong', 'millimetre'] },
    { name: 'Units of time', label: 'units of time', family: 'measures', tier: 3, words: ['second', 'minute', 'hour', 'decade', 'century', 'week', 'fortnight', 'millennium'] },
    { name: 'Countries', label: 'countries', family: 'places', tier: 2, words: ['France', 'Brazil', 'Japan', 'Kenya', 'Canada', 'Egypt', 'India', 'Mexico'] },
    { name: 'Capital cities', label: 'capital cities', family: 'places', tier: 3, words: ['Paris', 'Tokyo', 'Cairo', 'Ottawa', 'Nairobi', 'Lima', 'Rome', 'Madrid'] },
  ];
  // Clashes are symmetric.
  categories.forEach((c) => (c.clash || []).forEach((n) => {
    const o = categories.find((x) => x.name === n);
    if (o) { o.clash = o.clash || []; if (o.clash.indexOf(c.name) < 0) o.clash.push(c.name); }
  }));

  C.VerbalBank = { analogies, opposites, vocab, categories };
})();
