"""India-wide reference data: 28 states + 8 union territories, their capitals and
every district.

District list: app/data_districts.json — scraped from the Government of India's
Integrated Government Online Directory (https://igod.gov.in/sg/district/states)
by the open dataset github.com/KTBsomen/Indian-state-district-json (Sep 2026).
District counts change as states create new districts; admins can add more.

Capital landmarks are well-known public monuments. Craft entries are added ONLY
where a Geographical Indication registration was confirmed in the GI Registry.
"""
import json
import os
import re
from datetime import date

INCREDIBLE_INDIA = ("Incredible India — Ministry of Tourism, Govt. of India", "https://www.incredibleindia.gov.in/")
IGOD = ("Integrated Government Online Directory (IGOD)", "https://igod.gov.in/sg/district/states")

UTS = {"Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
       "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"}

# state -> (capital city, capital district as named in the dataset, note)
CAPITALS = {
    "Andhra Pradesh": ("Amaravati", "Guntur", "Confirmed as the sole capital by the AP Reorganisation (Amendment) Act, 2026."),
    "Arunachal Pradesh": ("Itanagar", "Papum Pare", None),
    "Assam": ("Dispur", "Kamrup Metro", "Dispur is part of Guwahati."),
    "Bihar": ("Patna", "Patna", None),
    "Chhattisgarh": ("Raipur", "Raipur", "Nava Raipur Atal Nagar is being developed as the new capital city."),
    "Goa": ("Panaji", "North Goa", None),
    "Gujarat": ("Gandhinagar", "Gandhinagar", None),
    "Haryana": ("Chandigarh", "Chandigarh", "Chandigarh is a union territory shared as capital by Haryana and Punjab."),
    "Himachal Pradesh": ("Shimla", "Shimla", "Dharamshala serves as the winter capital."),
    "Jharkhand": ("Ranchi", "Ranchi", None),
    "Karnataka": ("Bengaluru", "Bengaluru Urban", None),
    "Kerala": ("Thiruvananthapuram", "Thiruvananthapuram", None),
    "Madhya Pradesh": ("Bhopal", "Bhopal", None),
    "Maharashtra": ("Mumbai", "Mumbai", "Nagpur is the winter capital."),
    "Manipur": ("Imphal", "Imphal West", None),
    "Meghalaya": ("Shillong", "East Khasi Hills", None),
    "Mizoram": ("Aizawl", "Aizawl", None),
    "Nagaland": ("Kohima", "Kohima", None),
    "Odisha": ("Bhubaneswar", "Khordha", None),
    "Punjab": ("Chandigarh", "Chandigarh", "Chandigarh is a union territory shared as capital by Punjab and Haryana."),
    "Rajasthan": ("Jaipur", "Jaipur", None),
    "Sikkim": ("Gangtok", "Gangtok", None),
    "Tamil Nadu": ("Chennai", "Chennai", None),
    "Telangana": ("Hyderabad", "Hyderabad", None),
    "Tripura": ("Agartala", "West Tripura", None),
    "Uttar Pradesh": ("Lucknow", "Lucknow", None),
    "Uttarakhand": ("Dehradun", "Dehradun", "Bhararisain (Gairsain) is the summer capital."),
    "West Bengal": ("Kolkata", "Kolkata", None),
    "Andaman and Nicobar Islands": ("Sri Vijaya Puram", "South Andamans", "Formerly Port Blair."),
    "Chandigarh": ("Chandigarh", "Chandigarh", None),
    "Dadra and Nagar Haveli and Daman and Diu": ("Daman", "Daman", None),
    "Delhi": ("New Delhi", "New Delhi", None),
    "Jammu and Kashmir": ("Srinagar", "Srinagar", "Srinagar (summer) and Jammu (winter)."),
    "Ladakh": ("Leh", "Leh Ladakh", None),
    "Lakshadweep": ("Kavaratti", "Lakshadweep District", None),
    "Puducherry": ("Puducherry", "Puducherry", None),
}

ACCENTS = ["#7a1f2b", "#1f5c55", "#8a5a1c", "#2e4d6b", "#5c1520", "#5f6b2e", "#a5532c", "#3c4a6e", "#6b3a1f", "#245a4a"]

# capital district -> list of (name, kind, motif, summary)
LANDMARKS = {
    "Guntur": [("Amaravati Stupa", "Buddhist stupa site", "stupa", "Ancient Buddhist stupa site in the Amaravati region.")],
    "Papum Pare": [("Ita Fort", "Historic fort", "fort", "Brick fortification that gives Itanagar its name.")],
    "Kamrup Metro": [("Kamakhya Temple", "Hill temple", "temple", "Temple on Nilachal Hill in Guwahati.")],
    "Patna": [("Golghar", "Historic granary", "dome", "Dome-shaped granary built in 1786 beside the Ganga.")],
    "Raipur": [("Purkhauti Muktangan", "Open-air museum", "garden", "Open-air museum of Chhattisgarh's culture in Nava Raipur.")],
    "North Goa": [("Church of Our Lady of the Immaculate Conception", "Church", "church", "Whitewashed church above Panaji's old quarter.")],
    "Gandhinagar": [("Akshardham, Gandhinagar", "Temple complex", "temple", "Large sandstone temple complex in Gandhinagar.")],
    "Chandigarh": [("Rock Garden of Chandigarh", "Sculpture garden", "garden", "Sculpture garden built from recycled materials by Nek Chand."),
                   ("Sukhna Lake", "Lake", "lake", "Reservoir at the foot of the Shivalik hills.")],
    "Shimla": [("The Ridge, Shimla", "Promenade", "hill", "Open promenade at the heart of Shimla.")],
    "Ranchi": [("Hundru Falls", "Waterfall", "falls", "Waterfall on the Subarnarekha river near Ranchi.")],
    "Bengaluru Urban": [("Bangalore Palace", "Palace", "palace", "Tudor-style royal palace in Bengaluru."),
                        ("Lalbagh Botanical Garden", "Botanical garden", "garden", "Historic botanical garden with a glasshouse.")],
    "Thiruvananthapuram": [("Sree Padmanabhaswamy Temple", "Temple", "temple", "Temple with a towering gopuram in the city centre."),
                           ("Kovalam Beach", "Beach", "beach", "Crescent beaches south of the city.")],
    "Bhopal": [("Upper Lake (Bhojtal)", "Lake", "lake", "Large historic lake at the centre of Bhopal.")],
    "Mumbai": [("Gateway of India", "Monument", "gate", "Basalt arch monument facing the Arabian Sea."),
               ("Chhatrapati Shivaji Maharaj Terminus", "Railway station (UNESCO)", "gallery", "Victorian Gothic railway terminus, a UNESCO World Heritage Site.")],
    "Imphal West": [("Kangla Fort", "Historic fort", "fort", "Historic seat of Manipur's rulers in Imphal."),
                    ("Ima Keithel", "Women's market", "gallery", "Market run entirely by women in Imphal.")],
    "East Khasi Hills": [("Ward's Lake", "Lake", "lake", "Garden lake in the centre of Shillong."),
                         ("Elephant Falls", "Waterfall", "falls", "Tiered waterfall near Shillong.")],
    "Aizawl": [("Solomon's Temple, Aizawl", "Church", "church", "Large white church on the outskirts of Aizawl.")],
    "Kohima": [("Kohima War Cemetery", "Memorial", "garden", "Commonwealth war cemetery on Garrison Hill.")],
    "Khordha": [("Lingaraj Temple", "Temple", "temple", "Kalinga-style temple in Bhubaneswar's old town."),
                ("Udayagiri and Khandagiri Caves", "Rock-cut caves", "fort", "Rock-cut cave complex on twin hills.")],
    "Jaipur": [("Hawa Mahal", "Palace", "palace", "Pink sandstone 'Palace of Winds' with latticed windows."),
               ("Amber Fort", "Hill fort", "fort", "Hilltop fort-palace above Maota Lake."),
               ("Jantar Mantar, Jaipur", "Observatory (UNESCO)", "gallery", "Astronomical observatory, a UNESCO World Heritage Site.")],
    "Gangtok": [("MG Marg", "Promenade", "hill", "Pedestrian boulevard in central Gangtok."),
                ("Rumtek Monastery", "Monastery", "temple", "Tibetan Buddhist monastery near Gangtok.")],
    "Chennai": [("Marina Beach", "Beach", "beach", "Long urban beach along the Bay of Bengal."),
                ("Kapaleeshwarar Temple", "Temple", "temple", "Dravidian temple in Mylapore."),
                ("Fort St. George", "Historic fort", "fort", "Fort built by the East India Company, now housing the legislature.")],
    "Hyderabad": [("Charminar", "Monument", "minar", "Four-minaret monument at the heart of old Hyderabad."),
                  ("Golconda Fort", "Hill fort", "fort", "Fortress on a granite hill west of the city.")],
    "West Tripura": [("Ujjayanta Palace", "Palace", "palace", "Former royal palace in Agartala, now a museum.")],
    "Lucknow": [("Bara Imambara", "Monument", "dome", "Eighteenth-century imambara with a famous maze."),
                ("Rumi Darwaza", "Gateway", "gate", "Ornate Awadhi gateway beside the Bara Imambara.")],
    "Dehradun": [("Forest Research Institute", "Heritage campus", "gallery", "Colonial-era institute set in large grounds."),
                 ("Robber's Cave", "Natural cave", "falls", "River cave formation near Dehradun.")],
    "Kolkata": [("Victoria Memorial", "Memorial & museum", "dome", "White marble memorial hall and museum."),
                ("Indian Museum", "Museum", "gallery", "One of the oldest museums in India.")],
    "South Andamans": [("Cellular Jail", "National memorial", "fort", "Colonial-era prison, now a national memorial.")],
    "Daman": [("Moti Daman Fort", "Historic fort", "fort", "Portuguese-era fort in Daman.")],
    "New Delhi": [("India Gate", "War memorial", "gate", "War memorial arch on Kartavya Path."),
                  ("Rashtrapati Bhavan", "Presidential residence", "dome", "Official residence of the President of India.")],
    "Srinagar": [("Dal Lake", "Lake", "lake", "Lake known for houseboats and shikaras."),
                 ("Shalimar Bagh", "Mughal garden", "garden", "Terraced Mughal garden beside Dal Lake.")],
    "Leh Ladakh": [("Leh Palace", "Palace", "palace", "Seventeenth-century royal palace overlooking Leh."),
                   ("Shanti Stupa, Leh", "Stupa", "stupa", "White-domed stupa on a hilltop above Leh.")],
    "Puducherry": [("Promenade Beach", "Beach", "beach", "Seafront promenade in Puducherry's French quarter.")],
}

# Crafts verified in the GI Registry: (district, category, slug, name, summary, description, gi, source_name, source_url, motif)
GI = "https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/"
CAPITAL_CRAFTS = [
    ("Jaipur", "pottery", "blue-pottery-of-jaipur", "Blue Pottery of Jaipur",
     "Cobalt-blue glazed pottery made without clay.",
     "A well-recognised traditional art of Jaipur, named for its generous use of cobalt blue. The technique is "
     "Turko-Persian in origin and is unusual because the body is not made of clay; it involves moulding, rolling, "
     "drying, shaping and polishing.", "GI registered (Application No. 66; logo No. 540)", "GI Registry — Application 540",
     GI + "540", "bluepottery"),
    ("Lucknow", "textiles", "lucknow-chikan-craft", "Lucknow Chikan Craft",
     "Fine white-on-white hand embroidery on cotton and organdie.",
     "Chikan craft transforms fine cotton and organdie fabrics through intricate hand embroidery by the artisans "
     "of Lucknow.", "GI registered (Regn. No. 119)", "Textiles Committee, Govt. of India — GI Regn No. 119",
     "https://www.textilescommittee.nic.in/node/83", "chikan"),
    ("Lucknow", "textiles", "lucknow-zardozi", "Lucknow Zardozi",
     "Metallic-thread embroidery associated with Lucknow and surrounding districts.",
     "Zardozi is an intricate needle craft using metallic threads. It is traditionally practised in Lucknow and the "
     "surrounding districts of Barabanki, Unnao, Sitapur, Rae Bareli, Hardoi and Amethi.", "GI registered (2013)",
     "Business Standard — Lucknow Zardozi gets GI registration",
     "https://www.business-standard.com/article/current-affairs/lucknow-zardozi-gets-gi-registration-113042400432_1.html",
     "zardozi"),
    ("Thiruvananthapuram", "textiles", "balaramapuram-sarees", "Balaramapuram Sarees & Fine Cotton Fabrics",
     "Undyed handloom cotton with gold kasavu borders.",
     "Balaramapuram, in Thiruvananthapuram district, is known for kasavu sarees, mundu and set mundu woven on "
     "traditional pit looms from fine cotton with golden zari borders.", "GI registered (Application No. 152)",
     "GI Registry — Application 152", GI + "152", "kasavu"),
    ("Imphal East", "textiles", "wangkhei-phee", "Wangkhei Phee",
     "Fine, sheer white cotton handloom first woven in Wangkhei, Imphal East.",
     "A delicate handloom made with very fine white cotton yarn. It takes its name from the Wangkhei area of Imphal "
     "East, where weavers first developed it. Three shuttles are used to weave it.", "GI registered (Application No. 372)",
     "GI Registry — Application 372", GI + "372", "loom"),
    ("Bengaluru South", "woodcraft", "channapatna-toys", "Channapatna Toys & Dolls",
     "Lacquered wooden toys from Channapatna, the 'toy town' near Bengaluru.",
     "Wooden toys and dolls made in Channapatna, known as Gombegala Ooru (toy town). Traditionally turned on a lathe "
     "and finished with lacquer.", "GI registered (2005–06)", "India.gov.in — ODOP: Channapatna Toys & Dolls",
     "https://www.india.gov.in/explore-india/odop/details/channapatna-toys-dolls", "toys"),
]
CRAFT_LINKS = {"Jaipur": "blue-pottery-of-jaipur", "Lucknow": "lucknow-chikan-craft",
               "Thiruvananthapuram": "balaramapuram-sarees", "Bengaluru Urban": "channapatna-toys"}


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def load_districts():
    path = os.path.join(os.path.dirname(__file__), "data_districts.json")
    with open(path) as fh:
        return json.load(fh)


def seed_states_and_districts(db, State, Region, existing_regions):
    """Create states/UTs and all districts. `existing_regions` maps district name -> pre-built rich Region."""
    today = date.today()
    keep = {r.state: r.name for r in existing_regions.values()}   # the portal covers Mysuru, Salem, Dhanbad
    data = [dict(e, districts=[d for d in e["districts"] if d == keep[e["state"]]])
            for e in load_districts() if e["state"] in keep]
    data = sorted(data, key=lambda s: s["state"])
    used, states, districts = set(r.slug for r in existing_regions.values()), {}, {}
    for i, entry in enumerate(data):
        sname = entry["state"]
        cap = CAPITALS.get(sname, (None, None, None))
        q = QUOTES.get(sname, (None, None, None, None))
        st = State(slug=slugify(sname), name=sname, kind="ut" if sname in UTS else "state", capital=cap[0],
                   capital_note=cap[2], accent=ACCENTS[i % len(ACCENTS)], language=q[0], quote=q[1], quote_en=q[2],
                   quote_by=q[3])
        db.session.add(st)
        db.session.flush()
        states[sname] = st
        for dname in sorted(set(entry["districts"])):
            if (sname, dname) in districts:
                continue
            r = existing_regions.get(dname)
            if r is not None and r.state == sname:
                r.state_id, r.featured = st.id, True
            else:
                slug = slugify(dname)
                if slug in used:
                    slug = f"{slug}-{st.slug}"
                used.add(slug)
                r = Region(slug=slug, name=dname, district=f"{dname} District", state=sname, state_id=st.id,
                           accent=st.accent, verification_status="verified", source_name=IGOD[0],
                           source_url=IGOD[1], last_verified=today)
                db.session.add(r)
            districts[(sname, dname)] = r
    db.session.flush()
    # capitals (Chandigarh district is reused by Punjab and Haryana)
    for sname, (city, dname, _note) in CAPITALS.items():
        st = states.get(sname)
        target_state = "Chandigarh" if dname == "Chandigarh" else sname
        r = districts.get((target_state, dname))
        if st and r:
            st.capital_region_id = r.id
            r.is_capital = True
            if not r.tagline:
                r.tagline = ("Home of Chandigarh, shared capital of Punjab and Haryana" if dname == "Chandigarh"
                             else f"Home of {city}, capital of {sname}")
    db.session.flush()
    return states, districts


# state -> (language, quote in original script, English meaning, author / source)
# Only public-domain verse, traditional sayings, greetings or historic slogans are used.
QUOTES = {
    "Andhra Pradesh": ("Telugu", "ఉప్పు కప్పురంబు నొక్కపోలికనుండు", "Salt and camphor look alike — yet their natures differ.", "Vemana (17th–18th c.)"),
    "Arunachal Pradesh": ("Hindi / English", "जय हिंद", "Jai Hind — the everyday greeting heard across Arunachal Pradesh.", "Popular greeting"),
    "Assam": ("Assamese", "অ’ মোৰ আপোনাৰ দেশ", "O my own dear land.", "Lakshminath Bezbaroa — Assam's state song"),
    "Bihar": ("Pali", "अत्तदीपा विहरथ", "Be a lamp unto yourselves.", "Words of the Buddha, Mahaparinibbana Sutta"),
    "Chhattisgarh": ("Chhattisgarhi", "जय जोहार", "Jai Johar — a traditional greeting of respect.", "Traditional greeting"),
    "Goa": ("Konkani", "देव बरें करूं", "May God do you good — Konkani for 'thank you'.", "Traditional expression"),
    "Gujarat": ("Gujarati", "વૈષ્ણવ જન તો તેને કહીએ જે પીડ પરાઈ જાણે રે", "Call them truly good who feel the pain of others.", "Narsinh Mehta (15th c.)"),
    "Haryana": ("Braj Bhasha", "मैया मोरी मैं नहिं माखन खायो", "Mother, I did not eat the butter!", "Surdas (16th c.), traditionally linked to Sihi, Haryana"),
    "Himachal Pradesh": ("Hindi", "देवभूमि हिमाचल", "Himachal, the land of the gods.", "Popular epithet"),
    "Jharkhand": ("Mundari", "अबुआ दिसुम अबुआ राज", "Our land, our rule.", "Slogan of Birsa Munda's Ulgulan (1890s)"),
    "Karnataka": ("Kannada", "ಕಾಯಕವೇ ಕೈಲಾಸ", "Work is worship.", "Basavanna (12th c.)"),
    "Kerala": ("Malayalam", "ഒരു ജാതി, ഒരു മതം, ഒരു ദൈവം മനുഷ്യന്", "One caste, one religion, one God for humankind.", "Sree Narayana Guru"),
    "Madhya Pradesh": ("Sanskrit", "कश्चित्कान्ताविरहगुरुणा स्वाधिकारात्प्रमत्तः", "A certain yaksha, careless of his duty, burdened by separation from his beloved…", "Kalidasa, Meghadutam — the poet of Ujjain"),
    "Maharashtra": ("Marathi", "वृक्षवल्ली आम्हा सोयरी वनचरे", "Trees, creepers and the creatures of the forest are our kin.", "Sant Tukaram (17th c.)"),
    "Manipur": ("Manipuri (Meitei)", "Khurumjari", "A Meitei greeting offered with folded hands.", "Traditional greeting"),
    "Meghalaya": ("Khasi", "Khublei", "Thank you / God bless — the warmest Khasi word.", "Traditional expression"),
    "Mizoram": ("Mizo", "Tlawmngaihna", "The Mizo code of selfless service to others.", "Mizo ethic"),
    "Nagaland": ("Ao Naga", "Kuknalim", "Victory to the land.", "Traditional Naga salutation"),
    "Odisha": ("Odia", "ମୋ ଜୀବନ ପଛେ ନର୍କେ ପଡ଼ିଥାଉ, ଜଗତ ଉଦ୍ଧାର ହେଉ", "Let my life lie in hell, so long as the world is redeemed.", "Bhima Bhoi (19th c.)"),
    "Punjab": ("Punjabi", "ਨਾਨਕ ਨਾਮ ਚੜ੍ਹਦੀ ਕਲਾ, ਤੇਰੇ ਭਾਣੇ ਸਰਬੱਤ ਦਾ ਭਲਾ", "Through the Name, ever-rising spirits; by Your will, may all be blessed.", "Sikh Ardas"),
    "Rajasthan": ("Rajasthani", "पायो जी मैंने राम रतन धन पायो", "I have found the priceless jewel of the divine name.", "Meera Bai (16th c.)"),
    "Sikkim": ("Sanskrit (cherished in Nepali tradition)", "जननी जन्मभूमिश्च स्वर्गादपि गरीयसी", "Mother and motherland are greater than heaven.", "Traditional verse"),
    "Tamil Nadu": ("Tamil", "யாதும் ஊரே யாவரும் கேளிர்", "Every town is our town, everyone our kin.", "Kaniyan Pungundranar, Purananuru 192"),
    "Telangana": ("Telugu", "దేశమంటే మట్టి కాదోయ్ దేశమంటే మనుషులోయ్", "A country is not its soil — a country is its people.", "Gurajada Apparao (1910)"),
    "Tripura": ("Kokborok", "Khulumkha", "A Kokborok greeting of welcome.", "Traditional greeting"),
    "Uttar Pradesh": ("Hindi (Awadhi)", "बुरा जो देखन मैं चला, बुरा न मिलिया कोय", "I went searching for the wicked and found none.", "Kabir (15th c.)"),
    "Uttarakhand": ("Sanskrit", "अस्त्युत्तरस्यां दिशि देवतात्मा हिमालयो नाम नगाधिराजः", "In the north rises the divine Himalaya, king of mountains.", "Kalidasa, Kumarasambhavam"),
    "West Bengal": ("Bengali", "যদি তোর ডাক শুনে কেউ না আসে তবে একলা চলো রে", "If no one answers your call, walk on alone.", "Rabindranath Tagore (1905)"),
    "Andaman and Nicobar Islands": ("Hindi", "तुम मुझे खून दो, मैं तुम्हें आज़ादी दूँगा", "Give me blood, and I will give you freedom.", "Netaji Subhas Chandra Bose, who raised the tricolour at Port Blair in 1943"),
    "Chandigarh": ("Punjabi", "ਬੁੱਲ੍ਹਿਆ ਕੀ ਜਾਣਾ ਮੈਂ ਕੌਣ", "Bulleh, who knows who I am?", "Bulleh Shah (18th c.)"),
    "Dadra and Nagar Haveli and Daman and Diu": ("Gujarati", "કેમ છો?", "How are you? — the everyday Gujarati welcome.", "Traditional greeting"),
    "Delhi": ("Urdu", "ہزاروں خواہشیں ایسی کہ ہر خواہش پہ دم نکلے", "A thousand desires, each one worth dying for.", "Mirza Ghalib (19th c.), poet of Delhi"),
    "Jammu and Kashmir": ("Persian", "اگر فردوس بر روی زمین است، همین است و همین است و همین است", "If there is paradise on earth, it is here, it is here, it is here.", "Persian couplet traditionally associated with Kashmir"),
    "Ladakh": ("Ladakhi", "Jullay", "Hello, thank you and goodbye — all in one Ladakhi word.", "Traditional greeting"),
    "Lakshadweep": ("Malayalam", "നമസ്കാരം", "Namaskaram — greetings.", "Traditional greeting"),
    "Puducherry": ("Tamil", "யாமறிந்த மொழிகளிலே தமிழ்மொழி போல் இனிதாவது எங்கும் காணோம்", "Of all the languages we know, none is as sweet as Tamil.", "Subramania Bharati, who lived in Puducherry"),
}
