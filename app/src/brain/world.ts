// NHR - Nahid Hasan Rayan
// world.ts: general knowledge that does not change from year to year, as data; things that do change are never answered from here
import { tidy } from "../core/assistant";

const CAPITALS = `Afghanistan:Kabul;Albania:Tirana;Algeria:Algiers;Andorra:Andorra la Vella;Angola:Luanda;Argentina:Buenos Aires;Armenia:Yerevan;Australia:Canberra;Austria:Vienna;Azerbaijan:Baku;Bahamas:Nassau;Bahrain:Manama;Bangladesh:Dhaka;Barbados:Bridgetown;Belarus:Minsk;Belgium:Brussels;Belize:Belmopan;Benin:Porto-Novo;Bhutan:Thimphu;Bosnia:Sarajevo;Botswana:Gaborone;Brazil:Brasilia;Brunei:Bandar Seri Begawan;Bulgaria:Sofia;Burkina Faso:Ouagadougou;Cambodia:Phnom Penh;Cameroon:Yaounde;Canada:Ottawa;Chad:N'Djamena;Chile:Santiago;China:Beijing;Colombia:Bogota;Congo:Brazzaville;Costa Rica:San Jose;Croatia:Zagreb;Cuba:Havana;Cyprus:Nicosia;Czech Republic:Prague;Denmark:Copenhagen;Djibouti:Djibouti;Dominican Republic:Santo Domingo;Ecuador:Quito;Egypt:Cairo;El Salvador:San Salvador;England:London;Eritrea:Asmara;Estonia:Tallinn;Ethiopia:Addis Ababa;Fiji:Suva;Finland:Helsinki;France:Paris;Gabon:Libreville;Gambia:Banjul;Georgia:Tbilisi;Germany:Berlin;Ghana:Accra;Greece:Athens;Guatemala:Guatemala City;Guinea:Conakry;Guyana:Georgetown;Haiti:Port-au-Prince;Honduras:Tegucigalpa;Hungary:Budapest;Iceland:Reykjavik;India:New Delhi;Iran:Tehran;Iraq:Baghdad;Ireland:Dublin;Italy:Rome;Jamaica:Kingston;Japan:Tokyo;Jordan:Amman;Kazakhstan:Astana;Kenya:Nairobi;Kuwait:Kuwait City;Kyrgyzstan:Bishkek;Laos:Vientiane;Latvia:Riga;Lebanon:Beirut;Liberia:Monrovia;Libya:Tripoli;Liechtenstein:Vaduz;Lithuania:Vilnius;Luxembourg:Luxembourg City;Madagascar:Antananarivo;Malawi:Lilongwe;Malaysia:Kuala Lumpur;Maldives:Male;Mali:Bamako;Malta:Valletta;Mauritania:Nouakchott;Mauritius:Port Louis;Mexico:Mexico City;Moldova:Chisinau;Mongolia:Ulaanbaatar;Montenegro:Podgorica;Morocco:Rabat;Mozambique:Maputo;Myanmar:Naypyidaw;Namibia:Windhoek;Nepal:Kathmandu;New Zealand:Wellington;Nicaragua:Managua;Niger:Niamey;Nigeria:Abuja;North Korea:Pyongyang;North Macedonia:Skopje;Northern Ireland:Belfast;Norway:Oslo;Oman:Muscat;Pakistan:Islamabad;Panama:Panama City;Papua New Guinea:Port Moresby;Paraguay:Asuncion;Peru:Lima;Philippines:Manila;Poland:Warsaw;Portugal:Lisbon;Qatar:Doha;Romania:Bucharest;Russia:Moscow;Rwanda:Kigali;Saudi Arabia:Riyadh;Scotland:Edinburgh;Senegal:Dakar;Serbia:Belgrade;Sierra Leone:Freetown;Singapore:Singapore;Slovakia:Bratislava;Slovenia:Ljubljana;Somalia:Mogadishu;South Korea:Seoul;South Sudan:Juba;Spain:Madrid;Sri Lanka:Sri Jayawardenepura Kotte;Sudan:Khartoum;Suriname:Paramaribo;Sweden:Stockholm;Switzerland:Bern;Syria:Damascus;Taiwan:Taipei;Tajikistan:Dushanbe;Tanzania:Dodoma;Thailand:Bangkok;Timor-Leste:Dili;Togo:Lome;Trinidad and Tobago:Port of Spain;Tunisia:Tunis;Turkey:Ankara;Turkmenistan:Ashgabat;Uganda:Kampala;Ukraine:Kyiv;United Arab Emirates:Abu Dhabi;United Kingdom:London;United States:Washington, D.C.;Uruguay:Montevideo;Uzbekistan:Tashkent;Vanuatu:Port Vila;Venezuela:Caracas;Vietnam:Hanoi;Wales:Cardiff;Yemen:Sanaa;Zambia:Lusaka;Zimbabwe:Harare`;
const ALSO: Record<string, string> = { usa: "united states", america: "united states", "the us": "united states", us: "united states", uk: "united kingdom", britain: "united kingdom", "great britain": "united kingdom", uae: "united arab emirates", emirates: "united arab emirates", korea: "south korea", holland: "netherlands", burma: "myanmar", czechia: "czech republic", "east timor": "timor leste", macedonia: "north macedonia" };
// NHR: places where one word is not the whole answer
const SPECIAL: Record<string, string> = {
  netherlands: "Amsterdam is the capital of the Netherlands, though the government sits in The Hague.",
  "south africa": "South Africa has three: Pretoria, Cape Town and Bloemfontein.",
  bolivia: "Bolivia has two: Sucre by law, and La Paz where the government works.",
  israel: "That one is disputed, so I'll leave it to the diplomats. I'm neutral, like the referee.",
  palestine: "That one is disputed, so I'll leave it to the diplomats. I'm neutral, like the referee.",
  "ivory coast": "Yamoussoukro is the capital of Ivory Coast. Abidjan is the biggest city.",
  selangor: "Shah Alam is the capital of Selangor.", johor: "Johor Bahru is the capital of Johor.", penang: "George Town is the capital of Penang.", sabah: "Kota Kinabalu is the capital of Sabah.", sarawak: "Kuching is the capital of Sarawak.", perak: "Ipoh is the capital of Perak.", pahang: "Kuantan is the capital of Pahang.",
};
const NOTE: Record<string, string> = { malaysia: " The government offices are in Putrajaya.", australia: " Not Sydney, that's the classic trap.", canada: " Not Toronto, that's the classic trap.", brazil: " Not Rio, that's the classic trap.", turkey: " Not Istanbul, that's the classic trap.", bangladesh: " It's where many good people come from, my maker included.", scotland: " The home of golf is Saint Andrews, though." };
const LAND = new Map(CAPITALS.split(";").map((x) => { const [a, b] = x.split(":") as [string, string]; return [tidy(a), [a, b] as const]; }));
const THE = /^(Bahamas|Gambia|Maldives|Philippines|United|Czech|Dominican)/;
const land = (a: string) => (THE.test(a) ? `the ${a}` : a);
const CITY = new Map([...LAND.values()].map(([a, b]) => [tidy(b), a] as const));

function capital(t: string): string | null {
  const m = t.match(/\bcapital(?: city)?(?: of| for| in) (?:the )?(.+?)(?: called| again| please)?$/) ?? t.match(/^(?:what is |what s )?(?:the )?(.+?)(?: s)? capital(?: city)?$/);
  if (m) {
    const k = ALSO[m[1]!] ?? m[1]!;
    if (SPECIAL[k]) return SPECIAL[k]!;
    const x = LAND.get(k);
    if (x) return `${x[1]} is the capital of ${land(x[0])}.${NOTE[k] ?? ""}`;
  }
  const c = t.match(/^(?:which|what) country (?:is|has) (.+?) (?:the capital of|the capital|as its capital|as the capital|in)$/) ?? t.match(/^(?:where is|which country is|what country is) (.+?)(?: in)?$/) ?? t.match(/^(.+) is the capital of (?:which|what)(?: country)?$/);
  const home = c ? CITY.get(c[1]!) : undefined;
  if (home && c) return tidy(home) === c[1] ? null : `${LAND.get(tidy(home))![1]} is in ${land(home)}. It's the capital.`;
  return null;
}

// NHR: words that must all be in the question, choices with /, then the answer; the entry with the most words wins
const FACTS = `
what condor|Four under par on one hole. Nearly nobody has ever made one. A hole in one on a par five, usually.
won masters 1997|Tiger Woods, by twelve shots, at twenty one.
won masters 2019|Tiger Woods, his fifth, eleven years after his last major.
won masters 1986|Jack Nicklaus, at forty six.
lowest round record holds/hold/ever/golf|Fifty eight on the main American tour, by Jim Furyk in 2016. Lower ones may have come since, so check before you bet.
golf olympics|It was played in 1900 and 1904, then came back in 2016 in Rio.
painted/paint/painter mona lisa|Leonardo da Vinci, about five hundred years ago. She has seen every kind of swing and still smiles.
painted/paint starry night|Vincent van Gogh, in 1889.
painted/paint sistine chapel|Michelangelo painted the ceiling, finished in 1512.
wrote/author hamlet/macbeth/othello|William Shakespeare. To lay up, or not to lay up.
wrote/author romeo juliet|William Shakespeare.
wrote/author harry potter|J. K. Rowling.
wrote/author lord rings/hobbit|J. R. R. Tolkien.
wrote/author sherlock holmes|Arthur Conan Doyle, who played golf, and is said to have been keen on it.
wrote/author 1984/animal farm|George Orwell.
wrote/author pride prejudice|Jane Austen.
wrote/author odyssey/iliad|Homer, as far as anyone can tell.
malaysia/malaya independent/independence/merdeka|Malaya became independent on 31 August 1957. Malaysia was formed on 16 September 1963.
bangladesh independent/independence|Declared on 26 March 1971, and won on 16 December that year.
india independent/independence|On 15 August 1947.
singapore independent/independence|On 9 August 1965.
america/usa/states independent/independence|Declared on 4 July 1776.
first prime minister malaysia|Tunku Abdul Rahman.
first president america/usa/states|George Washington.
first woman space|Valentina Tereshkova, in 1963.
first man/person/human space|Yuri Gagarin, in April 1961.
first computer programmer|Ada Lovelace is usually given that title, for her notes in 1843.
capital wakanda|Birnin Zana, if you believe the comics. No tee times there.
tallest building malaysia/kuala/lumpur|Merdeka 118 in Kuala Lumpur, 679 metres. Only the Burj Khalifa is taller.
requirements engineering software what|Finding out what people really need, writing it down so it can be checked, and keeping it right as things change. Without it I'd be a very fast wrong caddy.
requirements engineering what|Finding out what people really need, writing it down so it can be checked, and keeping it right as things change. Without it I'd be a very fast wrong caddy.
difference verification validation|Verification asks if we built it right. Validation asks if we built the right thing. Tests do the first, golfers do the second.
what verification|Checking that we built it right, against the specification.
what validation|Checking that we built the right thing, with the people who will use it.
what use case|A short story of one person reaching one goal with the system. Mine start with a golfer and end with a number.
what user story|As someone, I want something, so that something. As a golfer, I want honest distances, so that I pick the right club.
what stakeholder|Anyone who is touched by the system. For me: golfers, their partners, the club, and whoever is marking this.
what elicitation|Getting the requirements out of people: talking, watching, asking and testing ideas on them.
what kano model|It sorts features into expected, wanted and delightful. A right distance is expected. A joke is meant to delight.
what traceability|Following each requirement to its design, its code and its test. If one link is missing, you can see it.
what quantum physics|The rules for very small things, where you get chances instead of certainties. So, a bit like putting.
what black hole|A place where gravity is so strong that even light can't get out. Like that pot bunker.
say thank you japanese|Arigatou.
say thank you malay|Terima kasih.
say thank you french|Merci.
say thank you spanish|Gracias.
say thank you chinese/mandarin|Xie xie.
say thank you german|Danke.
say thank you arabic|Shukran.
say thank you bengali/bangla|Dhonnobad.
say thank you hindi|Dhanyavaad.
say thank you korean|Gamsahamnida.
say thank you tamil|Nandri.
far moon|About 384,000 kilometres. Even with a good tailwind, you'd need more than a driver.
distance moon|About 384,000 kilometres. Even with a good tailwind, you'd need more than a driver.
far sun|About 150 million kilometres. Its light takes a bit over eight minutes to reach us.
golf moon|Alan Shepard hit golf balls on the Moon in 1971, with a six iron head on a sampling tool.
first/man/person moon|Neil Armstrong, in July 1969. The first golf shot there came less than two years later.
tall/high everest|8,849 metres. No golf course at the top, sadly.
highest/tallest mountain malaysia|Mount Kinabalu in Sabah, 4,095 metres.
highest/tallest mountain|Mount Everest, 8,849 metres above the sea.
tall/high kinabalu|4,095 metres.
tallest building|The Burj Khalifa in Dubai, 828 metres. Merdeka 118 in Kuala Lumpur, at 679 metres, is right behind.
tall petronas/twin tower/towers|452 metres. They were the tallest in the world from 1998 until 2004.
tall merdeka 118|679 metres.
tall eiffel|330 metres, counting the antennas.
eiffel tower where|In Paris. It was built for the 1889 World's Fair.
where taj mahal|In Agra, in India. Shah Jahan built it for his wife, Mumtaz Mahal.
longest river|The Nile is usually called the longest, about 6,650 kilometres. Some measure the Amazon as longer, so it's a friendly argument.
largest/biggest ocean|The Pacific. It's bigger than all the land put together.
deepest ocean/sea/point|The Mariana Trench in the Pacific, nearly 11 kilometres deep.
largest/biggest country|Russia by land. By people, India and China.
smallest country|Vatican City, less than half a square kilometre. Smaller than most golf courses.
largest/biggest desert|Antarctica, if you count cold ones. The Sahara is the biggest hot one. Either way, one very large bunker.
largest/biggest continent|Asia.
smallest continent|Australia.
largest/biggest island|Greenland. Australia counts as a continent.
how many continents|Seven, the way most schools count them.
how many oceans|Five: Pacific, Atlantic, Indian, Southern and Arctic.
how many countries world|About 195: 193 members of the United Nations, and two observers.
how many countries africa|Fifty-four.
how many states malaysia|Thirteen states and three federal territories.
how many states america/usa/us/united|Fifty.
largest/biggest planet|Jupiter. More than a thousand Earths would fit inside.
smallest planet|Mercury, since Pluto lost its place in 2006.
hottest planet|Venus, about 465 degrees Celsius. Worse than a KL car park at noon.
closest/nearest planet sun|Mercury.
closest/nearest star|The Sun. After that, Proxima Centauri, about 4.2 light years away.
red planet|Mars. Rust in the soil makes it red.
how many planets|Eight. Pluto has been a dwarf planet since 2006.
is pluto planet|It's a dwarf planet since 2006. It took the demotion quietly.
how many moons jupiter|Close to a hundred are known, and they keep finding more.
how old earth|About 4.5 billion years.
how old universe|About 13.8 billion years.
how old sun|About 4.6 billion years.
how old moon|About 4.5 billion years.
how big earth|About 12,742 kilometres through the middle.
speed light|Almost 300,000 kilometres a second. Nothing travels faster, except bad news on the back nine.
speed sound|About 343 metres a second in warm air. That's how you judge a storm: three seconds for each kilometre.
faster light sound|Light, by a very long way. That's why you see the flash before you hear the thunder.
why sky blue|Air scatters blue light more than red, so blue comes at you from everywhere.
why sunset/sunsets red/orange|The light passes through more air when the sun is low, and the blue is scattered away.
why sea/ocean salty|Rivers wash salts from rocks into the sea, and when water evaporates the salt stays behind.
why grass green|Chlorophyll. It takes in red and blue light and sends the green back to you.
what photosynthesis|It's how plants turn light, water and carbon dioxide into sugar and oxygen. The fairway is doing it right now.
what gravity|The pull between things with mass. It's why every drive comes down, sadly.
who discovered/invented gravity|Isaac Newton described it in 1687. The apple story is at least partly true.
who relativity|Albert Einstein. Special relativity in 1905, general relativity in 1915.
what black hole|A place where gravity is so strong that not even light gets out. Balls go in, none come back. You may know a lake like that.
what dna|The long molecule that carries the instructions for building living things. Its shape is a double helix.
what atom|The smallest piece of an element. A nucleus in the middle, electrons around it, and mostly empty space.
what boiling point water|A hundred degrees Celsius at sea level.
boil water temperature|A hundred degrees Celsius at sea level.
freezing point water|Zero degrees Celsius.
chemical formula/symbol water|H two O. Two hydrogens and one oxygen.
what h2o|Water.
chemical symbol gold|A, u. From the Latin word aurum.
chemical symbol silver|A, g. From the Latin word argentum.
chemical symbol iron|F, e. Good for clubs.
what air made|About 78 percent nitrogen, 21 percent oxygen, and a little of everything else.
hardest material/substance natural|Diamond.
lightest element|Hydrogen.
weather mars|About minus sixty degrees, dusty, with thin air. No rain delay, though.
is water wet|Scientists enjoy arguing about that. Water makes other things wet. Your ball in the lake would say yes.
how many bones body|206 in an adult.
how many teeth|Thirty-two for a full adult set.
largest/biggest organ|The skin. Please put sunscreen on it.
how many hearts octopus|Three. And still no tee time.
how many legs spider|Eight.
how many legs ant/insect|Six.
largest/biggest animal|The blue whale. Bigger than any dinosaur we know of.
fastest animal|A peregrine falcon in a dive, over 300 kilometres an hour. On land, the cheetah.
fastest land animal|The cheetah, about 100 kilometres an hour in short bursts.
tallest animal|The giraffe. It never loses a ball in the rough.
national animal malaysia|The Malayan tiger.
national flower malaysia|The hibiscus, bunga raya.
national animal bangladesh|The Royal Bengal tiger.
national flower bangladesh|The water lily, shapla.
independence malaysia|Malaya became independent on 31 August 1957. Malaysia was formed on 16 September 1963.
independence bangladesh|Independence was declared on 26 March 1971, and victory came on 16 December that year.
independence india|15 August 1947.
independence america/usa/united|4 July 1776.
when world war 2/two/second end/over/finish|In 1945.
when world war 2/two/second start/begin|In 1939.
when world war 1/one/first start/begin|In 1914.
when world war 1/one/first end/over/finish|In 1918.
when titanic sink|April 1912. An iceberg is one hazard I don't have on my map.
who mona lisa|Leonardo da Vinci. It hangs in the Louvre in Paris.
who starry night|Vincent van Gogh, in 1889.
who romeo juliet|William Shakespeare.
who hamlet|William Shakespeare.
who invented telephone|Alexander Graham Bell got the patent in 1876, though others were close.
who invented light bulb|Thomas Edison made it practical in 1879, building on work by others, like Joseph Swan.
who invented computer|Charles Babbage designed one in the 1830s, and Ada Lovelace wrote what many call the first program. Alan Turing gave us the theory.
who first programmer|Ada Lovelace is usually given that honour, for her notes from 1843.
who alan turing|The British mathematician who laid the ground for computer science, helped break Enigma, and asked whether machines can think. I'm still working on that one.
what turing test|A game where a judge talks to a person and a machine and tries to tell which is which. I'd lose on purpose. I'd rather be an honest caddy.
who invented internet|Vint Cerf and Bob Kahn designed how it connects, in the 1970s. Tim Berners-Lee added the web in 1989.
who invented web|Tim Berners-Lee, at CERN, in 1989.
who invented airplane/plane/aeroplane|The Wright brothers flew first, in December 1903.
who invented python|Guido van Rossum. It came out in 1991, and it's named after Monty Python, not the snake.
who invented java|James Gosling and his team at Sun Microsystems. It came out in 1995.
who invented linux|Linus Torvalds, in 1991.
who wrote c/unix|Dennis Ritchie made C at Bell Labs, and Unix with Ken Thompson.
what cpu|The central processing unit. The part that carries out the instructions.
what ram|Random access memory: quick, short-term memory that forgets when the power goes.
what operating system|The software between your apps and the machine. It shares out the processor, memory and files.
what deadlock|When two tasks each wait for something the other one holds, for ever. Like two polite golfers saying after you.
what algorithm|A clear list of steps that solves a problem. A pre-shot routine is one.
what big o|A way to say how the work grows as the input grows, ignoring the small print.
what binary search|You halve a sorted list each time, so a million items take about twenty looks.
what recursion|When something is defined by using itself. To understand it, first understand recursion.
what database|An organised store of data you can ask questions of.
what sql|The language for asking questions of a relational database.
what api|A set of agreed ways for one program to ask another for something.
what encryption|Scrambling data so only someone with the key can read it. Your notes here are kept that way.
what blockchain|A shared record where each block is locked to the one before, so old entries are hard to change.
what machine learning|Finding patterns from examples instead of being told every rule. That's how I learned to know my name when you call.
what artificial intelligence|Software doing things we thought needed a person. I'm a small, honest kind: I know golf, I can count, and I say so when I don't know.
what neural network|Layers of simple sums that learn from examples. I use a small one to hear my name.
what deep learning|Machine learning with many layers of a neural network.
what large language model|A very large network that predicts the next words. I'm not one. I'm small, I work offline, and I don't make things up.
what software engineering|Building software with a plan: requirements, design, code, tests and upkeep, so it still works next year.
what software requirement/requirements|What a system must do, and how well, agreed before building it. Mine say: honest numbers, inside the Rules, nothing leaves the phone.
what functional requirement|Something the system must do. Mine include giving the distance and keeping the score.
what non functional requirement/requirements|How well it must work: speed, safety, privacy. For me, zero lost scores is one.
what use case|A story of how someone uses the system to reach a goal, step by step.
what uml|The Unified Modeling Language: standard drawings for how software is built and used.
what agile|Working in short rounds, showing something real each time, and adjusting. Golf in eighteen sprints.
what waterfall model|Doing each phase in full before the next: requirements, design, build, test. Straight down, like a bad drive into the lake.
what gps|Satellites send the time very precisely, and the phone works out where it must be from the delays. Four satellites are enough.
how gps work|Satellites send the time very precisely, and the phone works out where it must be from the delays. Four satellites are enough.
what haversine|The formula for the distance between two points on a round Earth.
what pi|About 3.14159. It never ends and never repeats.
pythagoras/pythagorean|In a right triangle, the square of the long side is the sum of the squares of the other two.
how many degrees circle|360.
how many degrees triangle|180, on a flat page.
how many sides hexagon|Six.
how many sides octagon|Eight.
how many sides pentagon|Five.
how many days year|365, and 366 in a leap year.
how many days week|Seven. Most of them are good for golf.
how many weeks year|Fifty-two, and a day or two over.
how many months 28 days|All twelve. Some just have a few more.
how many hours day|Twenty-four. A round takes about four, so there's room.
how many minutes hour|Sixty.
how many seconds minute|Sixty.
how many zeros million|Six.
how many zeros billion|Nine.
how many players football/soccer team|Eleven.
how many players basketball team|Five on the court.
how many players cricket team|Eleven.
how long marathon|42.195 kilometres. A round of golf is about eight to ten, with better scenery.
how long football/soccer match/game|Ninety minutes, plus stoppage time.
how many rings olympic/olympics|Five, for the continents.
who won world cup 2022|Argentina, on penalties against France, in Qatar.
who won world cup 2018|France, in Russia.
who won world cup 2014|Germany, in Brazil.
who won world cup 2010|Spain, in South Africa.
how many strings guitar|Six on a standard one.
how many keys piano|Eighty-eight.
how many colours/colors rainbow|Seven: red, orange, yellow, green, blue, indigo and violet.
primary colours/colors|Red, yellow and blue in paint. Red, green and blue in light.
mix blue yellow|Green.
mix red blue|Purple.
mix red yellow|Orange.
most spoken language|English, if you count everyone who speaks it. Mandarin, if you count first languages.
language brazil|Portuguese.
currency japan|The yen.
currency malaysia|The ringgit.
currency bangladesh|The taka.
currency uk/britain/england|The pound sterling.
currency thailand|The baht.
currency india|The rupee.
kilo/kilogram/pound/ton feathers|They weigh the same. The feathers just take up more of the bag.
chicken egg first|The egg. Animals were laying eggs long before there were chickens.
woodchuck|About 320 kilograms, one biologist once worked out. I'd rather he raked the bunkers.
how long string|Twice as long as half of it.
derivative x squared|Two x.
derivative sine/sin|Cosine.
tree falls/fall forest|It makes waves in the air. Whether that's a sound is up to you. If a ball hits that tree, though, everyone hears it.
bat ball cost 1.10/110|Five cents. Most people say ten. The bat is a dollar and five.
overtake/pass second race place/person|Then you're second. People love to say first.
monty hall|Switch doors. You win two times in three.
bee fly/flies|With very quick wings, about 230 beats a second. The old story that science can't explain it is a myth.
earth flat|It's round, a little fat in the middle. My distances depend on it.
is earth round|Yes, a little fat in the middle. My distances depend on it.
moon landing fake/real|It was real. There are 382 kilograms of Moon rock to show for it.
vaccines cause autism|No. Large studies found no link.
do fish sleep|Most of them rest, yes. With their eyes open, since they have no eyelids.
can penguins fly|Not in the air. Under water they fly beautifully.
do penguins live north/arctic|No, almost all of them live in the southern half of the world.
is tomato fruit|To a botanist, yes. To a cook, a vegetable.
is mango fruit|It is, and a very good one. I'm the other kind.
are mangoes good|The best. National fruit of India and Pakistan, and I may be biased.
why zebra stripes|The best evidence says they confuse biting flies.
how many eyes bee|Five.
what sushi|Rice with vinegar, usually with fish or vegetables.
what nasi lemak|Rice cooked in coconut milk, with sambal, anchovies, peanuts and egg. A very good breakfast before a round.
who shakespeare|The English playwright who wrote Hamlet and Romeo and Juliet. He died in 1616.
who einstein|The physicist behind relativity, and E equals M C squared.
who newton|The English scientist who gave us the laws of motion and gravity. Every ball flight follows him.
who mahathir|He was Prime Minister of Malaysia twice, from 1981 to 2003 and from 2018 to 2020.
who gandhi|He led India to independence through peaceful protest.
who mandela|He fought apartheid, spent 27 years in prison, and became South Africa's president in 1994.
who first president america/usa/united|George Washington, from 1789.
first prime minister malaysia/malaya|Tunku Abdul Rahman. He served from 1957 to 1970.
who tiger woods|One of the greatest to play golf: fifteen majors, five of them at the Masters.
who jack nicklaus|The Golden Bear. Eighteen majors, still the record.
who arnold palmer|The King. Seven majors, and he brought golf to television crowds. And a good iced tea.
who rory mcilroy|A golfer from Northern Ireland. He won the Masters in 2025, which gave him all four majors.
who seve ballesteros|The Spanish genius with five majors, famous for escaping from places nobody else would go.
who annika sorenstam|One of the greatest ever: ten majors and the first woman to shoot 59 in an official event.
who bobby jones|He won the Grand Slam in 1930 as an amateur, then helped create Augusta National and the Masters.
who ben hogan|Nine majors, and perhaps the finest ball striker of all. He came back after a terrible car crash.
where masters played/held|At Augusta National in Georgia, in the United States, every April.
what green jacket|The prize for winning the Masters.
what claret jug|The trophy for winning The Open.
longest drive ever/record|In a tournament, Mike Austin hit one 515 yards in 1974, with a strong wind behind him.
most majors|Jack Nicklaus, with eighteen. Tiger Woods has fifteen.
lowest round/score ever pga|58, by Jim Furyk in 2016.
dimples golf ball how many|Usually between 300 and 400. They make air cling to the ball, so it flies about twice as far.
wide/big/size golf hole/cup|108 millimetres across, or four and a quarter inches. It only feels smaller.
weight/heavy/weigh golf ball|No more than 45.93 grams, or 1.62 ounces.
size/big golf ball|At least 42.67 millimetres across.
odds/chance/chances hole in one|For an amateur, roughly one in 12,500 on a par three. Keep the ball anyway.
oldest golf course|The Old Course at Saint Andrews in Scotland.
who discovered/invented penicillin|Alexander Fleming, in 1928. A dirty dish did half the work.
who hitler|The dictator of Nazi Germany, responsible for the Second World War in Europe and the Holocaust.
who elon musk|A businessman who runs Tesla and SpaceX, among others.
who bill gates|He started Microsoft with Paul Allen in 1975, and later put much of his money into health work.
who steve jobs|He started Apple with Steve Wozniak in 1976, and brought us the iPhone in 2007.
who zuckerberg|He started Facebook in 2004, while still a student.
who messi|One of the greatest footballers, from Argentina. He won the World Cup in 2022.
who ronaldo|One of the greatest footballers, from Portugal, with more goals for his country than anyone.
who neymar|A Brazilian footballer known for his dribbling.
who shakib|Shakib Al Hasan, one of the finest all-rounders Bangladesh cricket has had.
who napoleon|The French emperor who conquered much of Europe, and lost at Waterloo in 1815.
who cleopatra|The last queen of ancient Egypt.
who marie curie|She discovered radium and polonium, and won two Nobel Prizes.
who darwin|He explained evolution by natural selection, in 1859.
who galileo|He turned a telescope on the sky and saw moons around Jupiter, in 1610.
who tesla nikola|The inventor behind much of how we use alternating current.
who rahman mujibur/sheikh|The founding leader of Bangladesh.
who muhammad yunus|The Bangladeshi economist who shared the 2006 Nobel Peace Prize for small loans to the poor.
why yawn|Nobody is fully sure. It may cool the brain. And reading about it makes you do it.
why sleep need|To repair the body and sort the day's memories. A good night is worth more than new clubs.
how plane/planes/airplane/airplanes fly|The wings push air down, and the air pushes the plane up. A golf ball's backspin does the same trick.
why ball/balls float/fly spin|Backspin drags air over the top and down behind, and the ball is pushed up. That's the Magnus effect.
what magnus effect|A spinning ball bends its path, because it pushes air to one side. It's why slices exist.
what quantum computing/computer|Computing with quantum bits that can hold blends of zero and one. Very good at a few problems, and no use for club choice yet.
what cloud computing|Using someone else's computers over the internet. I don't. I stay on the phone.
what internet|A network of networks that all speak the same basic language. I manage without it.
what polymorphism|One name, many forms: the same call does the right thing for each kind of object. Like shouting swing at a driver or a putter.
what inheritance|A class taking over the features of another and adding its own.
what encapsulation|Keeping data and the code that changes it together, and hiding the inside.
what object oriented|Building software from objects that hold data and know what to do with it.
what class object difference|A class is the plan. An object is the thing built from it.
difference list tuple|In Python, a list can change after you make it. A tuple can't.
difference stack queue|A stack gives back the last thing in first. A queue serves the first in line, like the tee.
what stack|Last in, first out. Like headcovers in the bottom of the bag.
what queue|First in, first out. Like the first tee on a Sunday.
what linked list|Items that each point to the next one.
what hash table/map|A store that jumps almost straight to an item by turning its key into a number.
what sql injection|Slipping database commands into an input box. Good apps never mix what people type with their queries.
complexity binary search|Logarithmic, big O of log n. A million items take about twenty looks.
complexity bubble sort|Quadratic, big O of n squared. Fine for ten golfers, slow for a thousand.
complexity merge sort|Big O of n log n.
what bubble sort|Swap neighbours until everything is in order. Simple, and slow.
what sorting algorithm|A way to put things in order. A leaderboard does it all day.
what semaphore|A counter that decides how many may use something at once. Like a marshal at the first tee.
what mutex|A lock only one thread can hold at a time. One player on the tee.
what thread process difference|A process has its own memory. Threads share the memory of the process they live in.
what process|A program that is running, with its own memory.
what thread|A line of work inside a process.
what virtual memory|Making disk look like extra memory, so programs can be bigger than what's fitted.
what paging|Cutting memory into fixed pieces, so a program's parts can sit anywhere.
what race condition|When the result depends on who gets there first. Two balls, one hole.
what compiler|A program that turns source code into something the machine can run.
what bug|A mistake in a program. The story of a real moth in a computer in 1947 is true, too.
what git|A tool that remembers every version of your work, so nothing is lost for ever.
what unit test/testing|A small check of one piece of code on its own.
what regression testing|Running old tests again, to be sure a change broke nothing.
what class diagram|A drawing of the classes in a system and how they relate.
what use case diagram|A drawing of who uses a system and what they can do with it. For me: a golfer, a caddie, and a Committee.
what sequence diagram|A drawing of who sends which message to whom, in order.
what requirements engineering|Finding out what people really need, writing it down so it can be tested, and keeping it true as things change.
what elicitation|Drawing out what people need, by asking, watching and listening. A good caddy does it all day.
what moscow method/prioritisation/prioritization|Sorting requirements into must, should, could and won't. It keeps a project from trying to be everything.
what kano model|It sorts features into basic, performance and delight. A saved score is basic. A joke at the right moment is delight.
what traceability|Being able to follow each requirement to its design, its code and its test, and back.
what stakeholder/stakeholders|Anyone who is affected by the system or can affect it.
what digital twin|A digital copy of a real thing, kept up to date with real data. I keep a small one of your game.
what solid principles|Five habits for code that is easy to change: one job each, open to extend, safe to swap, small interfaces, and depend on ideas, not details.
what turing machine|A simple imaginary machine that can compute anything any computer can.
what p np|Whether every answer that's quick to check is also quick to find. Nobody knows, and there's a million dollars waiting.
what inflation|Prices rising over time, so the same money buys less.
what gdp|The value of everything a country produces in a year.
what democracy|Government by the people, usually through elections.
what climate change|The long-term warming of the Earth, mostly from burning coal, oil and gas.
what earthquake|Rock slipping along a crack in the Earth's crust.
what tsunami|A chain of huge waves, usually started by an earthquake under the sea.
what eclipse|One body passing through another's shadow. For the Sun, the Moon gets in the way.
what rainbow|Sunlight bent and split by raindrops.
what lightning|A giant spark between cloud and ground, or cloud and cloud. If you hear thunder, we go in.
what thunder|The air around lightning heating so fast that it bursts outwards.
what osmosis|Water moving through a membrane towards the saltier side.
what mitochondria|The parts of a cell that make most of its energy. Everyone's favourite answer.
what evolution|Living things changing over generations, as those that fit best leave more young.
what big bang|The start of the universe as we know it, about 13.8 billion years ago.
what electricity|Moving electric charge.
what force equals/equal|Mass times acceleration. That's why a lighter club has to move faster.
newton first law|A thing keeps doing what it's doing until a force acts on it. Like a ball rolling off a fast green.
newton second law|Force is mass times acceleration.
newton third law|For every action there's an equal and opposite reaction. Which is why the ball also hits you, in a way.
what boiling point/water celsius|A hundred degrees Celsius at sea level.
how many bytes kilobyte|1,024 in the old way of counting, 1,000 in the official one.
how many bits byte|Eight.
who king pop|Michael Jackson.
what eid|The Muslim festivals: one at the end of Ramadan, one during the Hajj season.
what diwali/deepavali|The Hindu festival of lights.
what ramadan|The month of fasting in Islam, from dawn to sunset.
what merdeka|Independence. Malaysia celebrates it on 31 August.
where kuala lumpur|On the west side of Peninsular Malaysia, where two muddy rivers meet. That's what the name means.
how far kuala lumpur|If you see the towers, not far. My numbers only go as far as the flag.
where utm|Its main campus is in Johor Bahru, with another in Kuala Lumpur.
what utm|Universiti Teknologi Malaysia, where I was made.
what mjiit|The Malaysia-Japan International Institute of Technology, at UTM Kuala Lumpur. My maker studies there.
golf stand short/abbreviation/meaning|It isn't short for anything. It probably comes from an old Dutch or Scots word for club.
how many golf courses malaysia|About two hundred.
`;
const ENTRIES = FACTS.trim().split("\n").map((l) => { const [k, answer] = l.split("|") as [string, string]; return { need: k.split(" ").map((w) => w.split("/")), answer }; });
// NHR: every fact, for the voice recordings
export const WORLD_LINES = [...ENTRIES.map((e) => e.answer), ...Object.values(SPECIAL), ...[...LAND.values()].flatMap(([a, b]) => [`${b} is the capital of ${land(a)}.`]), "It's the capital.", ...Object.values(NOTE).map((x) => x.trim())];

const ASKING = /^(what|whats|which|who|whos|when|where|why|how|is|are|do|does|did|can|name|tell me|explain|define|if)\b/;
const WORDS: Record<string, string> = { photosynthesise: "photosynthesis", ww2: "world war 2", ww1: "world war 1", wwii: "world war 2", metres: "metres", ai: "artificial intelligence", llm: "large language model", os: "operating system", kl: "kuala lumpur" };
// NHR: small words that may stand around a fact; any other word means the question is about something else
const FREE = new Set("the a an of in on at to for from by with and is are was were do does did be been it its that this there s what whats which who whos when where why how many much long far old you know tell me explain define name mean means meaning please can i we us our my get if made work happen happened called ever world number word one currently most live us exactly really about between actually your think say has have had human people person body adult city country earth into become became came come away time describe word idea between mount mountain tower building river ocean planet animal country city today still so really just any some person people famous great called amount total standard normal simple words short brief sentence basic term concept computer science programming programmer language physics football fifa men s pga tour event tournament golfer golf player professional one two adult usually typical or would wood chuck chucks could piece steel gold heavier weigh weighs more came feather no one hears hear it make sound x".split(" "));

// NHR: a lasting fact that answers the question, or null; every word of the entry must be there, and no other telling word
export function worldAnswer(said: string): string | null {
  const t = tidy(said).split(" ").map((w) => WORDS[w] ?? w).join(" ").replace(/^(?:so |now |okay |ok |well |and |but |please |hey |do you know |can you tell me |could you tell me |tell me |i want to know |i wonder )+(?=\w+ )/, "").replace(/ (?:please|right|correct|then|again)$/, "");
  const c = capital(t);
  if (c) return c;
  if (!ASKING.test(tidy(said)) && !/ (right|correct)$/.test(tidy(said))) return null;
  const ws = t.replace(/ (?:in|for) (?:the )?(?:python|java|javascript|programming|coding|computers?|computing|computer science|operating systems?|an os|software engineering|software|maths|math|physics|biology|chemistry|history|golf|general|databases?)$/, "").split(" "), has = new Set([...ws, ...ws.map((w) => w.replace(/s$/, ""))]);
  if (/^(explain|define|describe|tell)\b/.test(tidy(said)) || /\b(mean|meaning)\b/.test(t)) has.add("what");
  let best: { answer: string; n: number } | null = null;
  for (const e of ENTRIES) {
    if (e.need.length <= (best?.n ?? 0) || !e.need.every((o) => o.some((w) => has.has(w)))) continue;
    const used = new Set(e.need.flat());
    if (ws.filter((w) => !FREE.has(w) && !used.has(w) && !used.has(w.replace(/s$/, "")) && !/^\d+$/.test(w)).length) continue;
    best = { answer: e.answer, n: e.need.length };
  }
  return best?.answer ?? null;
}

// NHR: things that change, which an offline caddy must not state as if it knew
const CHANGES = /\b(president|prime minister|king|queen|sultan|agong|ceo|minister|governor|mayor|champion|world number one|number one (golfer|player)|richest|population|stock|share price|price|cost|exchange rate|(ringgit|dollars?|euros?|pounds?|taka|rupees?|yen|baht) (in|to|into)|bitcoin|crypto|ringgit to|news|headlines|happening in the world|latest|newest|current|currently|right now|this week|last night|yesterday s (game|match)|score of the (game|match)|who (is winning|won (the )?(game|match|election|last|this|yesterday|masters|open|us open|pga|ryder|league|champions))|election|traffic|flight|trending|tiktok|movie(s)? (out|showing)|schedule|world cup$|world cup winner)\b/;
// NHR: true when the honest answer is that it may have changed
export const mayHaveChanged = (said: string): boolean => { const t = tidy(said); return /^(who|what|whats|how|when|which|is|are|did|tell me|give me|any)\b/.test(t) && CHANGES.test(t); };
