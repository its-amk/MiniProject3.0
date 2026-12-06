"""Seed the database.

Content policy (see project spec §5):
  * Regions, crafts and destinations below are real and carry a source reference.
    Items whose district-level link is not yet confirmed are stored as 'pending'.
  * Artisans, employers, trainings, apprenticeships and jobs are DEMONSTRATION
    data only (verification_status='demo'); names say "Demo" and no real phone
    numbers, fees or vacancies are invented.
"""
from datetime import date, timedelta

from .extensions import db
from .models import (User, LearnerProfile, ArtisanProfile, EmployerProfile, Region, SkillCategory, TraditionalSkill,
                     ArtisanPortfolio, TrainingProgram, Apprenticeship, JobListing, TourismDestination, TourismService,
                     Notification)
from .security import hash_password
from .models import State, DistrictProduct
from .seed_india import (seed_states_and_districts, LANDMARKS, CAPITAL_CRAFTS, CRAFT_LINKS, INCREDIBLE_INDIA, slugify)

TODAY = date.today()
GI_REGISTRY = "https://search.ipindia.gov.in/GIRPublicSearch/"

REGIONS = [
    dict(slug="mysuru", name="Mysuru", district="Mysuru District", state="Karnataka", accent="#7a1f2b",
         tagline="City of palaces, silk and sandalwood",
         description="Mysuru is known for its royal heritage and for crafts that grew under court patronage — "
                     "silk weaving, rosewood inlay and the Mysore school of painting.",
         source_name="Mysuru District Administration", source_url="https://mysore.nic.in/"),
    dict(slug="salem", name="Salem", district="Salem District", state="Tamil Nadu", accent="#1f5c55",
         tagline="Looms, silver and the Shevaroy hills",
         description="Salem has a long handloom tradition, a well-known silver anklet industry and wood carving "
                     "from Thammampatti, with the Yercaud hill station close by.",
         source_name="Salem District Administration", source_url="https://salem.nic.in/"),
    dict(slug="dhanbad", name="Dhanbad", district="Dhanbad District", state="Jharkhand", accent="#8a5a1c",
         tagline="Dams, lakes and waterfalls of the Damodar valley",
         description="Dhanbad is best known for its reservoirs and natural spots. Its traditional craft "
                     "landscape is still being documented — candidate crafts are shown as pending verification.",
         source_name="Dhanbad District Administration", source_url="https://dhanbad.nic.in/"),
]

CATEGORIES = [
    ("Textiles & Weaving", "textiles", "Handloom silk and cotton weaving"),
    ("Woodcraft", "woodcraft", "Carving, inlay and wooden objects"),
    ("Painting & Art", "painting", "Traditional painting schools and illustrated crafts"),
    ("Metal & Jewellery", "metal", "Silver, brass and other metal crafts"),
    ("Pottery & Terracotta", "pottery", "Clay and terracotta work"),
    ("Bamboo & Cane", "bamboo", "Basketry and bamboo products"),
]

# (region, category, verification, gi_status, source_name, source_url, motif, fields)
SKILLS = [
    ("mysuru", "textiles", "verified", "GI registered (2005)", "GI Registry, Govt. of India", GI_REGISTRY, "silk", dict(
        name="Mysore Silk Weaving", slug="mysore-silk-weaving",
        summary="Lustrous pure-silk saris woven with gold zari — a GI-registered Mysuru textile.",
        description="Mysore silk saris are woven from pure mulberry silk with real gold zari. The Karnataka Silk "
                    "Industries Corporation marks genuine saris with a unique code and hologram so buyers can "
                    "identify authentic pieces.",
        history="Silk weaving in Mysuru grew under the patronage of the Wodeyar rulers and was organised into a "
                "state-run weaving factory in the early twentieth century.",
        tools_materials="Mulberry silk yarn, gold zari, power and hand looms, dyes.",
        techniques="Yarn preparation and dyeing, warping, weaving the body and border, zari work, finishing.")),
    ("mysuru", "woodcraft", "verified", "GI registered", "GI Registry, Govt. of India", GI_REGISTRY, "inlay", dict(
        name="Mysore Rosewood Inlay", slug="mysore-rosewood-inlay",
        summary="Pictures of nature and epics set flush into dark rosewood using lighter woods.",
        description="Artisans cut shallow recesses into rosewood and fill them with pieces of contrasting wood "
                    "and other materials, so the picture sits flush with the surface. Panels, boxes, furniture "
                    "and frames are common products.",
        history="The craft flourished under the patronage of Tipu Sultan and the Wodeyar dynasty. Its GI "
                "registration was filed by the Karnataka State Handicrafts Development Corporation.",
        tools_materials="Rosewood planks, light woods for inlay, fret saws, chisels, files, adhesive, polish.",
        techniques="Design tracing, cutting inlay pieces, carving recesses, fitting, levelling and polishing.")),
    ("mysuru", "painting", "verified", "GI registered (Application No. 32)", "GI Registry — Application 32",
     "https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/32", "painting", dict(
        name="Mysore Traditional Painting", slug="mysore-traditional-painting",
        summary="Devotional paintings with fine line work and raised gesso gilded in gold leaf.",
        description="Mysore paintings depict deities and scenes from mythology. Raised gesso work is covered in "
                    "gold leaf and the painting is built up in thin layers of colour.",
        history="Most surviving works of the Mysore school date from the reign of Mummadi Krishnaraja "
                "Wodeyar III. The GI was filed by KSHDCL and is listed as registered.",
        tools_materials="Paper or wood base, gesso paste, gold leaf, natural and mineral pigments, fine brushes.",
        techniques="Sketching, gesso relief work, gilding, layered colour application, outlining.")),
    ("mysuru", "painting", "verified", "GI registered", "Star of Mysore — GI products of Mysuru region",
     "https://starofmysore.com/", "cards", dict(
        name="Ganjifa Card Painting", slug="ganjifa-cards",
        summary="Hand-painted circular playing cards illustrated with mythological themes.",
        description="Ganjifa cards are round, hand-painted playing cards. Each suit carries detailed miniature "
                    "artwork, often based on avatars and epics.",
        history="Ganjifa from Mysuru appears among the GI-tagged products of the Mysuru region.",
        tools_materials="Card base, natural pigments, fine brushes, lacquer.",
        techniques="Preparing the card base, outlining, miniature painting, lacquer finishing.")),
    ("mysuru", "woodcraft", "pending", "Mysore Sandalwood Oil is GI; carving craft pending verification",
     None, None, "carving", dict(
        name="Sandalwood Carving", slug="sandalwood-carving",
        summary="Fine carving of figures and boxes in fragrant sandalwood.",
        description="Sandalwood carving is widely associated with Karnataka. District-level details about "
                    "practising artisans and training in Mysuru are being collected and will be updated after "
                    "local verification.",
        tools_materials="Sandalwood, carving knives and chisels.",
        techniques="Information is being collected and will be updated after local verification.")),

    ("salem", "textiles", "verified", "GI registered as “Salem Silk known as Salem Venpattu” (No. 94)",
     "GI Registry — Application 94", "https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/94", "venpattu",
     dict(name="Salem Venpattu (Silk) Weaving", slug="salem-venpattu-silk",
          summary="Pure white handloom silk dhotis and angavastrams with zari borders.",
          description="Salem Venpattu is white silk cloth woven in the Salem region, made into dhotis, veshtis "
                      "and sarees. Several silk handloom weavers' co-operative societies are registered as "
                      "authorised users of the GI.",
          history="The GI was filed by the Tamil Nadu Department of Handlooms and Textiles and registered in "
                  "2007–08.",
          tools_materials="Mulberry silk yarn, zari, handlooms.",
          techniques="Warping, handloom weaving, zari border weaving, finishing.")),
    ("salem", "textiles", "verified", "GI registered (Salem Fabric)", "GI Registry, Govt. of India", GI_REGISTRY,
     "loom", dict(name="Salem Handloom Fabric", slug="salem-handloom-fabric",
                  summary="Fine handloom cotton fabric woven in and around Salem.",
                  description="Salem is a long-standing handloom centre. Its cotton fabric is protected as a "
                              "Geographical Indication.",
                  tools_materials="Cotton yarn, handlooms, dyes.",
                  techniques="Yarn sizing, warping, weaving, finishing.")),
    ("salem", "metal", "verified", "GI application filed — awaiting registration (news reports, 2025)",
     "Tamil Nadu MSME — Salem District Export Action Plan", "https://msmeonline.tn.gov.in/deap/pdf/008.pdf",
     "anklet", dict(name="Silver Anklet (Kolusu) Making", slug="salem-silver-anklets",
                    summary="Hand-made silver anklets with intricate, recognisable Salem designs.",
                    description="Silver anklets made in Salem are popular across the country. The work involves "
                                "drawing silver wire, forming links and attaching small bells and motifs by hand.",
                    history="Manufacturers' associations have applied for a GI tag; as of 2025 the application "
                            "was still awaiting a decision.",
                    tools_materials="Silver, wire-drawing plates, small hammers, pliers, soldering tools.",
                    techniques="Melting and alloying, wire drawing, link forming, soldering, polishing.")),
    ("salem", "woodcraft", "verified", "GI application No. 410 (check registry for current status)",
     "GI Registry — Application 410", "https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/410",
     "carving", dict(name="Thammampatti Wood Carving", slug="thammampatti-wood-carving",
                     summary="Temple-style figures and chariot carving following Shilpa Shastra proportions.",
                     description="Carvers in Thammampatti, Gangavalli taluk, make deity figures, panels and temple "
                                 "chariots, following the rules and measurements of traditional iconography.",
                     history="The craft is practised by a hereditary community of carvers in the Thammampatti "
                             "area, between the Pachaimalai and Kolli hills.",
                     tools_materials="Locally available hardwoods, chisels, mallets, files.",
                     techniques="Natural seasoning of wood, measuring by iconographic rules, roughing, detailed carving.")),

    ("dhanbad", "bamboo", "pending", None, None, None, "bamboo", dict(
        name="Bamboo & Cane Craft", slug="dhanbad-bamboo-cane",
        summary="Candidate craft from the wider Jharkhand tradition — awaiting Dhanbad-specific verification.",
        description="Bamboo and cane work is part of Jharkhand's craft tradition. Whether and where it is "
                    "practised within Dhanbad District has not yet been verified. Information is being collected "
                    "and will be updated after local verification.")),
    ("dhanbad", "pottery", "pending", None, None, None, "pottery", dict(
        name="Terracotta Pottery", slug="dhanbad-terracotta",
        summary="Candidate craft from the wider Jharkhand tradition — awaiting Dhanbad-specific verification.",
        description="Terracotta and clay work is a candidate category. Information is being collected and will "
                    "be updated after local verification.")),
    ("dhanbad", "metal", "pending", None, None, None, "metal", dict(
        name="Traditional Metal Craft", slug="dhanbad-metal-craft",
        summary="Candidate craft from the wider Jharkhand tradition — awaiting Dhanbad-specific verification.",
        description="Traditional metal casting is a candidate category for research. Industrial or mining work "
                    "is not treated as a traditional craft on this portal. Information is being collected and "
                    "will be updated after local verification.")),
]

DESTINATIONS = [
    ("mysuru", "palace", ["mysore-silk-weaving", "mysore-rosewood-inlay", "mysore-traditional-painting"], dict(
        name="Mysuru Palace", slug="mysuru-palace", kind="Palace", location="Mysuru city",
        summary="The former royal residence of the Wodeyars and the centre of the Dasara festivities.",
        description="Mysuru Palace, also known as Amba Vilas, is the official residence of the Wodeyar family "
                    "and a landmark of Indo-Saracenic architecture. It is illuminated on special occasions and "
                    "is the focus of the Mysuru Dasara celebrations.",
        significance="Royal heritage closely tied to the patronage of Mysuru's crafts.")),
    ("mysuru", "hill", [], dict(
        name="Chamundi Hills", slug="chamundi-hills", kind="Hill & temple", location="East of Mysuru city",
        summary="Hilltop temple of Goddess Chamundeshwari overlooking the city.",
        description="Chamundi Hills rises above Mysuru and is crowned by the Chamundeshwari temple. A large "
                    "monolithic Nandi statue stands on the way to the summit.",
        significance="Chamundeshwari is the presiding deity of the Mysuru royal family.")),
    ("mysuru", "zoo", [], dict(
        name="Mysuru Zoo", slug="mysuru-zoo", kind="Zoological garden", location="Mysuru city",
        summary="Sri Chamarajendra Zoological Gardens, one of the oldest zoos in India.",
        description="Founded under royal patronage in the nineteenth century, the zoo is a popular family "
                    "destination close to the palace.")),
    ("mysuru", "gallery", ["mysore-traditional-painting", "ganjifa-cards"], dict(
        name="Jaganmohan Palace", slug="jaganmohan-palace", kind="Palace & art gallery", location="Mysuru city",
        summary="A historic palace that now houses an art gallery.",
        description="Jaganmohan Palace served the royal family before the main palace was rebuilt and now houses "
                    "the Jayachamarajendra Art Gallery, a good place to see traditional paintings.")),
    ("salem", "hill", ["salem-venpattu-silk"], dict(
        name="Yercaud Hills", slug="yercaud", kind="Hill station", location="Shevaroy Hills, Salem District",
        summary="A hill station in the Shevaroy range with coffee estates and a lake.",
        description="Yercaud sits in the Shevaroy (Servarayan) hills of the Eastern Ghats and is Salem's best "
                    "known getaway, with viewpoints, plantations and Yercaud Lake.")),
    ("salem", "temple", [], dict(
        name="Shevaroy (Servarayan) Temple", slug="shevaroy-temple", kind="Hill temple",
        location="Near Yercaud, Salem District",
        summary="Temple on one of the highest points of the Shevaroy hills.",
        description="The Servarayan temple stands near the summit of the Shevaroy hills above Yercaud and is "
                    "associated with local festivals of the hill communities.")),
    ("salem", "fort", [], dict(
        name="Sankagiri Fort", slug="sankagiri-fort", kind="Hill fort", location="Sankagiri, Salem District",
        summary="A historic hill fort with layered walls overlooking the plains.",
        description="Sankagiri Fort is built on a hill and is linked to the region's history in the eighteenth "
                    "and nineteenth centuries.")),
    ("dhanbad", "dam", [], dict(
        name="Maithon Dam", slug="maithon-dam", kind="Dam & reservoir", location="Barakar River, Dhanbad District",
        summary="A large reservoir on the Barakar river known for sunset views.",
        description="Maithon Dam was built across the Barakar river and is Dhanbad's main attraction, with wide "
                    "views of the reservoir and surrounding hills. The Kalyaneshwari temple is nearby.")),
    ("dhanbad", "dam", [], dict(
        name="Panchet Dam", slug="panchet-dam", kind="Dam & reservoir", location="Damodar River, Panchet",
        summary="A dam on the Damodar river set against the Panchet hills.",
        description="Panchet Dam is built across the Damodar River in the Panchet area and was inaugurated in "
                    "1959. It is a popular picnic spot.")),
    ("dhanbad", "lake", [], dict(
        name="Topchanchi Lake", slug="topchanchi-lake", kind="Lake", location="Topchanchi, along the Parasnath hills",
        summary="A forest-fringed lake created in 1915 on the slopes of the Parasnath hills.",
        description="Topchanchi Lake was created in 1915 along the slope of the Parasnath hills to supply water to "
                    "Jharia, and is now a calm, wooded picnic spot.")),
    ("dhanbad", "falls", [], dict(
        name="Bhatinda Falls", slug="bhatinda-falls", kind="Waterfall", location="Near Moonidih, Dhanbad",
        summary="A waterfall cascading over rocky boulders, about 14 km from Dhanbad station.",
        description="Bhatinda Falls is a picturesque waterfall amid greenery and rocks near Moonidih, especially "
                    "popular with visitors in winter.")),
]

DEST_SOURCES = {"mysuru": ("Mysuru District Administration — Tourism", "https://mysore.nic.in/en/tourism/"),
                "salem": ("Salem District Administration — Tourism", "https://salem.nic.in/tourism/"),
                "dhanbad": ("Dhanbad District Administration — Tourist Places", "https://dhanbad.nic.in/tourist-places/")}


def seed(reset=False):
    if reset:
        db.drop_all()
        db.create_all()
    if Region.query.first():
        return False

    regions = {}
    for r in REGIONS:
        regions[r["slug"]] = Region(verification_status="verified", last_verified=TODAY, featured=True, **r)
        db.session.add(regions[r["slug"]])
    db.session.flush()
    states, districts = seed_states_and_districts(
        db, State, Region, {r.name: r for r in regions.values()})
    cats = {}
    for name, slug, desc in CATEGORIES:
        cats[slug] = SkillCategory(name=name, slug=slug, description=desc)
        db.session.add(cats[slug])
    db.session.flush()

    skills = {}
    for reg, cat, status, gi, sname, surl, motif, f in SKILLS:
        s = TraditionalSkill(region_id=regions[reg].id, category_id=cats[cat].id, verification_status=status,
                             gi_status=gi, source_name=sname, source_url=surl, motif=motif,
                             last_verified=TODAY if status == "verified" else None, **f)
        skills[f["slug"]] = s
        db.session.add(s)
    db.session.flush()

    for reg, motif, rel, f in DESTINATIONS:
        sname, surl = DEST_SOURCES[reg]
        d = TourismDestination(region_id=regions[reg].id, motif=motif, verification_status="verified",
                               source_name=sname, source_url=surl, last_verified=TODAY, **f)
        d.related_skills = [skills[s] for s in rel]
        db.session.add(d)
    db.session.flush()

    # --------------------------------------- capitals: crafts & landmarks ----
    by_name = {}
    for (sname, dname), r in districts.items():
        by_name.setdefault(dname, r)
    for dname, cat, slug, name, summary, desc, gi, sname_, surl, motif in CAPITAL_CRAFTS:
        if dname not in by_name:
            continue
        r = by_name[dname]
        s = TraditionalSkill(region_id=r.id, category_id=cats[cat].id, verification_status="verified", gi_status=gi,
                             source_name=sname_, source_url=surl, motif=motif, last_verified=TODAY, name=name,
                             slug=slug, summary=summary, description=desc)
        skills[slug] = s
        db.session.add(s)
    db.session.flush()
    for dname, items in LANDMARKS.items():
        if dname not in by_name:
            continue
        r = by_name[dname]
        for name, kind, motif, summary in items:
            slug = slugify(name)
            d = TourismDestination(region_id=r.id, motif=motif, verification_status="verified", name=name, slug=slug,
                                   kind=kind, location=f"{r.name}, {r.state}", summary=summary, description=summary,
                                   source_name=INCREDIBLE_INDIA[0], source_url=INCREDIBLE_INDIA[1], last_verified=TODAY)
            if dname in CRAFT_LINKS:
                d.related_skills = [skills[CRAFT_LINKS[dname]]]
            db.session.add(d)
    db.session.flush()

    # ------------------------------- every district: official ODOP products ---
    from . import odop
    by_state = {}
    for (sname, dname) in districts:
        by_state.setdefault(sname, []).append(dname)
    for (sname, dname), items in odop.plan(by_state).items():
        r = districts[(sname, dname)]
        for row, basis, note in items:
            db.session.add(DistrictProduct(region_id=r.id, name=row["product"], category=row["category"],
                                           kind=odop.kind_of(row["category"]), basis=basis, basis_note=note,
                                           verification_status="verified", source_name=odop.SOURCE_NAME,
                                           source_url=odop.SOURCE_URL, last_verified=TODAY))
    db.session.flush()

    # ----------------------------------------------- users (demo accounts) ---
    admin = User(name="Portal Administrator", email="admin@portal.local", password_hash=hash_password("Admin@1234"),
                 role="admin")
    learner = User(name="Demo Learner", email="learner@demo.local", password_hash=hash_password("Learner@1234"),
                   role="learner", region_id=regions["mysuru"].id)
    artisan_u = User(name="Demo Artisan (Silk)", email="artisan@demo.local",
                     password_hash=hash_password("Artisan@1234"), role="artisan", region_id=regions["mysuru"].id)
    employer_u = User(name="Demo Employer", email="employer@demo.local",
                      password_hash=hash_password("Employer@1234"), role="employer", region_id=regions["mysuru"].id)
    db.session.add_all([admin, learner, artisan_u, employer_u])
    db.session.flush()
    db.session.add(LearnerProfile(user_id=learner.id, experience_level="beginner", preferred_location="Mysuru",
                                  interests="mysore-silk-weaving,mysore-traditional-painting", portfolio="[]",
                                  bio="Demo learner account for evaluating the portal."))

    def artisan(name, reg, locality, years, skill_slugs, user=None, bio=None):
        a = ArtisanProfile(user_id=user.id if user else None, display_name=name, region_id=regions[reg].id,
                           locality=locality, experience_years=years, verification_status="demo",
                           biography=bio or "Demonstration profile used to show how artisan pages work. "
                                            "Not a real person.",
                           languages="Kannada, English" if reg == "mysuru" else
                           "Tamil, English" if reg == "salem" else "Hindi, English",
                           available_for_training=True, show_contact=False,
                           source_name="Demonstration data")
        a.skills = [skills[s] for s in skill_slugs]
        db.session.add(a)
        return a

    a1 = artisan("Demo Artisan — Silk Weaver", "mysuru", "Mysuru (sample)", 18, ["mysore-silk-weaving"], artisan_u)
    a2 = artisan("Demo Artisan — Inlay Craftsperson", "mysuru", "Mysuru (sample)", 22, ["mysore-rosewood-inlay"])
    a3 = artisan("Demo Artisan — Traditional Painter", "mysuru", "Mysuru (sample)", 12,
                 ["mysore-traditional-painting", "ganjifa-cards"])
    a4 = artisan("Demo Artisan — Venpattu Weaver", "salem", "Salem (sample)", 15, ["salem-venpattu-silk",
                                                                                   "salem-handloom-fabric"])
    a5 = artisan("Demo Artisan — Wood Carver", "salem", "Thammampatti (sample)", 25, ["thammampatti-wood-carving"])
    a6 = artisan("Demo Artisan — Silversmith", "salem", "Salem (sample)", 9, ["salem-silver-anklets"])
    db.session.flush()
    for a, title in ((a1, "Sample work — silk border study"), (a2, "Sample work — inlay panel"),
                     (a3, "Sample work — gesso & gold study")):
        db.session.add(ArtisanPortfolio(artisan_id=a.id, title=title, description="Placeholder portfolio item "
                                        "(demonstration data)."))

    emp = EmployerProfile(user_id=employer_u.id, org_name="Demo Craft & Heritage Co-operative (Sample)",
                          org_type="craft", region_id=regions["mysuru"].id, verification_status="demo",
                          description="Demonstration employer account. Not a real organisation.")
    emp2 = EmployerProfile(org_name="Demo Hill Homestays (Sample)", org_type="tourism", region_id=regions["salem"].id,
                           verification_status="demo", description="Demonstration tourism business.")
    emp3 = EmployerProfile(org_name="Demo Lakeside Visitor Services (Sample)", org_type="tourism",
                           region_id=regions["dhanbad"].id, verification_status="demo",
                           description="Demonstration tourism business.")
    db.session.add_all([emp, emp2, emp3])
    db.session.flush()

    demo = dict(verification_status="demo", source_name="Demonstration data")

    def training(a, skill, reg, title, dur, seats, days, mode="in_person"):
        db.session.add(TrainingProgram(artisan_id=a.id, skill_id=skills[skill].id, region_id=regions[reg].id,
                                       title=title, duration=dur, fee=None, location=f"{regions[reg].name} (sample)",
                                       seats=seats, eligibility="Open to beginners aged 16+ (sample criteria)",
                                       deadline=TODAY + timedelta(days=days), mode=mode,
                                       description="Sample programme showing how training listings work. "
                                                   "Fees, seats and dates are illustrative only.", **demo))

    training(a1, "mysore-silk-weaving", "mysuru", "Introduction to Handloom Silk Weaving (Sample)", "8 weeks", 10, 20)
    training(a2, "mysore-rosewood-inlay", "mysuru", "Rosewood Inlay Foundations (Sample)", "12 weeks", 6, 35)
    training(a3, "mysore-traditional-painting", "mysuru", "Mysore Painting: Gesso & Gilding (Sample)", "6 weeks", 12, 14,
             "hybrid")
    training(a4, "salem-venpattu-silk", "salem", "Venpattu Weaving Basics (Sample)", "10 weeks", 8, 28)
    training(a5, "thammampatti-wood-carving", "salem", "Temple Wood Carving Apprentice Course (Sample)", "6 months", 5, 45)

    db.session.add(Apprenticeship(artisan_id=a5.id, skill_id=skills["thammampatti-wood-carving"].id,
                                  region_id=regions["salem"].id, title="Wood Carving Workshop Apprentice (Sample)",
                                  duration="12 months", stipend="To be confirmed (sample)",
                                  location="Thammampatti (sample)", seats=2, deadline=TODAY + timedelta(days=40),
                                  eligibility="Basic hand-tool experience preferred (sample)",
                                  description="Sample apprenticeship listing.", **demo))
    db.session.add(Apprenticeship(employer_id=emp.id, skill_id=skills["mysore-silk-weaving"].id,
                                  region_id=regions["mysuru"].id, title="Loom Apprentice — Silk Unit (Sample)",
                                  duration="9 months", stipend="To be confirmed (sample)", location="Mysuru (sample)",
                                  seats=3, deadline=TODAY + timedelta(days=25),
                                  eligibility="Beginners welcome (sample)", description="Sample apprenticeship.", **demo))

    def job(e, reg, cat, title, skill=None, days=30, exp="No prior experience"):
        db.session.add(JobListing(employer_id=e.id, region_id=regions[reg].id, category=cat, title=title,
                                  skill_id=skills[skill].id if skill else None, experience_required=exp,
                                  compensation="Not provided (sample)", location=f"{regions[reg].name} (sample)",
                                  deadline=TODAY + timedelta(days=days),
                                  required_skills="Interest in traditional crafts, reliability (sample)",
                                  description="Sample vacancy used to demonstrate the employment module. "
                                              "Not a real job opening.", **demo))

    job(emp, "mysuru", "craft", "Craft Demonstrator — Silk Weaving (Sample)", "mysore-silk-weaving", 21)
    job(emp, "mysuru", "artisan_assistant", "Artisan Assistant — Inlay Workshop (Sample)", "mysore-rosewood-inlay", 30)
    job(emp, "mysuru", "tourism", "Heritage Walk Guide (Sample)", None, 18, "1+ years guiding")
    job(emp2, "salem", "hospitality", "Homestay Host Assistant — Yercaud (Sample)", None, 26)
    job(emp2, "salem", "handloom", "Handloom Unit Helper (Sample)", "salem-handloom-fabric", 33)
    job(emp3, "dhanbad", "tourism", "Visitor Support Associate — Maithon (Sample)", None, 24)

    maithon = TourismDestination.query.filter_by(slug="maithon-dam").first()
    yercaud = TourismDestination.query.filter_by(slug="yercaud").first()
    palace = TourismDestination.query.filter_by(slug="mysuru-palace").first()
    db.session.add_all([
        TourismService(destination_id=palace.id, region_id=regions["mysuru"].id, employer_id=emp.id,
                       name="Silk Weaving Demonstration Visit (Sample)", service_type="craft_experience",
                       description="Sample craft experience linked to Mysuru's silk tradition.", **demo),
        TourismService(destination_id=yercaud.id, region_id=regions["salem"].id, employer_id=emp2.id,
                       name="Hill Homestay (Sample)", service_type="homestay", description="Sample service.", **demo),
        TourismService(destination_id=maithon.id, region_id=regions["dhanbad"].id, employer_id=emp3.id,
                       name="Local Guide Service (Sample)", service_type="guide", description="Sample service.", **demo),
    ])
    db.session.add(Notification(user_id=admin.id, title="Welcome, administrator",
                                body="Review the moderation queue to verify new submissions.", link="/admin"))
    db.session.commit()
    return True
