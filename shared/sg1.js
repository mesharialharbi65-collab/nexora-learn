// SuperGoal 1 (first intermediate) — content written by Nexora from the unit vocabulary and grammar.
// words: [english, arabic, picture]  picture = emoji | '#text' (number/text card) | '@#hex' (color swatch) | null
// sents: [english, arabic]           short sentences for listening and sentence building
// gram:  {q: stem with ___, h: arabic hint, o: options, a: right index, e: arabic explanation}

export const UNITS = [
{ n:1, t:'Good Morning!', ar:'التحيات والتعارف', icon:'🌅',
  words:[['student','طالب','🧑‍🎓'],['teacher','معلّم','🧑‍🏫'],['father','أب','👨'],['mother','أم','👩'],['family','عائلة','👪'],['morning','صباح','🌅'],['evening','مساء','🌆'],['night','ليل','🌙'],['book','كتاب','📕'],['pencil','قلم رصاص','✏️'],['backpack','حقيبة ظهر','🎒'],['notebook','دفتر','📓']],
  sents:[['Good morning, teacher.','صباح الخير يا أستاذ.'],['My name is Ali.','اسمي علي.'],['Nice to meet you.','تشرفت بمعرفتك.'],['This is my friend.','هذا صديقي.'],['How are you?','كيف حالك؟']],
  gram:[
    {q:'I ___ a student.', o:['am','is','are','be'], a:0, e:'مع I نستخدم am.'},
    {q:'She ___ my teacher.', o:['is','am','are','be'], a:0, e:'مع She و He نستخدم is.'},
    {q:'They ___ my friends.', o:['are','is','am','be'], a:0, e:'مع They نستخدم are.'},
    {q:'This is my sister. ___ name is Noura.', o:['Her','His','Their','Your'], a:0, e:'للأنثى نقول Her.'},
    {q:'This is my brother. ___ name is Fahad.', o:['His','Her','Their','Our'], a:0, e:'للذكر نقول His.'},
    {q:'It is 7 a.m. Good ___!', o:['morning','night','evening','afternoon'], a:0, e:'الساعة ٧ الصبح نقول Good morning.'}
  ]},
{ n:2, t:'What Day Is Today?', ar:'الأيام والأرقام', icon:'📅',
  words:[['cat','قطة','🐱'],['thirteen','ثلاثة عشر','#13'],['twenty','عشرون','#20'],['fifty','خمسون','#50'],['one hundred','مئة','#100'],['first','الأول','#1st'],['second','الثاني','#2nd'],['third','الثالث','#3rd'],['Sunday','الأحد',null],['Friday','الجمعة',null],['March','مارس',null],['September','سبتمبر',null]],
  sents:[['What day is today?','وش اليوم؟'],['Today is Sunday.','اليوم الأحد.'],['How old are you?','كم عمرك؟'],['I am thirteen years old.','عمري ثلاثة عشر سنة.'],['My birthday is in May.','عيد ميلادي في شهر مايو.']],
  gram:[
    {q:'My birthday is ___ March.', o:['in','on','at','to'], a:0, e:'مع الشهور نستخدم in.'},
    {q:'The test is ___ Sunday.', o:['on','in','at','to'], a:0, e:'مع الأيام نستخدم on.'},
    {q:'___ old are you?', o:['How','What','When','Who'], a:0, e:'نسأل عن العمر بـ How old.'},
    {q:'___ is your birthday? In May.', o:['When','How','Who','Where'], a:0, e:'نسأل عن الوقت بـ When.'},
    {q:'January is the ___ month of the year.', o:['first','one','second','third'], a:0, e:'يناير هو الشهر الأول: first.'},
    {q:'They are my cousins. ___ house is big.', o:['Their','Our','His','Her'], a:0, e:'لجماعة الغائبين نقول Their.'}
  ]},
{ n:3, t:'What’s That?', ar:'وش هذا؟', icon:'🦕',
  words:[['airplane','طائرة','✈️'],['bicycle','دراجة','🚲'],['camera','كاميرا','📷'],['car','سيارة','🚗'],['diamond','ألماس','💎'],['dinosaur','ديناصور','🦕'],['egg','بيضة','🥚'],['fish','سمكة','🐟'],['key','مفتاح','🔑'],['headphones','سماعات','🎧'],['painting','لوحة','🖼️'],['radio','راديو','📻'],['telephone','هاتف','☎️'],['television','تلفاز','📺'],['toy','لعبة','🧸'],['watch','ساعة يد','⌚']],
  sents:[['What is this?','وش هذا؟'],['It is a key.','هذا مفتاح.'],['These are my headphones.','هذي سماعاتي.'],['That is a famous painting.','هذيك لوحة مشهورة.'],['Please don’t touch the diamond.','لو سمحت لا تلمس الألماس.']],
  gram:[
    {q:'___ is a key.', h:'(قريب ومفرد)', o:['This','These','Those','They'], a:0, e:'للمفرد القريب نقول This.'},
    {q:'___ are my headphones.', h:'(قريبة وجمع)', o:['These','This','That','It'], a:0, e:'للجمع القريب نقول These.'},
    {q:'Look at ___ airplane in the sky!', h:'(بعيد ومفرد)', o:['that','these','those','they'], a:0, e:'للمفرد البعيد نقول that.'},
    {q:'It is ___ egg.', o:['an','a','two','these'], a:0, e:'قبل الكلمة اللي تبدأ بحرف علة (a e i o u) نقول an.'},
    {q:'It is ___ camera.', o:['a','an','these','those'], a:0, e:'قبل الكلمة اللي تبدأ بحرف ساكن نقول a.'},
    {q:'___ touch the painting, please.', o:['Don’t','Doesn’t','Not','No'], a:0, e:'للنهي نقول Don’t قبل الفعل.'}
  ]},
{ n:4, t:'Around the World', ar:'حول العالم', icon:'🌍',
  words:[['Saudi Arabia','السعودية','🇸🇦'],['Egypt','مصر','🇪🇬'],['Jordan','الأردن','🇯🇴'],['Oman','عُمان','🇴🇲'],['Canada','كندا','🇨🇦'],['Brazil','البرازيل','🇧🇷'],['China','الصين','🇨🇳'],['France','فرنسا','🇫🇷'],['Spain','إسبانيا','🇪🇸'],['Mexico','المكسيك','🇲🇽'],['Australia','أستراليا','🇦🇺'],['bus','حافلة','🚌']],
  sents:[['Where are you from?','من وين أنت؟'],['I am from Saudi Arabia.','أنا من السعودية.'],['I am Saudi.','أنا سعودي.'],['She is from Egypt.','هي من مصر.'],['Riyadh is the capital of Saudi Arabia.','الرياض عاصمة السعودية.']],
  gram:[
    {q:'He is from Brazil. He is ___.', o:['Brazilian','Brazil','Spanish','Chinese'], a:0, e:'الجنسية من البرازيل: Brazilian.'},
    {q:'She is from China. She is ___.', o:['Chinese','China','French','Mexican'], a:0, e:'الجنسية من الصين: Chinese.'},
    {q:'___ are you from? I’m from Jordan.', o:['Where','What','How','Who'], a:0, e:'نسأل عن المكان بـ Where.'},
    {q:'I live ___ Riyadh.', o:['in','on','from','under'], a:0, e:'مع المدن نستخدم in.'},
    {q:'My house is ___ King Fahd Street.', o:['on','from','of','to'], a:0, e:'مع اسم الشارع نستخدم on.'},
    {q:'Are you from Oman? Yes, I ___.', o:['am','is','are','do'], a:0, e:'الجواب المختصر مع I: Yes, I am.'}
  ]},
{ n:5, t:'Families, Families', ar:'العائلة', icon:'👨‍👩‍👧‍👦',
  words:[['grandfather','جد','👴'],['grandmother','جدة','👵'],['baby','طفل رضيع','👶'],['brother','أخ','👦'],['sister','أخت','👧'],['child','طفل','🧒'],['family','عائلة','👨‍👩‍👧‍👦'],['uncle','عم أو خال',null],['aunt','عمة أو خالة',null],['cousin','ابن العم أو الخال',null],['son','ابن',null],['daughter','ابنة',null]],
  sents:[['I have two brothers.','عندي أخوين.'],['My father has a big family.','أبوي عنده عائلة كبيرة.'],['How many sisters do you have?','كم أخت عندك؟'],['She is my aunt.','هي عمتي.'],['My grandparents live in Taif.','جدي وجدتي يسكنون في الطائف.']],
  gram:[
    {q:'My mother’s brother is my ___.', o:['uncle','aunt','cousin','sister'], a:0, e:'أخو الأم هو الخال: uncle.'},
    {q:'My uncle’s son is my ___.', o:['cousin','brother','uncle','father'], a:0, e:'ولد العم أو الخال هو cousin.'},
    {q:'I ___ three sisters.', o:['have','has','am','is'], a:0, e:'مع I نستخدم have.'},
    {q:'She ___ a new bicycle.', o:['has','have','am','are'], a:0, e:'مع She و He نستخدم has.'},
    {q:'One child, two ___.', o:['children','childs','childes','child'], a:0, e:'جمع child شاذ: children.'},
    {q:'___ brothers do you have?', o:['How many','How old','Who','Where'], a:0, e:'نسأل عن العدد بـ How many.'}
  ]},
{ n:6, t:'Is There a View?', ar:'البيت وغرفه', icon:'🏠',
  words:[['bed','سرير','🛏️'],['sofa','كنبة','🛋️'],['chair','كرسي','🪑'],['mirror','مرآة','🪞'],['shower','دُش','🚿'],['bathtub','حوض استحمام','🛁'],['door','باب','🚪'],['window','نافذة','🪟'],['laptop','لابتوب','💻'],['house','بيت','🏠'],['flower','وردة','🌸'],['tree','شجرة','🌳'],['motorcycle','دراجة نارية','🏍️']],
  sents:[['There is a sofa in the living room.','فيه كنبة في الصالة.'],['There are two beds in my bedroom.','فيه سريرين في غرفتي.'],['Is there a garden?','فيه حديقة؟'],['The cat is under the table.','القطة تحت الطاولة.'],['The laptop is on the desk.','اللابتوب على المكتب.']],
  gram:[
    {q:'There ___ a lamp on the table.', o:['is','are','am','be'], a:0, e:'للمفرد نقول There is.'},
    {q:'There ___ three chairs in the kitchen.', o:['are','is','am','be'], a:0, e:'للجمع نقول There are.'},
    {q:'___ there a pool? Yes, there is.', o:['Is','Are','Am','Does'], a:0, e:'السؤال عن المفرد: Is there…?'},
    {q:'The ball is ___ the bed.', h:'(تحت)', o:['under','on','behind','in'], a:0, e:'تحت = under.'},
    {q:'The car is in the ___.', o:['garage','kitchen','bathroom','bedroom'], a:0, e:'السيارة مكانها الكراج: garage.'},
    {q:'We cook in the ___.', o:['kitchen','bedroom','garage','bathroom'], a:0, e:'الطبخ في المطبخ: kitchen.'}
  ],
  prep:true },
{ n:7, t:'Where Do You Live?', ar:'الحي والأماكن', icon:'🏙️',
  words:[['airport','مطار','🛫'],['bank','بنك','🏦'],['hospital','مستشفى','🏥'],['post office','مكتب البريد','🏤'],['park','حديقة عامة','🏞️'],['restaurant','مطعم','🍽️'],['supermarket','سوبرماركت','🛒'],['pharmacy','صيدلية','💊'],['bus stop','موقف الحافلة','🚏'],['mall','مول','🛍️'],['turn left','لف يسار','⬅️'],['turn right','لف يمين','➡️'],['go straight','امش على طول','⬆️']],
  sents:[['Where do you live?','وين تسكن؟'],['The bank is next to the park.','البنك جنب الحديقة.'],['Turn left at the corner.','لف يسار عند الزاوية.'],['The mall is far from my house.','المول بعيد عن بيتي.'],['Go straight and turn right.','امش على طول ولف يمين.']],
  gram:[
    {q:'The pharmacy is ___ the bank and the mall.', o:['between','next','near','far'], a:0, e:'بين شيئين = between … and …'},
    {q:'The park is ___ to the hospital.', o:['next','near','between','across'], a:0, e:'جنب = next to.'},
    {q:'Riyadh is ___ than Dammam.', o:['bigger','big','biggest','more big'], a:0, e:'المقارنة بين شيئين: bigger than.'},
    {q:'This is the ___ mall in the city.', o:['biggest','bigger','big','more big'], a:0, e:'الأكبر من الكل: the biggest.'},
    {q:'___ do I get to the airport?', o:['How','What','Who','When'], a:0, e:'نسأل عن الطريق بـ How do I get to…?'},
    {q:'___ left at the bank.', o:['Turn','Turns','Turning','Turned'], a:0, e:'الأمر يبدأ بالفعل كما هو: Turn.'}
  ]},
{ n:8, t:'What Are You Doing?', ar:'وش تسوي الحين؟', icon:'📖',
  words:[['read','يقرأ','📖'],['write','يكتب','✍️'],['sandwich','ساندويتش','🥪'],['magazine','مجلة','📰'],['text message','رسالة نصية','💬'],['call','يتصل','📞'],['play football','يلعب كورة','⚽'],['drink','يشرب','🥤'],['watch TV','يشوف التلفزيون','📺'],['listen to music','يسمع','🎶']],
  sents:[['What are you doing?','وش تسوي؟'],['I am reading a magazine.','أقرأ مجلة.'],['They are playing football.','هم يلعبون كورة.'],['He is eating a sandwich.','هو ياكل ساندويتش.'],['Would you like a drink?','تبي تشرب شي؟']],
  gram:[
    {q:'I am ___ a book now.', o:['reading','read','reads','to read'], a:0, e:'الحاضر المستمر: am + فعل ينتهي بـ ing.'},
    {q:'They ___ watching TV right now.', o:['are','is','am','be'], a:0, e:'مع They نستخدم are + ing.'},
    {q:'She is ___ her friend.', o:['calling','call','calls','called'], a:0, e:'بعد is نحط الفعل مع ing.'},
    {q:'What ___ he doing?', o:['is','are','am','do'], a:0, e:'مع he نستخدم is.'},
    {q:'I would like ___ go to the mall.', o:['to','at','for','in'], a:0, e:'would like to + الفعل.'},
    {q:'He ___ swimming right now.', o:['is','are','am','be'], a:0, e:'مع He نستخدم is + ing.'}
  ]},
{ n:9, t:'What Do You Do?', ar:'المهن', icon:'🧑‍⚕️',
  words:[['doctor','طبيب','🧑‍⚕️'],['chef','طبّاخ','🧑‍🍳'],['mechanic','ميكانيكي','🧑‍🔧'],['teacher','معلّم','🧑‍🏫'],['carpenter','نجّار','🪚'],['lawyer','محامي','⚖️'],['website designer','مصمم مواقع','🧑‍💻'],['newspaper','جريدة','🗞️'],['job','وظيفة','💼'],['farmer','مزارع','🧑‍🌾']],
  sents:[['What do you do?','وش تشتغل؟'],['I am a doctor.','أنا طبيب.'],['He works in a hospital.','هو يشتغل في مستشفى.'],['A chef cooks food.','الطبّاخ يطبخ الأكل.'],['She designs websites.','هي تصمم مواقع.']],
  gram:[
    {q:'He ___ in a clinic.', o:['works','work','working','worked'], a:0, e:'المضارع البسيط مع He: نضيف s.'},
    {q:'A mechanic ___ cars.', o:['repairs','repair','repairing','to repair'], a:0, e:'مع المفرد الغائب نضيف s: repairs.'},
    {q:'___ do you do? I’m a teacher.', o:['What','Where','How','Who'], a:0, e:'نسأل عن المهنة بـ What do you do?'},
    {q:'She ___ cook. She is a doctor.', o:['doesn’t','don’t','isn’t','not'], a:0, e:'النفي مع She: doesn’t + الفعل.'},
    {q:'I like math ___ it is easy.', o:['because','so','or','then'], a:0, e:'للسبب نستخدم because.'},
    {q:'My father ___ a bus.', o:['drives','drive','driving','to drive'], a:0, e:'مع My father نضيف s: drives.'}
  ]},
{ n:10, t:'What’s School Like?', ar:'المدرسة والمواد', icon:'🔬',
  words:[['math','رياضيات','➗'],['science','علوم','🔬'],['art','فنون','🎨'],['history','تاريخ','📜'],['geography','جغرافيا','🗺️'],['English','إنجليزي','🔤'],['computer science','حاسب آلي','💻'],['basketball','كرة السلة','🏀'],['volleyball','كرة الطائرة','🏐'],['glasses','نظارة','👓'],['tall','طويل',null],['friendly','ودود',null]],
  sents:[['What’s your favorite subject?','وش مادتك المفضلة؟'],['My favorite subject is science.','مادتي المفضلة العلوم.'],['He is tall and has black hair.','هو طويل وشعره أسود.'],['Our teacher is very friendly.','أستاذنا ودود جدًا.'],['I am interested in history.','أنا مهتم بالتاريخ.']],
  gram:[
    {q:'She ___ long black hair.', o:['has','have','is','are'], a:0, e:'لوصف الشعر نستخدم has مع She.'},
    {q:'He is very ___. He knows a lot.', o:['intelligent','boring','short','strict'], a:0, e:'يعرف كثير = ذكي: intelligent.'},
    {q:'The film was ___. I fell asleep.', o:['boring','bored','interesting','interested'], a:0, e:'الشي الممل نوصفه بـ boring.'},
    {q:'I am ___ in art.', o:['interested','interesting','interest','interests'], a:0, e:'الشخص المهتم: interested in.'},
    {q:'What ___ he look like?', o:['does','do','is','are'], a:0, e:'What does he look like? للسؤال عن الشكل.'},
    {q:'Science is ___ interesting.', o:['really','much','many','lots'], a:0, e:'really تقوّي الصفة: really interesting.'}
  ]},
{ n:11, t:'What Time Do You Get Up?', ar:'الوقت والروتين', icon:'⏰',
  words:[['seven o’clock','الساعة سبعة','🕖'],['three o’clock','الساعة ثلاثة','🕒'],['ten o’clock','الساعة عشرة','🕙'],['breakfast','فطور','🍳'],['lunch','غداء','🍱'],['dinner','عشاء','🍲'],['get up','يصحى','⏰'],['go to bed','ينام','🛌'],['brush my teeth','أفرّش أسناني','🪥'],['karate','كاراتيه','🥋']],
  sents:[['What time do you get up?','متى تصحى؟'],['I get up at six o’clock.','أصحى الساعة ستة.'],['I always eat breakfast.','دايم أفطر.'],['She never drinks coffee.','هي أبدًا ما تشرب قهوة.'],['He usually goes to bed at ten.','هو عادةً ينام الساعة عشرة.']],
  gram:[
    {q:'I get up ___ six o’clock.', o:['at','in','on','to'], a:0, e:'مع الساعة نستخدم at.'},
    {q:'We have lunch ___ the afternoon.', o:['in','at','on','to'], a:0, e:'مع the morning و the afternoon نستخدم in.'},
    {q:'There is no school ___ Friday.', o:['on','in','at','to'], a:0, e:'مع الأيام نستخدم on.'},
    {q:'She ___ goes to bed late.', h:'(أبدًا)', o:['never','always','usually','sometimes'], a:0, e:'أبدًا = never.'},
    {q:'He usually ___ up early.', o:['gets','get','getting','got'], a:0, e:'مع He في المضارع البسيط نضيف s.'},
    {q:'___ does she wake up? At 6 a.m.', o:['What time','Where','How many','Who'], a:0, e:'نسأل عن الساعة بـ What time.'}
  ]},
{ n:12, t:'What Can You Do There?', ar:'الأنشطة والرياضات', icon:'🏖️',
  words:[['swim','يسبح','🏊'],['ride a bike','يركب دراجة','🚴'],['ride a horse','يركب خيل','🏇'],['play tennis','يلعب تنس','🎾'],['play golf','يلعب قولف','⛳'],['fish','يصطاد سمك','🎣'],['climb','يتسلق','🧗'],['dive','يغوص','🤿'],['sail','يبحر','⛵'],['ice-skate','يتزلج على الجليد','⛸️'],['beach','شاطئ','🏖️'],['hotel','فندق','🏨']],
  sents:[['What can you do there?','وش تقدر تسوي هناك؟'],['You can swim in the ocean.','تقدر تسبح في المحيط.'],['I can’t ride a horse.','ما أقدر أركب خيل.'],['Can you play tennis?','تعرف تلعب تنس؟'],['We like going to the beach.','نحب نروح الشاطئ.']],
  gram:[
    {q:'I ___ swim. I’m a good swimmer.', o:['can','can’t','am','do'], a:0, e:'أقدر = can.'},
    {q:'He ___ ride a bike. He’s only two.', o:['can’t','can','does','is'], a:0, e:'عمره سنتين، ما يقدر: can’t.'},
    {q:'___ you dive? Yes, I can.', o:['Can','Do','Are','Is'], a:0, e:'الجواب Yes, I can يعني السؤال بـ Can.'},
    {q:'She likes ___ golf.', o:['playing','play','plays','played'], a:0, e:'بعد like نحط الفعل مع ing.'},
    {q:'They want ___ to the beach.', o:['to go','going','go','goes'], a:0, e:'بعد want نحط to + الفعل.'},
    {q:'You can sleep in the ___.', o:['hotel','beach','ocean','airport'], a:0, e:'النوم في الفندق: hotel.'}
  ]},
{ n:13, t:'What Are You Going to Wear There?', ar:'الملابس والألوان', icon:'👕',
  words:[['shirt','قميص','👕'],['jeans','جينز','👖'],['dress','فستان','👗'],['coat','معطف','🧥'],['scarf','وشاح','🧣'],['gloves','قفازات','🧤'],['socks','شراريب','🧦'],['sneakers','جزمة رياضية','👟'],['boots','بوت','👢'],['tie','كرفتة','👔'],['red','أحمر','@#e53935'],['green','أخضر','@#43a047'],['purple','بنفسجي','@#8e24aa'],['orange','برتقالي','@#fb8c00']],
  sents:[['What are you going to wear?','وش بتلبس؟'],['I am going to wear my thobe.','بلبس ثوبي.'],['It is cold. Wear a coat.','الجو بارد. البس معطف.'],['My new sneakers are white.','جزمتي الرياضية الجديدة بيضاء.'],['What color are your boots?','وش لون البوت حقك؟']],
  gram:[
    {q:'I am going ___ wear a jacket.', o:['to','for','at','in'], a:0, e:'be going to + الفعل للمستقبل.'},
    {q:'She ___ going to visit Abha.', o:['is','are','am','be'], a:0, e:'مع She نقول is going to.'},
    {q:'We are going to travel ___ week.', o:['next','last','yesterday','ago'], a:0, e:'للمستقبل نقول next week.'},
    {q:'It is cold. Put on your ___.', o:['gloves','sandals','shorts','T-shirt'], a:0, e:'في البرد نلبس gloves.'},
    {q:'They ___ going to buy new shoes.', o:['are','is','am','be'], a:0, e:'مع They نقول are going to.'},
    {q:'What ___ is your shirt? It’s blue.', o:['color','time','day','many'], a:0, e:'نسأل عن اللون بـ What color.'}
  ]},
{ n:14, t:'Let’s Celebrate', ar:'الاحتفالات', icon:'🎆',
  words:[['fireworks','ألعاب نارية','🎆'],['gift','هدية','🎁'],['flag','علم','🇸🇦'],['card','بطاقة','💌'],['snack','وجبة خفيفة','🍿'],['celebration','احتفال','🎉'],['invitation','دعوة','✉️'],['decorate','يزيّن','🎊'],['Eid','العيد','🌙'],['neighbor','جار','🏘️']],
  sents:[['Let’s celebrate National Day!','يلا نحتفل باليوم الوطني!'],['We decorate our house for Eid.','نزيّن بيتنا للعيد.'],['I want to give him a gift.','أبي أعطيه هدية.'],['You should visit your grandparents.','لازم تزور جدك وجدتك.'],['Sounds great!','فكرة حلوة!']],
  gram:[
    {q:'This gift is for my mother. I’m giving it to ___.', o:['her','she','him','them'], a:0, e:'بعد الفعل أو to نستخدم her للأنثى.'},
    {q:'Ali is my friend. I invite ___ every Eid.', o:['him','he','his','them'], a:0, e:'ضمير المفعول للذكر: him.'},
    {q:'Let’s ___ the house!', o:['decorate','decorates','decorating','to decorate'], a:0, e:'بعد Let’s نحط الفعل كما هو.'},
    {q:'You ___ be kind to your neighbors.', o:['should','shouldn’t','mustn’t','can’t'], a:0, e:'للنصيحة الحلوة نقول should.'},
    {q:'You ___ run in the classroom. It’s dangerous.', o:['mustn’t','must','should','can'], a:0, e:'للمنع نقول mustn’t.'},
    {q:'I need ___ buy a card.', o:['to','for','at','in'], a:0, e:'need to + الفعل.'}
  ]},
{ n:15, t:'Then and Now', ar:'زمان والحين', icon:'🏙️',
  words:[['skyscraper','ناطحة سحاب','🏙️'],['football striker','مهاجم','⚽'],['celebrity','شخص مشهور','⭐'],['tournament','بطولة','🏆'],['score a goal','يسجّل هدف','🥅'],['in ruins','أطلال','🏚️'],['camel','جمل','🐪'],['tent','خيمة','⛺'],['modern','حديث',null],['narrow','ضيّق',null],['crowded','مزدحم',null]],
  sents:[['Where were you born?','وين انولدت؟'],['I was born in Jeddah.','انولدت في جدة.'],['There were no skyscrapers then.','ما كان فيه ناطحات سحاب وقتها.'],['The streets were narrow.','الشوارع كانت ضيقة.'],['He was a famous football player.','كان لاعب كورة مشهور.']],
  gram:[
    {q:'I ___ born in 2013.', o:['was','were','am','is'], a:0, e:'انولدت = I was born.'},
    {q:'They ___ at home yesterday.', o:['were','was','are','is'], a:0, e:'الماضي مع They: were.'},
    {q:'There ___ a small market here in 1980.', o:['was','were','is','are'], a:0, e:'الماضي للمفرد: There was.'},
    {q:'In the past, there ___ many old houses.', o:['were','was','is','be'], a:0, e:'الماضي للجمع: There were.'},
    {q:'___ were you born? In Dammam.', o:['Where','When','Who','What'], a:0, e:'الجواب مكان، فالسؤال Where.'},
    {q:'He ___ a famous striker ten years ago.', o:['was','were','is','be'], a:0, e:'ten years ago ماضي: was.'}
  ]},
{ n:16, t:'What Did You Do Last Week?', ar:'وش سويت الأسبوع اللي فات؟', icon:'🎢',
  words:[['rice','رز','🍚'],['spicy','حار','🌶️'],['console','جهاز ألعاب','🎮'],['accident','حادث','💥'],['race','سباق','🏁'],['suitcase','شنطة سفر','🧳'],['aquarium','حوض أسماك','🐠'],['amusement park','مدينة ملاهي','🎢'],['video arcade','صالة ألعاب','🕹️'],['beach volleyball','كرة طائرة شاطئية','🏐']],
  sents:[['What did you do last weekend?','وش سويت آخر الأسبوع؟'],['I visited my grandparents.','زرت جدي وجدتي.'],['We went to the beach yesterday.','رحنا الشاطئ أمس.'],['She ate spicy rice.','هي أكلت رز حار.'],['We had a great time.','استانسنا مرة.']],
  gram:[
    {q:'Yesterday, I ___ football.', o:['played','play','plays','playing'], a:0, e:'الماضي المنتظم: نضيف ed.'},
    {q:'We ___ to the mall last night.', o:['went','go','goes','going'], a:0, e:'ماضي go شاذ: went.'},
    {q:'She ___ a cake last week.', o:['made','make','makes','making'], a:0, e:'ماضي make شاذ: made.'},
    {q:'___ you watch the match yesterday?', o:['Did','Do','Does','Are'], a:0, e:'السؤال في الماضي يبدأ بـ Did.'},
    {q:'I didn’t ___ my homework.', o:['do','did','does','doing'], a:0, e:'بعد didn’t الفعل يرجع لأصله.'},
    {q:'He ___ home last weekend.', o:['stayed','stay','stays','staying'], a:0, e:'الماضي المنتظم: stayed.'}
  ]}
];

// Prepositions scene (unit 6): where is the cat?
export const PREPS = [
  ['in','في / داخل'],['on','على / فوق'],['under','تحت'],['behind','ورا'],['in front of','قدّام'],['next to','جنب']
];

export const prepSentence = p => `The cat is ${p} the box.`;

// full sentence of a grammar question
export const fullSentence = g => g.q.replace('___', g.o[g.a]);

// every English text that has its own recorded clip
export function allClipTexts(){
  const set = new Set();
  for (const u of UNITS){
    u.words.forEach(w => set.add(w[0]));
    u.sents.forEach(s => set.add(s[0]));
    u.gram.forEach(g => { g.o.forEach(o => set.add(o)); set.add(fullSentence(g)); });
  }
  PREPS.forEach(p => set.add(p[0]));
  PREPS.forEach(p => set.add(prepSentence(p[0])));
  return [...set];
}

// file id for a text (stable, readable)
export function clipId(t){
  return t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,60);
}
