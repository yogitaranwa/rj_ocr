/*!
 * rj_ocr / dictionary.js
 * Rajasthani (Marwari) starter lexicon with Hindi + English glosses.
 *
 * One entry per line:  word | hindi meaning | category | english gloss
 * Edit freely, or add words inside the app ("मेरे शब्द"). Lines starting
 * with # are ignored. The app exports the whole list as dictionary.json.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.RJDict = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var RAW = `
# ---------- अभिवादन / greetings ----------
खम्मा|नमस्ते|greet|hello
खम्मा घणी|बहुत नमस्ते|greet|a warm hello
राम राम|नमस्ते (पारंपरिक)|greet|traditional greeting
जय राम जी|नमस्ते (सम्मान सहित)|greet|respectful greeting
सा|हाँ / स्वीकार (सम्मान में)|greet|yes, sir (respectful)
सांई|स्वामी / सम्मान से संबोधन|greet|sir, master
पधारो|पधारिए, आइए|greet|please come
पधारो म्हारे देस|हमारे देश में आइए (पर्यटन नारा)|greet|welcome to my land
स्वागत|स्वागत|greet|welcome
धन्यवाद|धन्यवाद|greet|thank you
आभार|आभार, कृतज्ञता|greet|gratitude
मेहमाननवाजी|मेहमानों की सेवा|greet|hospitality
अलविदा|विदा|greet|goodbye
सुप्रभात|सुप्रभात|greet|good morning
शुभ सिंझ्या|शुभ संध्या|greet|good evening
जय जिनेंद्र|जैन अभिवादन|greet|Jain greeting
घणी खम्मा|बहुत नमस्ते|greet|many greetings
माफ करो|क्षमा करें|greet|sorry, forgive me
कृपया|कृपया|greet|please
बैठो|बैठिए|greet|please sit
कोई बात कोनी|कोई बात नहीं|greet|never mind

# ---------- परिवार / family ----------
म्हारो|मेरा|pron|my
थारो|तेरा / आपका|pron|your
म्हारै|मेरे (बहुवचन/संबंध)|pron|my, mine
थारै|तेरे|pron|yours
म्हे|हम|pron|we
थे|तुम, आप|pron|you
हूं|मैं|pron|I
हुं|मैं|pron|I
वो|वह|pron|he, she, that
उण|उसने|pron|by him, by her
वे|वे|pron|they
अपा|हम (अपने)|pron|we ourselves
म्है|हमने|pron|by us
बाप|पिता|family|father
मां|माता|family|mother
माई|माँ|family|mother
बेटो|पुत्र|family|son
बेटी|पुत्री|family|daughter
भाई|भाई|family|brother
बहन|बहन|family|sister
दादो|दादा|family|grandfather
दादी|दादी|family|grandmother
नानो|नाना|family|maternal grandfather
नानी|नानी|family|maternal grandmother
चाचो|चाचा|family|uncle (father's younger brother)
काको|ताऊ|family|uncle (father's elder brother)
मामो|मामा|family|maternal uncle
मौसी|मौसी|family|maternal aunt
पुत्र|पुत्र|family|son
बहू|पुत्रवधू|family|daughter-in-law
जवाई|दामाद|family|son-in-law
सास|सास|family|mother-in-law
ससुरो|ससुर|family|father-in-law
नातो|रिश्ता|family|relation
कुटुम|कुटुंब, परिवार|family|kin, family
परिवार|परिवार|family|family
बीरो|भाई (प्यार से)|family|brother (affectionate)
छोरो|लड़का|family|boy
छोरी|लड़की|family|girl
बाळक|बच्चा|family|child
जोरू|पत्नी|family|wife
घरवाळो|पति|family|husband
सगो|सगा, अपना|family|own, close relation
सगां|सगे-संबंधी|family|relatives
बिरादरी|बिरादरी|family|community

# ---------- प्रश्न / questions ----------
कांई|क्या|question|what
कुण|कौन|question|who
कुणसो|कौन-सा|question|which one
कुणसी|कौन-सी|question|which one (f.)
कठै|कहाँ|question|where
कदै|कब|question|when
क्यूँ|क्यों|question|why
कित्ता|कितना|question|how much
कितरा|कितने|question|how many
कीं|क्यों (वैकल्पिक)|question|why
किकरै|कैसे|question|how
कांई करै|क्या करें|question|what to do
हां|हाँ|question|yes
कोनी|नहीं|question|no, not
कोइ|कोई|question|someone
कांई भी|कुछ भी|question|anything

# ---------- संख्या / numbers ----------
सून्य|शून्य|num|zero
एक|एक|num|one
बे|दो|num|two
तीन|तीन|num|three
चार|चार|num|four
पांच|पाँच|num|five
छ|छह|num|six
छे|छह|num|six
सात|सात|num|seven
आठ|आठ|num|eight
नो|नौ|num|nine
दस|दस|num|ten
इग्यारा|ग्यारह|num|eleven
बारा|बारह|num|twelve
तेरा|तेरह|num|thirteen
चौदा|चौदह|num|fourteen
पंदरा|पंद्रह|num|fifteen
सोळा|सोलह|num|sixteen
सतरा|सत्रह|num|seventeen
अठारा|अठारह|num|eighteen
उघणीस|उन्नीस|num|nineteen
बीस|बीस|num|twenty
तीस|तीस|num|thirty
चाळीस|चालीस|num|forty
पचास|पचास|num|fifty
साठ|साठ|num|sixty
सत्तर|सत्तर|num|seventy
सिंतर|अस्सी|num|eighty
अस्सी|अस्सी|num|eighty
नब्बै|नब्बे|num|ninety
सो|सौ|num|hundred
हजार|हज़ार|num|thousand
लाख|लाख|num|lakh
करौड़|करोड़|num|crore
पैलो|पहला|num|first
दूजो|दूसरा|num|second
तीजो|तीसरा|num|third
आधो|आधा|num|half
पूरो|पूरा|num|whole, full

# ---------- खाण-पाण / food ----------
पाणी|पानी|food|water
रोटी|रोटी|food|flatbread
बाटी|बाटी|food|baked wheat ball
सोगरो|सोगरा (बाजरे का मोटा रोट)|food|thick millet bread
बाणी|बाजरे की रोटी|food|millet bread
भुजिया|भुजिया|food|fried snack mix
रसगुल्ला|रसगुल्ला|food|rasgulla
जीमणो|भोजन करना|food|to eat a meal
जीमण|भोजन|food|meal
खाण-पाण|खाना-पीना|food|food and drink
खीर|खीर|food|rice pudding
दाल|दाल|food|lentils
चूरमो|चूरमा|food|crumbled bread with ghee and sugar
गेहूं|गेहूँ|food|wheat
बाजरो|बाजरा|food|millet
चावल|चावल|food|rice
दूध|दूध|food|milk
दही|दही|food|curd
घी|घी|food|clarified butter
चीनी|चीनी|food|sugar
गुड़|गुड़|food|jaggery
नमक|नमक|food|salt
मिर्च|मिर्च|food|chili
हींग|हींग|food|asafoetida
जीरो|जीरा|food|cumin
धनिया|धनिया|food|coriander
प्याज|प्याज|food|onion
लहसुन|लहसुन|food|garlic
आलू|आलू|food|potato
साग|साग|food|greens
कढ़ी|कढ़ी|food|curd curry
पापड़|पापड़|food|papad
अचार|अचार|food|pickle
मिठाई|मिठाई|food|sweet
लापसी|लापसी|food|sweet porridge
सेव|सेव|food|fried gram noodles
मालपुआ|मालपुआ|food|sweet pancake
थाली|थाली|food|plate
कटोरो|कटोरा|food|bowl
गिलास|गिलास|food|glass
चूल्हो|चूल्हा|food|stove
रसोई|रसोई|food|kitchen
स्वाद|स्वाद|food|taste
चोखो|स्वादिष्ट|food|tasty
नमकीन|नमकीन|food|savoury
तीखो|तीखा|food|spicy
मीठो|मीठा|food|sweet

# ---------- रंग / colours ----------
रंग|रंग|color|colour
काळो|काला|color|black
धोळो|सफ़ेद|color|white
सफेद|सफ़ेद|color|white
रातौ|लाल|color|red
लाल|लाल|color|red
कसुम्बो|गहरा लाल|color|deep red
पीळो|पीला|color|yellow
निलो|नीला|color|blue
फिरोजी|फ़िरोज़ी|color|turquoise
रानी|रानी (गुलाबी)|color|magenta pink
लिलो|हरा|color|green
हर्यो|हरा|color|green
आस्मानी|आसमानी|color|sky blue
फिको|हल्का|color|pale, light
गहरो|गहरा|color|deep, dark
चटक|चटक (भड़कीला)|color|bright
चमकीलो|चमकीला|color|shiny
नारंगी|नारंगी|color|orange
केसरिया|केसरिया|color|saffron
बैंगणी|बैंगनी|color|purple
जामुनी|जामुनी|color|violet
रंगीलो|रंगीन|color|colourful
रंगबिरंगो|रंग-बिरंगा|color|multicoloured
भूरो|भूरा|color|brown
गुलाबी|गुलाबी|color|pink
सुनहरो|सुनहरा|color|golden
सोनारो|सुनहरा, स्वर्ण जैसा|color|golden
सोनारी|स्वर्ण जैसी, सुनहरी|color|golden (f.)
चांदी|चाँदी|color|silver

# ---------- शरीर / body ----------
हाथ|हाथ|body|hand
पैर|पैर|body|foot
आंख|आँख|body|eye
कान|कान|body|ear
नाक|नाक|body|nose
मुंडो|सिर|body|head
बाळ|बाल|body|hair
दांत|दाँत|body|tooth
जीभ|जीभ|body|tongue
पेट|पेट|body|stomach
पीठ|पीठ|body|back
छाती|छाती|body|chest
गर्दन|गर्दन|body|neck
उंगली|उँगली|body|finger
खून|खून|body|blood
हड्डी|हड्डी|body|bone
त्वचा|त्वचा|body|skin
दिल|दिल|body|heart
सांस|साँस|body|breath
आंसू|आँसू|body|tear

# ---------- मौसम / weather ----------
मौसम|मौसम|weather|weather
बरसात|बारिश|weather|rain
पाणी आयो|बारिश आई|weather|it rained
धूप|धूप|weather|sunshine
छांह|छाँव|weather|shade
लू|लू|weather|hot wind
गर्मी|गर्मी|weather|heat
सर्दी|सर्दी|weather|cold
जाड़ो|ठंड|weather|cold
आंधी|आँधी|weather|dust storm
बादळ|बादल|weather|cloud
तूफान|तूफ़ान|weather|storm
ओळा|ओला|weather|hail
कोहरो|कोहरा|weather|fog
धूल|धूल|weather|dust
रेत|रेत|weather|sand
हवा|हवा|weather|wind
सूरज|सूरज|weather|sun
चांद|चाँद|weather|moon
तारो|तारा|weather|star

# ---------- जानवर / animals ----------
ऊंट|ऊँट|animal|camel
गाय|गाय|animal|cow
बैल|बैल|animal|ox
भैंस|भैंस|animal|buffalo
बकरी|बकरी|animal|goat
भेड़|भेड़|animal|sheep
घोड़ो|घोड़ा|animal|horse
कुत्तो|कुत्ता|animal|dog
बिल्ली|बिल्ली|animal|cat
मोर|मोर|animal|peacock
कबूतर|कबूतर|animal|pigeon
कोयल|कोयल|animal|cuckoo
बाघ|बाघ|animal|tiger
शेर|शेर|animal|lion
हाथी|हाथी|animal|elephant
बंदर|बंदर|animal|monkey
सांप|साँप|animal|snake
चूहो|चूहा|animal|mouse
मछली|मछली|animal|fish
मक्खी|मक्खी|animal|fly
मच्छर|मच्छर|animal|mosquito
चींटी|चींटी|animal|ant
गधो|गधा|animal|donkey
सूअर|सूअर|animal|pig
मुर्गी|मुर्गी|animal|hen

# ---------- समय / time ----------
आज|आज|time|today
काल|कल|time|yesterday, tomorrow
अज|आज ही|time|just today
हवै|अब|time|now
हवे|अब|time|now
पैले|पहले|time|before, first
पाछै|बाद में|time|afterwards
सवेरो|सुबह|time|morning
सिंझ|शाम|time|evening
रात|रात|time|night
दुपैर|दोपहर|time|noon
दिन|दिन|time|day
महीनो|महीना|time|month
बरस|वर्ष|time|year
हफ्तो|हफ़्ता|time|week
घड़ी|घड़ी|time|moment, watch
बेर|देर, समय|time|while
जल्दी|जल्दी|time|quickly
धीरे|धीरे|time|slowly
हमेशा|हमेशा|time|always
कदी|कभी|time|ever
कदी-कदी|कभी-कभी|time|sometimes
रोज|रोज़|time|daily
अबार|फिर से|time|again
फेर|फिर|time|then, again

# ---------- क्रिया / verbs ----------
करो|करो|verb|do
करो सा|कीजिए|verb|please do
हो|हो|verb|be, happen
होयो|हुआ|verb|happened
होग्यो|हो गया|verb|is done
जाओ|जाओ|verb|go
जा|जा|verb|go
आवै|आता है|verb|comes
आयो|आया|verb|came
आणंद|आनंद|verb|joy
दे|दे|verb|give
ले|ले|verb|take
लेस्यूं|ले लूँगा|verb|I will take
देस्यूं|दे दूँगा|verb|I will give
बोलो|बोलो|verb|speak
बोलती|बोलती|verb|speaks (f.)
सुणो|सुनो|verb|listen
संभळो|सँभालो|verb|hold, manage
देखो|देखो|verb|look
समजो|समझो|verb|understand
समज्यो|समझा|verb|understood
जाणो|जानना|verb|to know
जाणै|जानता है|verb|knows
चहिजे|चाहिए|verb|is needed
चाहो|चाहो|verb|want
रहवो|रहना|verb|to stay
रह्या|रहा|verb|staying
खाओ|खाओ|verb|eat
पीओ|पीओ|verb|drink
सोवो|सोना|verb|sleep
जग्या|जागा|verb|woke up
बैठो|बैठो|verb|sit
उठो|उठो|verb|get up
धोवो|धोना|verb|wash
पहिरो|पहनो|verb|wear
लिखो|लिखो|verb|write
पढ़ो|पढ़ो|verb|read
गिणो|गिनो|verb|count
तोलो|तौलो|verb|weigh
बेचो|बेचो|verb|sell
खरीदो|खरीदो|verb|buy
बणो|बनो|verb|become
बणायो|बनाया|verb|made
तोड़ो|तोड़ो|verb|break
जोड़ो|जोड़ो|verb|join
फिरो|घूमो|verb|roam
धावो|दौड़ो|verb|run
चलो|चलो|verb|walk, come along
रुको|रुको|verb|stop
सीखो|सीखो|verb|learn
सिखाओ|सिखाओ|verb|teach
मदत करो|मदद करो|verb|help
बुलाओ|बुलाओ|verb|call
भेजो|भेजो|verb|send
लायो|लाया|verb|brought
गयो|गया|verb|went
गेलो|गया|verb|went
आयो-गयो|आया-गया|verb|came and went

# ---------- विशेषण / adjectives ----------
घणो|बहुत, बड़ा|adj|much, big
घणा|बहुत सारे|adj|many
थोड़ो|थोड़ा|adj|a little
बड़ो|बड़ा|adj|big
छोटो|छोटा|adj|small
लंबो|लंबा|adj|long, tall
मोटो|मोटा|adj|fat, thick
पातळो|पतला|adj|thin
नवो|नया|adj|new
पुराणो|पुराना|adj|old
असली|असली|adj|real, genuine
खोटो|नकली|adj|fake
सुंदर|सुंदर|adj|beautiful
भलो|अच्छा|adj|good
बुरो|बुरा|adj|bad
सस्तो|सस्ता|adj|cheap
महंगो|महंगा|adj|expensive
गरम|गर्म|adj|hot
ठंडो|ठंडा|adj|cold
भारी|भारी|adj|heavy
हलको|हल्का|adj|light (weight)
तेज|तेज़|adj|fast, sharp
मीठो बोलणाळो|मीठी बोली वाला|adj|sweet-spoken
चोखी|अच्छी|adj|good (f.)
चोखा|अच्छे|adj|good (pl.)
बांको|टेढ़ा, सुंदर|adj|curved, handsome
सुल्टो|सीधा|adj|straight
उल्टो|उल्टा|adj|upside down
गहरो|गहरा|adj|deep
उजळो|उजला|adj|bright, clean
मैलो|गंदा|adj|dirty
सूखो|सूखा|adj|dry
गीलो|गीला|adj|wet
पूरो|पूरा|adj|complete
अधूरो|अधूरा|adj|incomplete
आसान|आसान|adj|easy
मुश्किल|मुश्किल|adj|difficult
जरूरी|ज़रूरी|adj|necessary
गमग्यो|डरा हुआ|adj|frightened
खुश|खुश|adj|happy

# ---------- जगह / places ----------
राजस्थान|राजस्थान|place|Rajasthan
मारवाड़|मारवाड़|place|Marwar
मेवाड़|मेवाड़|place|Mewar
शेखावाटी|शेखावाटी|place|Shekhawati
जयपुर|जयपुर|place|Jaipur
जोधपुर|जोधपुर|place|Jodhpur
उदैपुर|उदयपुर|place|Udaipur
बीकानेर|बीकानेर|place|Bikaner
जैसलमेर|जैसलमेर|place|Jaisalmer
अजमेर|अजमेर|place|Ajmer
कोटा|कोटा|place|Kota
पुष्कर|पुष्कर|place|Pushkar
माउंट आबू|माउंट आबू|place|Mount Abu
चित्तौड़गढ़|चित्तौड़गढ़|place|Chittorgarh
रणथंभौर|रणथंभौर|place|Ranthambore
सरिस्का|सरिस्का|place|Sariska
घर|घर|place|home
गांव|गाँव|place|village
शहर|शहर|place|city
बजार|बाज़ार|place|market
दुकान|दुकान|place|shop
स्कूल|स्कूल|place|school
अस्पताळ|अस्पताल|place|hospital
डाकघर|डाकघर|place|post office
थानो|थाना|place|police station
मंदिर|मंदिर|place|temple
मसीत|मस्जिद|place|mosque
दरगाह|दरगाह|place|shrine
कुआं|कुँआ|place|well
बावड़ी|बावड़ी|place|stepwell
हवेली|हवेली|place|mansion
किलो|किला|place|fort
महल|महल|place|palace
झील|झील|place|lake
नदी|नदी|place|river
पहाड़|पहाड़|place|mountain
जंगल|जंगल|place|forest
रास्तो|रास्ता|place|road
गली|गली|place|lane
सड़क|सड़क|place|street
डाबो|तालाब|place|pond
धोरो|टीला|place|dune
माटी|मिट्टी|place|soil
धरती|धरती|place|earth, land

# ---------- त्योहार / festivals ----------
तीज|तीज|fest|Teej
गणगौर|गणगौर|fest|Gangaur
दिवाळी|दिवाली|fest|Diwali
होळी|होली|fest|Holi
रक्षाबंधन|रक्षाबंधन|fest|Raksha Bandhan
जन्माष्टमी|जन्माष्टमी|fest|Janmashtami
नवरात्रा|नवरात्रि|fest|Navratri
दशहरो|दशहरा|fest|Dussehra
मकर सक्रांति|मकर संक्रांति|fest|Makar Sankranti
पुष्कर मेलो|पुष्कर मेला|fest|Pushkar fair
मेलो|मेला|fest|fair
शादी|शादी|fest|wedding
सगाई|सगाई|fest|engagement
जन्मदिन|जन्मदिन|fest|birthday
पूजा|पूजा|fest|worship
आरती|आरती|fest|aarti
प्रसाद|प्रसाद|fest|prasad
ढोल|ढोल|fest|drum
ढोलक|ढोलक|fest|dholak
नृत्य|नृत्य|fest|dance
कालबेलिया|कालबेलिया (नृत्य)|fest|Kalbeliya dance
घूमर|घूमर|fest|Ghoomar dance
लोकगीत|लोकगीत|fest|folk song
गाथा|गाथा|fest|ballad
कथावां|कथाएँ|fest|tales
सवारी|सवारी, जुलूस|fest|procession
रस्म|रस्म|fest|ritual
मेहंदी|मेहंदी|fest|henna
बिंदी|बिंदी|fest|bindi

# ---------- कपड़े / clothes ----------
कपड़ो|कपड़ा|cloth|cloth
साड़ी|साड़ी|cloth|sari
लहंगो|लहंगा|cloth|lehenga
ओढ़नी|ओढ़नी|cloth|veil, dupatta
चूनरी|चुनरी|cloth|chunri
कुर्तो|कुर्ता|cloth|kurta
धोती|धोती|cloth|dhoti
पगड़ी|पगड़ी|cloth|turban
साफो|साफा|cloth|turban (Marwari)
जूतो|जूता|cloth|shoe
चप्पल|चप्पल|cloth|slipper
मोजो|मोज़ा|cloth|sock
अंगरखो|अंगरखा|cloth|tunic
कंघी|कंघी|cloth|comb
चूड़ी|चूड़ी|cloth|bangle
कान-फूल|कान का फूल|cloth|earring
हार|हार|cloth|necklace
गहणो|गहना|cloth|jewellery
सोनार|सोनार|cloth|goldsmith
कंगन|कंगन|cloth|bracelet
पायल|पायल|cloth|anklet
बटुओ|बटुआ|cloth|purse

# ---------- खेती / farming ----------
खेती|खेती|farm|farming
खेत|खेत|farm|field
हल|हल|farm|plough
बैलगाड़ी|बैलगाड़ी|farm|bullock cart
बीज|बीज|farm|seed
फसल|फसल|farm|crop
सिंचाई|सिंचाई|farm|irrigation
कुआं-बावड़ी|कुँआ-बावड़ी|farm|wells
मजदूर|मज़दूर|farm|labourer
किसान|किसान|farm|farmer
गोबर|गोबर|farm|cow dung
लकड़ी|लकड़ी|farm|wood
पशु|पशु|farm|livestock
दूहणो|दूहना|farm|to milk
बुवाई|बुवाई|farm|sowing
कटाई|कटाई|farm|harvest
अनाज|अनाज|farm|grain
भंडार|भंडार|farm|store

# ---------- भाव / feelings ----------
प्रेम|प्रेम|feel|love
मोह|मोह, लगाव|feel|attachment
मन|मन|feel|mind, heart
मजो|मज़ा|feel|fun
दुख|दुख|feel|sorrow
खुशी|खुशी|feel|happiness
गुस्सो|गुस्सा|feel|anger
डर|डर|feel|fear
उम्मीद|उम्मीद|feel|hope
भरोसो|भरोसा|feel|trust
शरम|शर्म|feel|shame
लाज|लाज|feel|modesty
प्यार|प्यार|feel|affection
ताकत|ताक़त|feel|strength
हिम्मत|हिम्मत|feel|courage
सब्र|सब्र|feel|patience
संकोच|संकोच|feel|hesitation
एकलो|अकेला|feel|alone
भूलग्यो|भूल गया|feel|forgot
गमग्यो|डर गया|feel|got scared

# ---------- बाजार-पैसा / market and money ----------
पैसो|पैसा|market|money
रुपयो|रुपया|market|rupee
दाम|दाम, कीमत|market|price
सस्तो-महंगो|सस्ता-महंगा|market|cheap vs costly
उधार|उधार|market|credit
हिसाब|हिसाब|market|account, reckoning
तराजू|तराजू|market|weighing scale
बाट|बाट (तौल)|market|weight
नाप|नाप|market|measure
दुकानदार|दुकानदार|market|shopkeeper
ग्राहक|ग्राहक|market|customer
मोल-भाव|मोल-भाव|market|bargaining
बट्टा|बट्टा, नुकसान|market|loss
मुनाफो|मुनाफ़ा|market|profit
कर्जो|कर्ज़|market|debt
बैंक|बैंक|market|bank
हाट|हाट (साप्ताहिक बाज़ार)|market|weekly market
मंडी|मंडी|market|market yard

# ---------- रोज़मर्रा / everyday ----------
गाडी|गाड़ी|everyday|vehicle
गाडो|बैलगाड़ी|everyday|cart
रिक्सो|रिक्शा|everyday|rickshaw
अड्डो|अड्डा, बस स्टैंड|everyday|stand
रेलगाडी|रेलगाड़ी|everyday|train
हवाई जहाज|हवाई जहाज़|everyday|aeroplane
फोन|फ़ोन|everyday|phone
चाबी|चाबी|everyday|key
ताळो|ताला|everyday|lock
किताब|किताब|everyday|book
कलम|कलम|everyday|pen
कागज|कागज़|everyday|paper
थैलो|थैला|everyday|bag
रस्सी|रस्सी|everyday|rope
बाल्टी|बाल्टी|everyday|bucket
चूल्हो-चौका|चूल्हा-चौका|everyday|kitchen area
झाड़ू|झाड़ू|everyday|broom
दीवो|दीया|everyday|lamp
माचिस|माचिस|everyday|matchbox
चश्मो|चश्मा|everyday|glasses
छातो|छाता|everyday|umbrella
घड़ी-चश्मो|घड़ी-चश्मा|everyday|watch and glasses
शौचालय|शौचालय|everyday|toilet
नहाणो|नहाना|everyday|to bathe
कपड़े धोवो|कपड़े धोना|everyday|to wash clothes
सीवणो|सीना|everyday|to sew
बुणणो|बुनना|everyday|to knit
रोटी बणाणो|रोटी बनाना|everyday|to make bread
दीवार|दीवार|everyday|wall
छत|छत|everyday|roof
दरवाजो|दरवाज़ा|everyday|door
खिड़की|खिड़की|everyday|window
आंगण|आँगन|everyday|courtyard
चौक|चौक|everyday|square, courtyard
ओटो|ओटा, चबूतरा|everyday|platform

# ---------- बोली-भासा / language and speech ----------
भासा|भाषा|lang|language
बोली|बोली|lang|dialect, speech
बोलणी|बोलना|lang|to speak
बोलणाळो|बोलने वाला|lang|speaker
अंग्रेजी|अंग्रेज़ी|lang|English
हिंदी|हिंदी|lang|Hindi
राजस्थानी|राजस्थानी|lang|Rajasthani
मारवाड़ी|मारवाड़ी|lang|Marwari
मेवाड़ी|मेवाड़ी|lang|Mewari
ढूंढाड़ी|ढूँढाड़ी|lang|Dhundhari
हाड़ौती|हाड़ौती|lang|Hadoti
मालवी|मालवी|lang|Malvi
शब्द|शब्द|lang|word
अर्थ|अर्थ|lang|meaning
वाक्य|वाक्य|lang|sentence
कहावत|कहावत|lang|proverb
कहावतां|कहावतें|lang|proverbs
मुहावरो|मुहावरा|lang|idiom
नाम|नाम|lang|name
पहचान|पहचान|lang|identity
सवाल|सवाल|lang|question
जवाब|जवाब|lang|answer
कहानी|कहानी|lang|story
कविता|कविता|lang|poem
गीत|गीत|lang|song

# ---------- वाक्यांश / everyday phrases ----------
थारो नाम कांई है|आपका नाम क्या है|phrase|what is your name
म्हारो नाम|मेरा नाम|phrase|my name is
थे कठै रहो हो|आप कहाँ रहते हैं|phrase|where do you live
मन्नै कोनी जाणूं|मुझे नहीं पता|phrase|I don't know
मन्नै समज नीं आयो|मुझे समझ नहीं आया|phrase|I did not understand
हवे कांई करां|अब क्या करें|phrase|what shall we do now
थम्मो जरा|ज़रा रुकिए|phrase|please wait a moment
माफ करो सा|क्षमा कीजिए|phrase|please forgive me
म्हारै मदत करो|मेरी मदद करो|phrase|help me
म्हारै भूख लागी|मुझे भूख लगी है|phrase|I am hungry
म्हारै प्यास लागी|मुझे प्यास लगी है|phrase|I am thirsty
थे किकरै हो|आप कैसे हैं|phrase|how are you
म्हे भला हां|मैं ठीक हूँ|phrase|I am fine
पधारो सा|आइए|phrase|please come in
फेर मिलांगे|फिर मिलेंगे|phrase|see you again
भगवान भलो करै|भगवान भला करे|phrase|may God bless you
सब भला हो|सब अच्छा हो|phrase|may all be well
कोई बात कोनी|कोई बात नहीं|phrase|no problem
बहुत भलो|बहुत अच्छा|phrase|very good
धीरे बोलो|धीरे बोलिए|phrase|speak slowly
जरा ठहरो|ज़रा ठहरिए|phrase|wait a little


# ---------- नाम / given names (proper nouns: never "corrected") ----------
योगिता|योगिता (स्त्री नाम)|name|Yogita, a female given name
कुमारी|कुमारी (अविवाहित स्त्री के नाम के साथ)|name|Kumari, title used with an unmarried woman's name
मनोज|मनोज (पुरुष नाम)|name|Manoj
सुरेश|सुरेश (पुरुष नाम)|name|Suresh
महेश|महेश (पुरुष नाम)|name|Mahesh
राजेश|राजेश (पुरुष नाम)|name|Rajesh
विक्रम|विक्रम (पुरुष नाम)|name|Vikram
भंवर|भंवर (पुरुष नाम)|name|Bhanwar
जगदीश|जगदीश (पुरुष नाम)|name|Jagdish
गणेश|गणेश (पुरुष नाम)|name|Ganesh
किशन|किशन (पुरुष नाम)|name|Kishan
श्याम|श्याम (पुरुष नाम)|name|Shyam
मोहन|मोहन (पुरुष नाम)|name|Mohan
अर्जुन|अर्जुन (पुरुष नाम)|name|Arjun
भरत|भरत (पुरुष नाम)|name|Bharat
दीपक|दीपक (पुरुष नाम)|name|Deepak
प्रकाश|प्रकाश (पुरुष नाम)|name|Prakash
रामलाल|रामलाल (पुरुष नाम)|name|Ramlal
हरलाल|हरलाल (पुरुष नाम)|name|Harlal
देवीलाल|देवीलाल (पुरुष नाम)|name|Devilal
कानसिंह|कानसिंह (पुरुष नाम)|name|Kansingh
भैरोंसिंह|भैरोंसिंह (पुरुष नाम)|name|Bhaironsingh
दुर्गा|दुर्गा (स्त्री नाम)|name|Durga
पार्वती|पार्वती (स्त्री नाम)|name|Parvati
सीता|सीता (स्त्री नाम)|name|Sita
गीता|गीता (स्त्री नाम)|name|Geeta
सुनीता|सुनीता (स्त्री नाम)|name|Sunita
ममता|ममता (स्त्री नाम)|name|Mamta
कमला|कमला (स्त्री नाम)|name|Kamla
शांति|शांति (स्त्री नाम)|name|Shanti
कविता|कविता (स्त्री नाम)|name|Kavita
पूजा|पूजा (स्त्री नाम)|name|Pooja
रेखा|रेखा (स्त्री नाम)|name|Rekha
लक्ष्मी|लक्ष्मी (स्त्री नाम)|name|Lakshmi
कृष्णा|कृष्णा (स्त्री नाम)|name|Krishna
भंवरी|भंवरी (स्त्री नाम)|name|Bhanwari
सरोज|सरोज (स्त्री नाम)|name|Saroj
विमला|विमला (स्त्री नाम)|name|Vimla
निर्मला|निर्मला (स्त्री नाम)|name|Nirmala
गुड्डी|गुड्डी (प्यार का नाम)|name|Guddi, an affectionate name
राजू|राजू (प्यार का नाम)|name|Raju, an affectionate name
बबली|बबली (प्यार का नाम)|name|Babli, an affectionate name

# ---------- जाति / समुदाय / उपनाम (neutral, factual) ----------
जाट|जाट — राजस्थान और उत्तर भारत का एक कृषक समुदाय|community|Jat, a farming community of Rajasthan and northern India
कोइरी|कोइरी — उत्तर भारत का एक कृषक समुदाय|community|Koeri, a farming community of northern India
मीणा|मीणा — राजस्थान का एक समुदाय|community|Meena, a community of Rajasthan
गुर्जर|गुर्जर — उत्तर भारत का एक समुदाय|community|Gurjar, a community of northern India
रैगर|रैगर — राजस्थान का एक शिल्पकार समुदाय|community|Raigar, an artisan community of Rajasthan
सुथार|सुथार — बढ़ई (काष्ठ शिल्पी) समुदाय|community|Suthar, a carpenter community
प्रजापत|प्रजापत — कुम्हार समुदाय|community|Prajapat, a potter community
कुम्हार|कुम्हार — मिट्टी के बर्तन बनाने वाला समुदाय|community|Kumhar, potter community
लुहार|लुहार — लोहार समुदाय|community|luhar, blacksmith community
सोनी|सोनी — स्वर्णकार समुदाय|community|Soni, goldsmith community
जांगिड़|जांगिड़ — राजस्थान का एक समुदाय|community|Jangid, a community of Rajasthan
बिश्नोई|बिश्नोई — राजस्थान का पर्यावरण-रक्षक समुदाय|community|Bishnoi, a nature-protecting community of Rajasthan
माहेश्वरी|माहेश्वरी — व्यापारिक समुदाय|community|Maheshwari, a trading community
अग्रवाल|अग्रवाल — व्यापारिक समुदाय|community|Agrawal, a trading community
राठौड़|राठौड़ — राजपूत कुल/उपनाम|community|Rathore, a Rajput clan name
चौहान|चौहान — राजपूत कुल/उपनाम|community|Chauhan, a Rajput clan name
सिसोदिया|सिसोदिया — मेवाड़ का राजपूत कुल/उपनाम|community|Sisodia, a Rajput clan of Mewar
कछवाहा|कछवाहा — जयपुर का राजपूत कुल/उपनाम|community|Kachhwaha, a Rajput clan of Jaipur
शेखावत|शेखावत — राजपूत उपनाम|community|Shekhawat, a Rajput surname
सिंह|सिंह — उपनाम|community|Singh, a surname
शर्मा|शर्मा — उपनाम|community|Sharma, a surname
वर्मा|वर्मा — उपनाम|community|Verma, a surname
यादव|यादव — उपनाम/समुदाय|community|Yadav, a surname and community
व्यास|व्यास — उपनाम|community|Vyas, a surname
पुरोहित|पुरोहित — पुजारी/उपनाम|community|Purohit, priest, a surname
जैन|जैन — धर्म/उपनाम|community|Jain, religion and surname

# ---------- बाक़ी मूल शब्द / remaining originals ----------
घणी|बहुत, अधिक|misc|very, much
देस|देश|misc|country
म्हारै देस|मेरे देश|phrase|my land
# ---------- पुरानी सूची से (his original list, kept) ----------
हुकुम|आदेश|misc|order, command
री|अरे (संबोधन)|misc|hey (address)
पर|पर, ऊपर|misc|on, but
आपरो|अपना|misc|our own
है|है|misc|is
नगरी|नगरी|misc|town
अर|और|misc|and
अठै|यहाँ|misc|here
रा|का (संबंध)|misc|of
फूटरा|फुटकर, छोटा|misc|tiny bits
वीरधरा|वीर भूमि|misc|land of heroes
इण|इसने|misc|by this one
में|में|misc|in
कणी-कणी|कण-कण|misc|every grain
इतिहास|इतिहास|misc|history
बस्यो|बसा हुआ|misc|settled, inhabited
सावण|सावन (महीना)|misc|month of Sawan
रो|का|misc|of
ही|ही|misc|only, indeed
काई|कुछ|misc|something
और|और|misc|and, more
मेहरानगढ़|मेहरानगढ़|misc|Mehrangarh fort
झीलें|झीलें|misc|lakes
जग-प्रसिद्ध|जगत-प्रसिद्ध|misc|world-famous
संस्कृति|संस्कृति|misc|culture
ने|ने (कर्ता चिह्न)|misc|ergative marker
लेवे|लेता है|misc|takes
सानी|सा, जैसा|misc|like, similar
कीसा|कैसा|misc|how, of what kind
म्है|हमने|misc|by us
सूं|से|misc|from
मिल'र|मिलकर|misc|together with
थानै|तुझे, आपको|misc|to you
तरीयां|तरह|misc|like, manner
के|के|misc|of
मन्नै|मुझे, मैंने|misc|to me, I
करूं|करूँ|misc|I may do
सिध|सीधे|misc|straight
मना|मना, मत|misc|forbid, don't
लगा|लगा|misc|felt, began
थम्मो|ठहरो|misc|stop, wait
ओ|वह (संबोधन)|misc|that one
चोर|चोर|misc|thief
थारी|तेरी|misc|your (f.)
आपातकाळीन|आपातकालीन|misc|emergency
स्थिति|स्थिति|misc|situation
थेलो|थैला|misc|bag
आसण|आसन, बैठक|misc|seat
लागगी|लगी|misc|began (f.)
डॉक्टर|डॉक्टर|misc|doctor
जरूरत|ज़रूरत|misc|need
बापर|ऊपर, के बारे में|misc|above, about
सकूं|सकूँ|misc|I can
ताणी|के लिए|misc|for
सको|सको|misc|be able
आप|आप|misc|you (respectful)
थै|तुझे|misc|to you
तुम|तुम|misc|you
आगुणो|आगे, आगे का|misc|ahead
आथुणो|आगंतुक, आने वाला|misc|newcomer
उत्तर|उत्तर|misc|north, answer
दक्खिण|दक्षिण|misc|south
दक्षिण|दक्षिण|misc|south
उप्पर|ऊपर|misc|up
नीचै|नीचे|misc|down
हेटे|नीचे|misc|below
जीवणो|जीवन|misc|life
सावळो-हाथ|साँवला हाथ|misc|dark-complexioned hand
बारै|बाहर|misc|outside
सामै|सामने|misc|in front
आगै|आगे|misc|ahead
गेलनै|साथ में|misc|along with
लारै|पीछे|misc|behind
सीधो|सीधा|misc|straight, simple
घुमावदार|घुमावदार|misc|winding
लागै|लगता है|misc|seems
गूंज|गूँज|misc|echo
सागी|सखी, सहेली|misc|female friend
वीरा|वीर, भाई|misc|brave one, brother
सुणावै|सुनाता है|misc|narrates
ऊँचे|ऊँचे|misc|high
अलग|अलग|misc|separate
अनुभव|अनुभव|misc|experience
सांस्कृतिक|सांस्कृतिक|misc|cultural
धरोहर|धरोहर|misc|heritage
बचावणो|बचाना|misc|to save, protect
जिम्मेदारी|ज़िम्मेदारी|misc|responsibility
हवेलियां|हवेलियाँ|misc|mansions
चित्रकारी|चित्रकारी|misc|painting
लुभावै|लुभाता है|misc|attracts
शरीफ|शरीफ़|misc|noble, Sharif
एकता|एकता|misc|unity
प्रतीक|प्रतीक|misc|symbol
अभयारण्य|अभयारण्य|misc|sanctuary
देखने|देखने|misc|to see
मिठास|मिठास|misc|sweetness
प्यारी|प्यारी|misc|beloved
पद्मिनी|पद्मिनी|misc|Padmini
भी|भी|misc|also
गूंजै|गूँजता है|misc|echoes
चमकतो|चमकता|misc|shining
मेलजोल|मेलजोल|misc|harmony
भाईचारो|भाईचारा|misc|brotherhood
जय|जय|misc|victory
शेरवावाटी|शेखावाटी (लोक प्रयोग)|misc|Shekhawati (folk form)
लुभावे|लुभाता है|misc|attracts
पुलिस|पुलिस|misc|police
बुला|बुला, बुलाओ|misc|call
छोड|छोड़|misc|leave
मांय|मुझमें|misc|in me
`;

  function parse(raw) {
    var out = [], seen = Object.create(null);
    raw.split('\n').forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === '#') return;
      var p = line.split('|');
      if (p.length < 2) return;
      var w = p[0].trim();
      if (!w) return;
      var key = w.normalize('NFC');
      if (seen[key]) return;                 // keep first occurrence
      seen[key] = true;
      out.push({
        w: w,
        hi: (p[1] || '').trim(),
        cat: (p[2] || 'misc').trim() || 'misc',
        en: (p[3] || '').trim()
      });
    });
    return out;
  }

  var entries = parse(RAW);

  var CATEGORIES = [
    { id: 'greet', hi: 'अभिवादन', en: 'Greetings' },
    { id: 'family', hi: 'परिवार', en: 'Family' },
    { id: 'pron', hi: 'सर्वनाम', en: 'Pronouns' },
    { id: 'question', hi: 'प्रश्न', en: 'Questions' },
    { id: 'num', hi: 'संख्या', en: 'Numbers' },
    { id: 'food', hi: 'खाण-पाण', en: 'Food' },
    { id: 'color', hi: 'रंग', en: 'Colours' },
    { id: 'body', hi: 'शरीर', en: 'Body' },
    { id: 'weather', hi: 'मौसम', en: 'Weather' },
    { id: 'animal', hi: 'जानवर', en: 'Animals' },
    { id: 'time', hi: 'समय', en: 'Time' },
    { id: 'verb', hi: 'क्रिया', en: 'Verbs' },
    { id: 'adj', hi: 'विशेषण', en: 'Adjectives' },
    { id: 'place', hi: 'जगह', en: 'Places' },
    { id: 'fest', hi: 'त्योहार', en: 'Festivals' },
    { id: 'cloth', hi: 'कपड़े', en: 'Clothes' },
    { id: 'farm', hi: 'खेती', en: 'Farming' },
    { id: 'feel', hi: 'भाव', en: 'Feelings' },
    { id: 'market', hi: 'बाजार-पैसा', en: 'Market & money' },
    { id: 'everyday', hi: 'रोज़मर्रा', en: 'Everyday' },
    { id: 'lang', hi: 'बोली-भासा', en: 'Language' },
    { id: 'phrase', hi: 'वाक्यांश', en: 'Phrases' },
    { id: 'name', hi: 'नाम', en: 'Names' },
    { id: 'community', hi: 'जाति-समुदाय', en: 'Communities' },
    { id: 'misc', hi: 'अन्य', en: 'Other' }
  ];

  return {
    entries: entries,
    words: entries.map(function (e) { return e.w; }),
    categories: CATEGORIES,
    parse: parse,
    RAW: RAW
  };
});
