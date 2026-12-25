/**
 * WHAT THE CRAFT EXPLORER SHOWS FOR EACH CRAFT THE CENTRE HAS DOCUMENTED — GENERATED. DO NOT EDIT BY HAND.
 *
 * Written by scripts/build-craft-pages.ts, which says where every field comes from and holds the reviewed
 * tables. KalaVigyan read at 2026-12-25T05:47:45.800Z (catalogue version c297c0b6d0ae);
 * the Field Repository's raw materials and process steps read at 2026-12-25 04:42:15.272379+00. Each craft carries its
 * sources beside its values. scripts/content-2026-12-26-crafts.ts writes it.
 */

export type RegionLevel = "NATION" | "STATE" | "DISTRICT";

export interface CraftRegionRow {
  slug: string;
  name: string;
  level: RegionLevel;
  parent: string | null;
  latitude: number | null;
  longitude: number | null;
  source: string;
}

export interface CraftPicture {
  file: string;
  sha256: string;
  caption: string;
}

export interface SummaryEdit {
  from: string;
  to: string;
  reason: string;
}

export interface CraftPage {
  slug: string;
  catalogue: string;
  name: string;
  regionOnly: boolean;
  summary: string | null;
  summarySources: string[];
  summaryLevel: string | null;
  summaryEdits: SummaryEdit[];
  noSummary: string | null;
  region: string | null;
  regionSource: string;
  originYear: number | null;
  originNote: string | null;
  originSource: string | null;
  materials: string[];
  materialsSource: string;
  techniques: string[];
  techniquesSource: string;
  cover: string | null;
  pictures: CraftPicture[];
  localName: string | null;
  localNameLang: string | null;
  localNameSource: string | null;
}

export const KALAVIGYAN_READ_AT = "2026-12-25T05:47:45.800Z";

export const CRAFT_REGIONS: readonly CraftRegionRow[] = [
    {
      "slug": "india",
      "name": "India",
      "level": "NATION",
      "parent": null,
      "latitude": null,
      "longitude": null,
      "source": "the top of the tree; no pin, so nothing is counted at the centre of the map"
    },
    {
      "slug": "rajasthan",
      "name": "Rajasthan",
      "level": "STATE",
      "parent": "india",
      "latitude": 26.58333,
      "longitude": 73.83333,
      "source": "GeoNames 1258899, State of Rājasthān (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "gujarat",
      "name": "Gujarat",
      "level": "STATE",
      "parent": "india",
      "latitude": 23,
      "longitude": 71.75,
      "source": "GeoNames 1270770, State of Gujarāt (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "andhra-pradesh",
      "name": "Andhra Pradesh",
      "level": "STATE",
      "parent": "india",
      "latitude": 15.83333,
      "longitude": 79.75,
      "source": "GeoNames 1278629, State of Andhra Pradesh (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "uttar-pradesh",
      "name": "Uttar Pradesh",
      "level": "STATE",
      "parent": "india",
      "latitude": 27.25,
      "longitude": 80.75,
      "source": "GeoNames 1253626, Uttar Pradesh (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "uttarakhand",
      "name": "Uttarakhand",
      "level": "STATE",
      "parent": "india",
      "latitude": 30.25,
      "longitude": 79.25,
      "source": "GeoNames 1444366, State of Uttarākhand (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "tripura",
      "name": "Tripura",
      "level": "STATE",
      "parent": "india",
      "latitude": 24,
      "longitude": 92,
      "source": "GeoNames 1254169, Tripura (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "west-bengal",
      "name": "West Bengal",
      "level": "STATE",
      "parent": "india",
      "latitude": 24,
      "longitude": 88,
      "source": "GeoNames 1252881, West Bengal (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "odisha",
      "name": "Odisha",
      "level": "STATE",
      "parent": "india",
      "latitude": 20.5,
      "longitude": 84.41667,
      "source": "GeoNames 1261029, State of Odisha (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "tamil-nadu",
      "name": "Tamil Nadu",
      "level": "STATE",
      "parent": "india",
      "latitude": 11,
      "longitude": 78.33333,
      "source": "GeoNames 1255053, State of Tamil Nādu (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "karnataka",
      "name": "Karnataka",
      "level": "STATE",
      "parent": "india",
      "latitude": 14.66667,
      "longitude": 75.83333,
      "source": "GeoNames 1267701, State of Karnataka (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "meghalaya",
      "name": "Meghalaya",
      "level": "STATE",
      "parent": "india",
      "latitude": 25.5,
      "longitude": 91.33333,
      "source": "GeoNames 1263207, Meghālaya (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "jammu-and-kashmir",
      "name": "Jammu and Kashmir",
      "level": "STATE",
      "parent": "india",
      "latitude": 33.5329,
      "longitude": 75.40781,
      "source": "GeoNames 1269320, State of Jammu and Kashmīr (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "delhi",
      "name": "Delhi",
      "level": "STATE",
      "parent": "india",
      "latitude": 28.6667,
      "longitude": 77.1,
      "source": "GeoNames 1273293, National Capital Territory of Delhi (ADM1); the state's own point, not its capital"
    },
    {
      "slug": "jaipur",
      "name": "Jaipur",
      "level": "DISTRICT",
      "parent": "rajasthan",
      "latitude": 26.91962,
      "longitude": 75.78781,
      "source": "GeoNames 1269515, Jaipur (PPLA); the district's seat"
    },
    {
      "slug": "kachchh",
      "name": "Kachchh",
      "level": "DISTRICT",
      "parent": "gujarat",
      "latitude": 23.25397,
      "longitude": 69.66928,
      "source": "GeoNames 1275812, Bhuj (PPLA2); the district's seat"
    },
    {
      "slug": "krishna",
      "name": "Krishna",
      "level": "DISTRICT",
      "parent": "andhra-pradesh",
      "latitude": 16.18747,
      "longitude": 81.13888,
      "source": "GeoNames 1264637, Machilīpatnam (PPL); Machilipatnam, the district headquarters of Krishna"
    },
    {
      "slug": "bareilly",
      "name": "Bareilly",
      "level": "DISTRICT",
      "parent": "uttar-pradesh",
      "latitude": 28.36678,
      "longitude": 79.43167,
      "source": "GeoNames 1277013, Bareilly (PPL); Bareilly, the district headquarters"
    },
    {
      "slug": "west-tripura",
      "name": "West Tripura",
      "level": "DISTRICT",
      "parent": "tripura",
      "latitude": 23.83605,
      "longitude": 91.27939,
      "source": "GeoNames 1279290, Agartala (PPLA); the district's seat"
    },
    {
      "slug": "azamgarh",
      "name": "Azamgarh",
      "level": "DISTRICT",
      "parent": "uttar-pradesh",
      "latitude": 26.06832,
      "longitude": 83.18358,
      "source": "GeoNames 1278083, Azamgarh (PPLA2); the district's seat"
    },
    {
      "slug": "nadia",
      "name": "Nadia",
      "level": "DISTRICT",
      "parent": "west-bengal",
      "latitude": 23.40576,
      "longitude": 88.49073,
      "source": "GeoNames 1265859, Krishnanagar (PPL); Krishnanagar, the district headquarters of Nadia"
    },
    {
      "slug": "agra",
      "name": "Agra",
      "level": "DISTRICT",
      "parent": "uttar-pradesh",
      "latitude": 27.18333,
      "longitude": 78.01667,
      "source": "GeoNames 1279259, Agra (PPLA2); the district's seat"
    },
    {
      "slug": "varanasi",
      "name": "Varanasi",
      "level": "DISTRICT",
      "parent": "uttar-pradesh",
      "latitude": 25.31668,
      "longitude": 83.01041,
      "source": "GeoNames 1253405, Varanasi (PPL); Varanasi, the district headquarters"
    },
    {
      "slug": "kanchipuram",
      "name": "Kanchipuram",
      "level": "DISTRICT",
      "parent": "tamil-nadu",
      "latitude": 12.83515,
      "longitude": 79.70006,
      "source": "GeoNames 1268159, Kanchipuram (PPL); Kanchipuram, the district headquarters"
    },
    {
      "slug": "mysuru",
      "name": "Mysuru",
      "level": "DISTRICT",
      "parent": "karnataka",
      "latitude": 12.29791,
      "longitude": 76.63925,
      "source": "GeoNames 1262321, Mysuru (PPLA2); the district's seat"
    },
    {
      "slug": "west-khasi-hills",
      "name": "West Khasi Hills",
      "level": "DISTRICT",
      "parent": "meghalaya",
      "latitude": 25.51704,
      "longitude": 91.26484,
      "source": "GeoNames 1261205, Nongstoin (PPL); Nongstoin, the district headquarters of West Khasi Hills"
    },
    {
      "slug": "anand",
      "name": "Anand",
      "level": "DISTRICT",
      "parent": "gujarat",
      "latitude": 22.55251,
      "longitude": 72.9552,
      "source": "GeoNames 1278685, Anand (PPLA2); the district's seat"
    },
    {
      "slug": "kallakurichi",
      "name": "Kallakurichi",
      "level": "DISTRICT",
      "parent": "tamil-nadu",
      "latitude": 11.73379,
      "longitude": 78.95925,
      "source": "GeoNames 12165956, Kallakurichi (PPLA2); the district's seat"
    },
    {
      "slug": "srinagar",
      "name": "Srinagar",
      "level": "DISTRICT",
      "parent": "jammu-and-kashmir",
      "latitude": 34.08565,
      "longitude": 74.80555,
      "source": "GeoNames 1255634, Srinagar (PPLA); the district's seat"
    },
    {
      "slug": "spsr-nellore",
      "name": "SPSR Nellore",
      "level": "DISTRICT",
      "parent": "andhra-pradesh",
      "latitude": 14.44992,
      "longitude": 79.98697,
      "source": "GeoNames 1261529, Nellore (PPLA2); the district's seat"
    },
    {
      "slug": "central-delhi",
      "name": "Central Delhi",
      "level": "DISTRICT",
      "parent": "delhi",
      "latitude": 28.64528,
      "longitude": 77.24562,
      "source": "GeoNames 1273435, Darya Ganj (PPLX); Darya Ganj, the headquarters of the Central Delhi district"
    },
    {
      "slug": "cuttack",
      "name": "Cuttack",
      "level": "DISTRICT",
      "parent": "odisha",
      "latitude": 20.46497,
      "longitude": 85.87927,
      "source": "GeoNames 1273780, Cuttack (PPL); Cuttack, the district headquarters"
    }
  ];

export const CRAFT_PAGES: readonly CraftPage[] = [
    {
      "slug": "dabu-hand-block-printing",
      "catalogue": "Dabu-Hand-Block-Printing",
      "name": "Dabu Hand Block Printing",
      "regionOnly": true,
      "summary": null,
      "summarySources": [],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": null,
      "region": "rajasthan",
      "regionSource": "the state of all 2 approved artisans, whose homes are in 2 districts (Chittorgarh, Balotra)",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [],
      "materialsSource": "",
      "techniques": [],
      "techniquesSource": "",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "bagru-hand-block-print",
      "catalogue": "Bagru-Hand-Block-Print",
      "name": "Bagru Hand Block Print",
      "regionOnly": false,
      "summary": "Bagru Hand Block Print is a registered geographical indication produced in Bagru, Kaladera, Jahota and Jairampura in Jaipur district, Rajasthan, with Bagru town the main production centre. Its traditional skill is described as an asset of the Chhipas of Bagru, and its designs are stamped with wooden hand blocks, mostly on cotton. The GI application describes its colours as mostly vegetable dyes, while Kathju and Kashyap reported in 2025, citing Gaatha, chemical dyes in abundance and natural dyes only for specific orders. Traditional prints are dominated by red and black on a mostly off-white or cream ground, and Bagru is known for its mastery of dabu, a resist printed with thick black mud paste.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Bagru-Hand-Block-Print, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "jaipur",
      "regionSource": "the home district of all 2 approved artisans in the Field Repository: Jaipur, Rajasthan",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Cow dung",
        "Sesame oil",
        "Soda ash",
        "Harda",
        "Alum",
        "Syahi",
        "Alizarin",
        "Dhawai flower",
        "Sawdust",
        "Dabu resist paste",
        "Indigo",
        "Molasses",
        "Pawar seeds",
        "Lime",
        "Pomegranate rind",
        "Turmeric",
        "Block wood"
      ],
      "materialsSource": "the materials of KalaVigyan's 12 process stages",
      "techniques": [
        "Scouring",
        "Harda (myrobalan) treatment",
        "Printing with mordants",
        "Ageing the printed cloth",
        "Washing out excess mordant",
        "Alizarin dyeing",
        "Dabu resist printing",
        "Indigo dyeing",
        "Yellow dyeing",
        "Fixing the yellow with alum",
        "Final washing",
        "Carving the printing blocks"
      ],
      "techniquesSource": "KalaVigyan's 12 process stages, by name",
      "cover": "w2-02.jpg",
      "pictures": [
        {
          "file": "w2-02.jpg",
          "sha256": "2c89b7f31d77060326f426dfd309de21b7346b19abd8f1e3216645a5e84f1609",
          "caption": "Natural gum and coarse powder for Giriraj Prasad Chhipa’s Bagru hand block printing, with carved blocks behind"
        },
        {
          "file": "w2-08.jpg",
          "sha256": "b926709b0848bc182704655174e1f7ca046ad29986625c16b5b70b65c82b4856",
          "caption": "Hands at work over buckets for Sanjay Chhipa’s Bagru hand block printing"
        },
        {
          "file": "w2-16.jpg",
          "sha256": "808ed3ef5e574f6562e53c2020b2582d2fca6cf410cf730112a9c65d3f0a8691",
          "caption": "Two bags of raw materials, brown and bright yellow, for Sanjay Chhipa’s Bagru hand block printing"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "sanganeri-hand-block-printing",
      "catalogue": "Sanganeri-Hand-Block-Printing",
      "name": "Sanganeri Hand Block Printing",
      "regionOnly": false,
      "summary": "Sanganeri hand block printing stamps designs on cloth with wooden hand blocks, mainly in Sanganer town and nearby villages of Jaipur district, on a white base, as the GI application specifies, with delicate floral motifs. The GI application states that its art and skill are limited to the Chhipa community, while Kharadi turners make the blocks from dried shisham, gurjan, mango and teak wood. George Watt called Sanganer the very metropolis of India's calico-printing craft in art conceptions and technique, and Ritu Kumar named fast colours and well-proportioned lyrical motifs as its printers' main contributions. The GI application calls tapai, the sun bleaching that whitens a ground over-dyed by alizarin, the most typical part of Sanganeri production.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Sanganeri-Hand-Block-Printing, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "jaipur",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Jaipur, Rajasthan",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Cow dung",
        "Soap and de-sizing agents",
        "Harda",
        "Iron from rusted horseshoes",
        "Alum",
        "Begar",
        "Syahi",
        "Water",
        "Alizarin",
        "Dhawai flower",
        "Dabu resist paste",
        "Sawdust",
        "Indigo",
        "Jaggery",
        "Lime",
        "Pomegranate rind",
        "Turmeric",
        "Block wood"
      ],
      "materialsSource": "the materials of KalaVigyan's 13 process stages",
      "techniques": [
        "Scouring",
        "Harda treatment",
        "Mordant printing",
        "Ageing",
        "Washing out excess mordant",
        "Alizarin dyeing",
        "Sun bleaching",
        "Resist printing",
        "Indigo dyeing",
        "Yellow dyeing",
        "Alum fixing of the yellow",
        "Final washing",
        "Block carving"
      ],
      "techniquesSource": "KalaVigyan's 13 process stages, by name",
      "cover": "w2-06.jpg",
      "pictures": [
        {
          "file": "w2-06.jpg",
          "sha256": "c23b1df9180912bde926d48371a0c06b6b00a10b85cda442007d1c42f6108642",
          "caption": "Gums, bark and other raw materials for Madan Mohan Choudhry’s Sanganeri hand block printing"
        },
        {
          "file": "w2-13.jpg",
          "sha256": "ce013627530610fa2b67d3d19b01d8c3173f210bcc6ec3e9169eb67b724c47a6",
          "caption": "Dried flowers among Madan Mohan Choudhry’s Sanganeri dye materials"
        },
        {
          "file": "w2-17.jpg",
          "sha256": "2ce09975b300571ff195c44d8e3a0ad582581e396e65a4941f39b47d9b3acdbd",
          "caption": "Red-brown powder and dried roots among Madan Mohan Choudhry’s Sanganeri materials"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "kutch-ajrakh",
      "catalogue": "Kutch-Ajrakh",
      "name": "Kutch Ajrakh",
      "regionOnly": false,
      "summary": "Kutch Ajrakh is an elaborate resist block-printing technique of direct and resist printing and dyeing, made by Khatri artisans as a double-sided textile. Its tradition is kept up in the Kutch villages of Ajrakhpur, Dhamadka and Khavda, and its process and designs are common to Sindh, where it originated, and to Barmer district of Rajasthan. A traditional piece needs all four colours, blue, black, red and white, and the most highly prized cloths were printed identically on both sides.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Kutch-Ajrakh, 3 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "kachchh",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Kachchh, Gujarat",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Camel dung",
        "Castor oil",
        "Soda ash",
        "Myrobalan",
        "Gum arabic",
        "Lime",
        "Tamarind seed powder",
        "Fuller's earth",
        "Gram flour",
        "Jaggery",
        "Ferrous sulphate",
        "Scrap iron",
        "Alum",
        "Clay",
        "Millet flour",
        "Indigo",
        "Casatoria seeds",
        "Sajikhar salt",
        "Caustic soda",
        "Sodium hydrosulphite",
        "Al root",
        "Alizarin",
        "Madder",
        "Tamarisk galls",
        "Water",
        "Shisham wood",
        "Teak wood"
      ],
      "materialsSource": "the materials of KalaVigyan's 14 process stages",
      "techniques": [
        "Scouring",
        "Myrobalan treatment",
        "Outline resist printing",
        "Drying the outline print",
        "Iron-black printing",
        "Alum mordant printing",
        "Gach and khor resist printing",
        "Indigo dyeing",
        "Washing",
        "Red dyeing",
        "Second round of gach, indigo, washing and rang",
        "Sun bleaching on the river bank",
        "Final wash",
        "Block carving"
      ],
      "techniquesSource": "KalaVigyan's 14 process stages, by name",
      "cover": "w2-11.jpg",
      "pictures": [
        {
          "file": "w2-11.jpg",
          "sha256": "a4297a31798ccb1114da82cbe2c9830d5b0cbc597d200958f86c19e07ab7c89c",
          "caption": "Manjistha, or Indian madder root, among Khatri Ibrahim Isha’s Kutch Ajrakh materials"
        }
      ],
      "localName": "اجرڪ",
      "localNameLang": "sd-Arab",
      "localNameSource": "KalaVigyan's page, its local names (sd, Arab script)"
    },
    {
      "slug": "machilipatnam-kalamkari",
      "catalogue": "Machilipatnam-Kalamkari",
      "name": "Machilipatnam Kalamkari",
      "regionOnly": false,
      "summary": "The GI application describes Machilipatnam Kalamkari as visually identified by all-over floral twine and Persian designs, block printed by traditional laborious methods with natural vegetable dyes. Production is centred on Pedana town and nearby Machilipatnam, Polavaram and Kappaladoddi in Krishna district, Andhra Pradesh; the GI application adds Chirala. It is one of the two main kalamkari styles: Machilipatnam designs are first block printed with carved wooden blocks, whereas Srikalahasti textiles are painted with pens. Production is carried out in karkhanas, commercial workshops where block makers, washers and printers work under the same roof.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Machilipatnam-Kalamkari, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "krishna",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Krishna, Andhra Pradesh",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Kora (grey) cotton long cloth",
        "Buffalo or goat dung",
        "Buffalo milk",
        "Myrobalan fruit",
        "Alum",
        "Karam",
        "Kasim",
        "Alizarin",
        "Madder",
        "Pomegranate rind",
        "Rice or paddy husk",
        "Jajaku leaves",
        "Milk",
        "Rice starch",
        "Indigo",
        "Soap",
        "Groundnut oil",
        "Teak wood",
        "Titanium dioxide",
        "Beeswax",
        "Lime",
        "Tandipa ginjalu seeds"
      ],
      "materialsSource": "the materials of KalaVigyan's 15 process stages",
      "techniques": [
        "Grey cloth cutting",
        "Bleaching in dung solution",
        "Myrobalan mordanting",
        "Block printing of outline, background and filling",
        "Washing in flowing water",
        "Boiling in the dye bath",
        "Starching",
        "Printing and painting of secondary colours",
        "Alum treatment",
        "Washing with soap",
        "Block making",
        "Wax resist",
        "Indigo vat dyeing",
        "Wax removal by boiling",
        "Scouring in hot alkali"
      ],
      "techniquesSource": "KalaVigyan's 15 process stages, by name",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "cane-bamboo-craft",
      "catalogue": "Cane-Bamboo-Craft",
      "name": "Cane & Bamboo Craft",
      "regionOnly": false,
      "summary": "Cane and bamboo craft works bamboo, a woody, strong and exceptionally fast-growing grass, and cane, the solid, strong and highly flexible stem of climbing rattan palms. People have used bamboo since time immemorial to craft utilitarian, decorative and even ritualistic objects, and in North-East India bamboo craftsmanship is popular and widespread among the ethnic groups. The craft is practised in Assam, Tripura and the North Eastern States, and in Kerala, Odisha, West Bengal and Tamil Nadu. Starch makes bamboo more attractive to microorganisms and rattan liable to fungi and insects; treatments include water leaching, smoking, boron salts and, for cane, curing in a hot oil bath.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Cane-Bamboo-Craft, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": null,
      "regionSource": "none: its 4 approved artisans live in 2 states (Jammu and Kashmir, Uttarakhand)",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Bamboo culm",
        "Mud bed",
        "Water",
        "Smoke from the hearth",
        "Castor oil",
        "Calcium carbonate",
        "Slaked lime",
        "Borax",
        "Boric acid",
        "Copper chrome arsenic",
        "Cane",
        "Coconut oil",
        "Diesel oil",
        "Kerosene",
        "Palm oil",
        "Silica",
        "Sulphur dioxide",
        "Rayon thread",
        "Bambusa affinis"
      ],
      "materialsSource": "the materials of KalaVigyan's 22 process stages",
      "techniques": [
        "Harvesting and preparation",
        "Designing",
        "Weaving and assembling",
        "Finishing",
        "Felling bamboo culms",
        "Leaving felled culms standing with their leaves",
        "Water leaching",
        "Smoking over the hearth",
        "Baking and heat treatment over fire",
        "Lime washing",
        "Treatment with boron salts and other preservatives",
        "Splitting into strips and slivers",
        "De-skinning bamboo",
        "Heat bending of cane",
        "Air-drying rattan",
        "Oil curing of cane",
        "Deglazing: removing the silicified epidermis",
        "Sulphur dioxide fumigation of cane",
        "Coiled and plaited basketry",
        "Weaving bamboo mats on hand-operated looms",
        "Painting bamboo mats",
        "Making bamboo furniture"
      ],
      "techniquesSource": "KalaVigyan's 22 process stages, by name",
      "cover": "w2-09.jpg",
      "pictures": [
        {
          "file": "w2-09.jpg",
          "sha256": "8a391a8a8b6d305d9f8a7e32d1527583889d5bf032f7e25cc665a76b00cd1e65",
          "caption": "Split bamboo strips for Rashpal Singh Billoria’s bamboo art"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "bareilly-cane-bamboo-craft",
      "catalogue": "Bareilly-Cane-Bamboo-Craft",
      "name": "Bareilly Cane & Bamboo Craft",
      "regionOnly": false,
      "summary": "The GI application says that in Bareilly, Uttar Pradesh, cane and bamboo, and in one passage also wood, are the most commonly used materials for furniture and household items needed in daily life. The GI application makes the furniture frame of thick bamboo by heating, bending and joining (another passage says thick cane), finally rounded with thin processed cane called gola. The district administration calls Bareilly a production centre for cane (bans) furniture, and the GI journal text of December 2023 says nearly 1500 artisans are engaged in furniture work in Bareilly in bamboo, cane and wood. Bareilly Cane & Bamboo Craft, which the GI registry's record names Bareilly Furniture, is GI application 926, advertised in Geographical Indications Journal 187 and registered with certificate 639 on 16 April 2024.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Bareilly-Cane-Bamboo-Craft, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "bareilly",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: Bareilly, Uttar Pradesh",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Cane",
        "Bamboo",
        "Sandpaper",
        "Thin processed cane",
        "Varnish",
        "Water",
        "Adhesive",
        "Iron nails",
        "Pencil cane",
        "Thick cane"
      ],
      "materialsSource": "the materials of KalaVigyan's 11 process stages",
      "techniques": [
        "Collecting raw cane from the forests",
        "Scraping the upper layer of the cane",
        "Cutting cane and bamboo to size",
        "Splitting into strips",
        "Heating and bending",
        "Removing burns from the bent cane",
        "Weaving cane around the frame",
        "Varnishing",
        "Soaking in water",
        "Joining, nailing and binding",
        "Smoothing the bamboo frame"
      ],
      "techniquesSource": "KalaVigyan's 11 process stages, by name",
      "cover": "w2-19.jpg",
      "pictures": [
        {
          "file": "w2-19.jpg",
          "sha256": "6a6c85137e985207626cfc425363623ba1ff2399323551cf56e98b9e6d9b45df",
          "caption": "Md. Nadeem’s cane basket, almost complete, with half-split cane woven round the sides"
        },
        {
          "file": "w2-01.jpg",
          "sha256": "6694089295e4fb6c5f1ee258e9ee24b87bb3e3722c02c909030eae8097db664f",
          "caption": "Laying the base of Md. Nadeem’s Bareilly cane basket"
        },
        {
          "file": "w2-03.jpg",
          "sha256": "5d56438b7a2ffd905d976af8591094e16fd1a61d6a80ee783baf07c5aa5d991a",
          "caption": "Md. Nadeem’s cane basket: stripping the canes"
        },
        {
          "file": "w2-05.jpg",
          "sha256": "77dba7ff92f4cb3b049f095aa1d754b8314cf87db1f616c7f517e9c08adbf671",
          "caption": "Md. Nadeem’s cane basket: the round cane ring, bound in thin strips"
        },
        {
          "file": "w2-07.jpg",
          "sha256": "a94f52e1e38b44d8dbc86a33437160c11ee94cfbf4d609f1e723b10284f1156d",
          "caption": "Md. Nadeem’s cane basket: thin cane strips wound over the ring to hide the nails"
        },
        {
          "file": "w2-10.jpg",
          "sha256": "64ee3a0bde6e588933fce1f271f94a490fc49cb16da0aff13eb0ac0c2096337a",
          "caption": "Md. Nadeem’s cane basket: cane sticks fixed across the ring for rigidity"
        },
        {
          "file": "w2-12.jpg",
          "sha256": "069510578e7ae95090d20629656ce55482ed7f29b5a4b3d7d445ed02efec5055",
          "caption": "Md. Nadeem’s cane basket: adding height"
        },
        {
          "file": "w2-18.jpg",
          "sha256": "1f3c2c3dea215b8cc771e9f894607efa6fd1f63b7dd34f9462e26a52ce3ffc65",
          "caption": "Md. Nadeem’s cane basket: weaving half-split cane round the sides"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "uttarakhand-ringal-craft",
      "catalogue": "Uttarakhand-Ringal-Craft",
      "name": "Uttarakhand Ringal Craft",
      "regionOnly": false,
      "summary": "The GI application describes ringal weaving as an age-old craft of Uttarakhand, in which a special species of dwarf ringal, a thin reed-like bamboo, is woven into baskets, bins, mats and other utility items. Its weavers are known as Rudiya or Rudia, whom Sundriyal and Sundriyal describe as mainly marginalised scheduled caste families, and the GI application names Chamoli, Bageshwar, Pithoragarh, Almora and Rudraprayag among the places where ringal weaving gives a livelihood. The GI application names four ringal species, and elsewhere five, and sources differ on which species is dev ringal and which weavers use most. Uttarakhand Ringal Craft is registered as a geographical indication under application 652, with certificate number 391 dated 14 September 2021.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Uttarakhand-Ringal-Craft, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "uttarakhand",
      "regionSource": "the state of all 2 approved artisans, whose homes are in 2 districts (Rudraprayag, Bageshwar)",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Ringal",
        "Ghingaroo stems",
        "Cow dung and cow urine",
        "Sauda bark",
        "Water"
      ],
      "materialsSource": "the materials of KalaVigyan's 10 process stages",
      "techniques": [
        "Harvesting ringal",
        "Light peeling of the bark",
        "Splitting into strips",
        "Scraping and flattening the strips",
        "Weaving the base and walls",
        "Fitting the rim",
        "Coating and smoke-curing",
        "Drying",
        "Colouring the strips",
        "Weaving a winnow"
      ],
      "techniquesSource": "KalaVigyan's 10 process stages, by name",
      "cover": "w2-14.jpg",
      "pictures": [
        {
          "file": "w2-14.jpg",
          "sha256": "92f8d4124e5006aeb21982b3dff40cada3d7900adac766444f97845e09143a23",
          "caption": "A ringal stem and fine split strips for Ankit Shah’s Uttarakhand Ringal products"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "bamboo-root-carving",
      "catalogue": "Bamboo-Root-Carving",
      "name": "Bamboo Root Carving",
      "regionOnly": false,
      "summary": "A bamboo is a grass: its bundles lie scattered through it in the monocotyledon’s way and run lengthwise, and most culms grow no further after their first year. Tripura’s root carvers work mostly with barak, digging the root that remains out of the soil with spades, hoes and axes once the bamboo above has been cut and sold. From it, a carver says, they carve all the gods and goddesses that exist. They use only mature bamboo, at least 3 years old, because younger bamboo may crack, decay or be damaged by insects. And roots are growing scarce, the carvers say, as bamboo forests are cleared to plant highly profitable rubber.",
      "summarySources": [
        "KalaVigyan's monograph, its masthead lede, https://kalavigyan.vercel.app/crafts/Bamboo-Root-Carving"
      ],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": null,
      "region": "west-tripura",
      "regionSource": "the home district of all 2 approved artisans in the Field Repository: West Tripura, Tripura",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Bamboo root",
        "Fevicol",
        "Sandpaper",
        "Bamboo culm"
      ],
      "materialsSource": "the raw materials of its 10 approved products in the Field Repository, through FR_MATERIALS",
      "techniques": [
        "Extract the root",
        "Select a mature root",
        "Trim and clean",
        "Rough shaping",
        "Mark the features",
        "Planing",
        "Form development",
        "Detail carving",
        "Surface refinement and repair",
        "First sanding",
        "Seal and sun-dry",
        "Final sanding",
        "Varnish"
      ],
      "techniquesSource": "the steps of its approved process in the Field Repository, \"Carving a Bamboo Root Figure (Tripura)\"",
      "cover": "w1-10.jpg",
      "pictures": [
        {
          "file": "w1-10.jpg",
          "sha256": "47eff5d6b6d147ee4f4c37f58cff952e2be273e6544e3f9f332622584a3c9cb8",
          "caption": "Radha and Krishna in polished bamboo root, by Kartik Shil"
        },
        {
          "file": "w1-04.jpg",
          "sha256": "0f26515a1013cd6b4d85d6c047562c91d4ac2200ed7a547c31c095ac71a6d5f0",
          "caption": "A goddess face carved in bamboo root, by Arjun Das"
        },
        {
          "file": "w1-15.jpg",
          "sha256": "bb79c7d80878f52a6c1a754fa311688f83c31215139af9b071a80cc40e576763",
          "caption": "A Shiva face bust in bamboo root, by Arjun Das"
        },
        {
          "file": "w1-20.jpg",
          "sha256": "f34c8c16ccc84173ac0f4559133ab0c660e3041c3125ed4bd276afb6bb09e81b",
          "caption": "A bamboo wall mask with a side knot, by Kartik Shil"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "blue-pottery-of-jaipur",
      "catalogue": "Blue-Pottery-Of-Jaipur",
      "name": "Blue Pottery of Jaipur",
      "regionOnly": false,
      "summary": "Blue pottery of Jaipur is completely hand painted, its GI documents describe it as based on ground quartz, and its blue from cobalt oxide is so dominant that it is easily recognised. The statement of case names families in Jaipur and in villages such as Neota, Muhana, Mahalan and Kot Jewar, while a Kot Jewar potter says that at other centres like Jaipur, Mahla and Nevta the units shut down with time. Turko-Persian in origin, the blue glaze technique travelled to India in the 14th century, and in Jaipur blue glaze pottery thrived under the School of Art founded in 1866.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Blue-Pottery-Of-Jaipur, 3 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "jaipur",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: Jaipur, Rajasthan",
      "originYear": null,
      "originNote": "Turko-Persian in origin, the blue glaze technique travelled to India in the 14th century, and in Jaipur blue glaze pottery thrived under the School of Art founded in 1866.",
      "originSource": "KalaVigyan's lede, verbatim",
      "materials": [
        "Katira gond",
        "Fuller's earth",
        "Powdered glass",
        "Quartz powder",
        "Rock salt",
        "Soda bicarbonate",
        "Maida",
        "Borax",
        "Boric acid",
        "Potassium nitrate",
        "Sindoor",
        "Zinc oxide",
        "Burnt wood ash",
        "Cobalt oxide",
        "Copper oxide",
        "Charcoal",
        "Khezadi wood"
      ],
      "materialsSource": "the materials of KalaVigyan's 10 process stages",
      "techniques": [
        "Preparation of dough",
        "Glaze making",
        "Fabrication of the wares",
        "Addition of the base",
        "Finishing",
        "Application of white base colour",
        "Painting the design",
        "Dipping in glaze",
        "Loading of articles in the kiln",
        "Firing"
      ],
      "techniquesSource": "KalaVigyan's 10 process stages, by name",
      "cover": "w3-18.jpg",
      "pictures": [
        {
          "file": "w3-18.jpg",
          "sha256": "2effac443e19f59fa0c4c3c5e406f31975b1d3ad57f32b28c0eb41d3dfcc8bcb",
          "caption": "A Jaipur blue pottery wall plate painted with a peacock, by Nandkishor Kumawat"
        },
        {
          "file": "w3-03.jpg",
          "sha256": "1d83243cd6c30cef908b738fa1232fdbaf46e3cba9c156b265946c7470d73786",
          "caption": "A Jaipur blue pottery mug, by Reena Parajapati"
        },
        {
          "file": "w3-13.jpg",
          "sha256": "2b56724577da38aa09ef80b236f659791d26d681cf14829cffbb8f0a22d3ea8b",
          "caption": "A Jaipur blue pottery pen stand, by Nandkishor Kumawat"
        },
        {
          "file": "w3-24.jpg",
          "sha256": "5fa5c28447157218eb0f04398fcc113c6b694829e6a91cb6f6ba358986f8217c",
          "caption": "A Jaipur blue pottery candle stand, by Manisha Verma"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "nizamabad-black-pottery",
      "catalogue": "Nizamabad-Black-Pottery",
      "name": "Nizamabad Black Pottery",
      "regionOnly": false,
      "summary": "Nizamabad black pottery is a clay ware with a dark lustrous body and a shiny black surface engraved with silver patterns, made at Nizamabad in Azamgarh district of Uttar Pradesh. Folkartopedia notes that its black is not paint, Handmade in India credits a clay slip and reduction firing, and other sources describe smoke trapped during the firing and oxygen kept out of the kiln. The incised designs are filled with a silvery powder that sources describe as tin, as mercury and tin, as zinc and mercury, as lead, zinc and mercury, or as glass, zinc and mercury. Traditionally made by Prajapati potters, it is a registered geographical indication that received its GI tag in 2015.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Nizamabad-Black-Pottery, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "azamgarh",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: Azamgarh, Uttar Pradesh",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Pond clay",
        "Goat excreta",
        "Goat's milk",
        "Water",
        "Vegetable matter",
        "Mustard oil",
        "Cow dung",
        "Rice husk",
        "Sawdust",
        "Wood",
        "Oil",
        "Glass",
        "Lead",
        "Mercury",
        "Tin",
        "Zinc",
        "Cotton cloth",
        "Adhatoda leaves",
        "Adusath leaves",
        "Bamboo leaves",
        "Caustic soda",
        "Clay slip",
        "Kavis",
        "Mango bark",
        "Yellow mud",
        "Lacquer"
      ],
      "materialsSource": "the materials of KalaVigyan's 14 process stages",
      "techniques": [
        "Digging and storing the clay",
        "Preparing the clay",
        "Throwing on the wheel",
        "First baking",
        "Washing with vegetable matter",
        "Burnishing with mustard oil",
        "Incising the designs",
        "Smoke firing",
        "Oiling and baking again",
        "Filling the grooves",
        "Washing and polishing",
        "Drying and trimming on the wheel",
        "Dipping in the slip",
        "Coating with lacquer"
      ],
      "techniquesSource": "KalaVigyan's 14 process stages, by name",
      "cover": "w3-12.jpg",
      "pictures": [
        {
          "file": "w3-12.jpg",
          "sha256": "877844ab1c0b1c8c9bd5e3c6b1af7651194ec5085ba0bb7f188196f813fcbc37",
          "caption": "An owl money box (gullak) in Nizamabad black pottery, by Vivek Kumar Prajapati"
        },
        {
          "file": "w3-06.jpg",
          "sha256": "fc9ed778699f1da1f378a5445778a432006b9504ec2b72847d916ec15aaa0e0d",
          "caption": "Freshly thrown pots drying before firing, for Nizamabad black pottery"
        },
        {
          "file": "w3-20.jpg",
          "sha256": "44a914b7117a38b0da49646469a6cbaa627c3399b04cf5f3c3e64f1a7d657544",
          "caption": "A Nizamabad black pottery figure of a musician, by Vivek Kumar Prajapati"
        },
        {
          "file": "w3-25.jpg",
          "sha256": "bfdd4e1c29669c9baf2e67e06392779794ac27a61f7089c4accaffe903119eeb",
          "caption": "Silver-white flowers on a small Nizamabad black pottery pot, by Vivek Kumar Prajapati"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "krishnanagar-terracotta",
      "catalogue": "Krishnanagar-Terracotta",
      "name": "Krishnanagar Terracotta",
      "regionOnly": false,
      "summary": null,
      "summarySources": [],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": "KalaVigyan's lede for it tells the Ghurni clay dolls' story, the Ghurni Clay Doll Craft's, with no sentence about the terracotta itself, and the site's own copy gives it no descriptor",
      "region": "west-bengal",
      "regionSource": "the state of all 4 approved artisans, whose homes are in 2 districts (Nadia, Bankura)",
      "originYear": null,
      "originNote": "Museums Victoria, the RCCH brochure and the Deccan Herald say Maharaja Krishnachandra of Krishnanagar brought families of potters from Dhaka and Natore in 1728 and settled them in Ghurni, while other sources say only that the artisans are said or believed to have been brought or invited.",
      "originSource": "KalaVigyan's lede, verbatim; it says its sources differ, and so does the note",
      "materials": [
        "Soil or deltaic mud",
        "Cotton wool",
        "Bamboo pieces",
        "Metal armature or iron wire",
        "Paper and tamarind seed or glue",
        "Charcoal",
        "Colour",
        "Fabric clothing",
        "Kerosene",
        "Sheep's wool or jute hair",
        "Plaster of Paris"
      ],
      "materialsSource": "the materials of KalaVigyan's 5 process stages",
      "techniques": [
        "Preparing the clay",
        "Modelling the body",
        "Drying and firing",
        "Painting and dressing",
        "Moulding plaster of Paris and wax dolls"
      ],
      "techniquesSource": "KalaVigyan's 5 process stages, by name",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "ghurni-clay-doll-craft",
      "catalogue": "Ghurni-Clay-Doll-Craft",
      "name": "Ghurni Clay Doll Craft",
      "regionOnly": false,
      "summary": "Ghurni, a neighbourhood of Krishnanagar in Nadia district, West Bengal, is the centre for the production of clay dolls often called Krishnanagar clay dolls. The dolls are famed for realistic depictions of everyday village life, and the doll makers also make life-like models of eminent personalities and idols of deities. In 1728 Maharaja Krishnachandra brought potters to Krishnanagar from Dacca and Natore, and doll making at Ghurni gained momentum under his patronage. The Pal families are inseparable from the history of the clay dolls of Krishnanagar, a Deccan Herald feature says. The Centre's December 2026 report records a prototype from its Toolkit Workshops, a mechanical guided-plunger clay base former in four sizes, as delivered to artisans in Ghurni.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Ghurni-Clay-Doll-Craft, 4 sentences, evidence level PROVISIONAL",
        "its last sentence: the Centre's monthly report for December 2026 (Year 1, Month 10), page 1 and page 4, \"Prototypes with artisans\" (status DELIVERED)"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "nadia",
      "regionSource": "the home district of all 2 approved artisans in the Field Repository: Nadia, West Bengal",
      "originYear": null,
      "originNote": "In 1728 Maharaja Krishnachandra brought potters to Krishnanagar from Dacca and Natore, and doll making at Ghurni gained momentum under his patronage.",
      "originSource": "KalaVigyan's lede, sentence 3, verbatim",
      "materials": [
        "Clay",
        "Bamboo pieces",
        "Iron wire",
        "Colour",
        "Burnish",
        "Kerosene",
        "Cloth and fabric for dressing"
      ],
      "materialsSource": "the materials of KalaVigyan's 7 process stages",
      "techniques": [
        "Clay preparation",
        "Modelling and moulding",
        "Drying",
        "Firing",
        "Painting",
        "Burnishing with kerosene",
        "Dressing in cloth"
      ],
      "techniquesSource": "KalaVigyan's 7 process stages, by name",
      "cover": "w3-10.jpg",
      "pictures": [
        {
          "file": "w3-10.jpg",
          "sha256": "9a89850aebd410b1e059e78daf4589857a104a46d5f82a1c668283ab25f63681",
          "caption": "A Ghurni clay doll of a woman in a red sari"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "mud-mirror-work-lippon-painting",
      "catalogue": "Mud-Mirror-Work-Lippon-Painting",
      "name": "Mud & Mirror Work (Lippon Painting)",
      "regionOnly": false,
      "summary": "Lippan kaam, or mud and mirror work, is a traditional mural craft of Kutch, also called Chittar Kaam, renowned for its intricate motifs. It embellishes the interior and exterior walls of the circular adobes known as bhungas, and is practised mainly by the Rabari, Kumbhar, Marwada Harijan and Mutwa communities. A dough of dung and clay is laid onto a pattern and mirrors are added, and the work takes days to dry before it is coloured.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Mud-Mirror-Work-Lippon-Painting, 3 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "gujarat",
      "regionSource": "the state of all 3 approved artisans, whose homes are in 2 districts (Gir Somnath, Kachchh)",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Animal dung",
        "Clay or mud",
        "Mirror pieces",
        "Natural dyes and pigments",
        "Lime or gypsum"
      ],
      "materialsSource": "the materials of KalaVigyan's 6 process stages",
      "techniques": [
        "Preparing the dough of dung and clay",
        "Making the border",
        "Rolling the dough and laying it onto the pattern",
        "Adding the mirrors",
        "Drying",
        "Colouring"
      ],
      "techniquesSource": "KalaVigyan's 6 process stages, by name",
      "cover": "w3-08.jpg",
      "pictures": [
        {
          "file": "w3-08.jpg",
          "sha256": "997f39b5e6983919b99f280743f6b243e4b4220fd5b433bad464b9acc9c3a1d3",
          "caption": "A Lippan mud-and-mirror wall hanging, by Priya Jethwa"
        },
        {
          "file": "w3-04.jpg",
          "sha256": "ea3f022c30863dfc8780f8039c3220adc2f1a486b2dc72caf129b099b24eec28",
          "caption": "Nayanaben Rajendrabhai Bamaniya rolls a fine clay coil for Lippan work"
        },
        {
          "file": "w3-15.jpg",
          "sha256": "26f9df1d535265533e864a4483acb3b19cc2807fad0b8f816f6c6f232b5b6672",
          "caption": "Monika Thacker's Lippan plaque of a beach at sunset"
        },
        {
          "file": "w3-21.jpg",
          "sha256": "4d0529e94008240cf134756ca0246eb230f345940d8bae1c1aa69e04b50bd054",
          "caption": "Monika Thacker's Lippan peacock hangings, reading Shubh and Labh"
        },
        {
          "file": "w3-27.jpg",
          "sha256": "ffd9ab670239f3b8949658c882826cdc8d9bf66c107ddf29b902f7bf6431032d",
          "caption": "Priya Jethwa's Lippan plaque of the Centre of Excellence emblem"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "agra-marble-inlay",
      "catalogue": "Agra-Marble-Inlay",
      "name": "Agra Marble Inlay",
      "regionOnly": false,
      "summary": "Agra marble inlay, also called parchin kari or pachhikari, is the art of inlaying semi-precious stones into a marble base, a technique that dates back to the Mughal era. The GI application names Nai Ki Mandi, Taj Ganj and the areas around the Taj Mahal in Agra as its main areas, and Live History India and Outlook Traveller report it around Fatehpur Sikri too. Pachikars do the inlay work, with stones such as agate, turquoise, cornelian, jasper, mother of pearl, malachite and lapis lazuli, and stone items are made from Makrana marble among other stones. The craft reached its peak under the Mughals, especially after the Taj Mahal was built, and Agra Stone Inlay Craft is a registered geographical indication with a certificate dated 27 March 2025. The Centre's process document for Agra pachchikari records design transfer, motif engraving, inlay placement, fixing and finishing.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Agra-Marble-Inlay, 4 sentences, evidence level PROVISIONAL",
        "its last sentence: the Centre's monthly report for December 2026 (Year 1, Month 10), page 3, \"Process documentation\""
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "agra",
      "regionSource": "the home district of all 2 approved artisans in the Field Repository: Agra, Uttar Pradesh",
      "originYear": null,
      "originNote": "A technique that dates back to the Mughal era.",
      "originSource": "KalaVigyan's lede, sentence 1: \"…a technique that dates back to the Mughal era.\"",
      "materials": [
        "Black marble",
        "Soapstone",
        "White marble",
        "Henna",
        "Agate",
        "Carnelian",
        "Jasper",
        "Lapis lazuli",
        "Malachite",
        "Mother of pearl",
        "Turquoise",
        "Araldite",
        "Inlay glue paste",
        "Coral",
        "Jade",
        "Onyx",
        "Charcoal",
        "Wax",
        "Zinc powder"
      ],
      "materialsSource": "the materials of KalaVigyan's 9 process stages",
      "techniques": [
        "Design, sketch and brass templates",
        "Sourcing the base and inlay stones",
        "Marking and tracing the pattern",
        "Shaping the inlay pieces",
        "Carving the grooves",
        "Inlaying and fixing the stones",
        "Drying",
        "Finishing and polishing",
        "Slicing the stone into slivers"
      ],
      "techniquesSource": "KalaVigyan's 9 process stages, by name",
      "cover": "w4-07.jpg",
      "pictures": [
        {
          "file": "w4-07.jpg",
          "sha256": "b96a10d3d869a61ed88f46435eeef580201edf02fc1471213b25962a0c071090",
          "caption": "A finished marble inlay plate: a mother-of-pearl and abalone flower framed by fine blue lines"
        },
        {
          "file": "w4-06.jpg",
          "sha256": "1c14f7668c4e0bc4d2b971de6e5cdb5c252e25e4e16d2dee9082e4183bbbd46d",
          "caption": "Marble inlay: a floral design cut into a red-coated marble plate, with mother-of-pearl ready to set"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "varanasi-soft-stone-jali-work",
      "catalogue": "Varanasi-Soft-Stone-Jali-Work",
      "name": "Varanasi Soft Stone Jali Work",
      "regionOnly": false,
      "summary": "Varanasi soft-stone jali pieces are made with an undercut technique from a single piece of stone without any joints, and its very popular 'Elephant within the Elephant' pieces carve one elephant inside another. The GI application gives soapstone as the base material, with marble and gorara used occasionally, while a NABARD listing names khoria, gorara and anguri stone. Banaras Handicraft Development Society applied in 2016 to register the craft as a geographical indication, application 556, which the registry lists as registered. The Centre's December 2026 report gives pyrophyllite as the stone of Varanasi soft-stone jali, and its process document records the undercut elephant, a smaller elephant carved inside a lattice from a single block, and the craft community of Ramnagar.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Varanasi-Soft-Stone-Jali-Work, 3 sentences, evidence level PROVISIONAL, with one editorial change (summaryEdits)",
        "its last sentence: the Centre's monthly report for December 2026 (Year 1, Month 10), page 3, the tradition table (\"Stone\") and \"Process documentation\""
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [
        {
          "from": "Its pieces are made",
          "to": "Varanasi soft-stone jali pieces are made",
          "reason": "KalaVigyan's lede opens on \"Its\", which on KalaVigyan follows the craft's title; on a card, in search and in a page description the summary stands alone, so the craft is named"
        }
      ],
      "noSummary": null,
      "region": "varanasi",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: Varanasi, Uttar Pradesh",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Water",
        "Carborundum",
        "Sand",
        "Soapstone",
        "Sajjar stone",
        "Lacquer"
      ],
      "materialsSource": "the materials of KalaVigyan's 10 process stages",
      "techniques": [
        "Cutting and shaping",
        "Turning",
        "Jali making",
        "Carving",
        "Buffing",
        "Polishing",
        "Quarrying the stone",
        "Studying the natural design of the stone",
        "Boiling and chemical treatment",
        "Painting, lacquering and fitting"
      ],
      "techniquesSource": "KalaVigyan's 10 process stages, by name",
      "cover": "w4-15.jpg",
      "pictures": [
        {
          "file": "w4-15.jpg",
          "sha256": "4820c99daa71d2bb7e73fc19f309ec4b407d34973c14b80f67d3df3d33babb7a",
          "caption": "An elephant within an elephant, its outer body pierced into a fine jali lattice"
        },
        {
          "file": "w4-01.jpg",
          "sha256": "2e78fac915fb60148b1dd24874a59d9936aa43fb57c27299d71319ec73113c57",
          "caption": "Soft stone jali work under an outdoor shelter: one artisan saws a block while two others shape small pieces"
        },
        {
          "file": "w4-12.jpg",
          "sha256": "64c4b53e48b20fc5792b2144c02da817b7d585cc6aeb7aab92c012a22913b80f",
          "caption": "Cutting the openings of a jali, the pierced lattice of soft stone work"
        },
        {
          "file": "w4-13.jpg",
          "sha256": "b4913627fa4b20b1c7d2c26047c8d7f942622f8cf53dc11051227ea4187faabe",
          "caption": "Soft stone jali work: a micro-grinder shapes a small piece in a haze of stone dust"
        },
        {
          "file": "w4-23.jpg",
          "sha256": "f1e07b0e8092a15236076836743f63d3e00037864d7224a8d7f1162ced043b52",
          "caption": "Piercing an egg-shaped jali piece, one opening at a time"
        },
        {
          "file": "w4-25.jpg",
          "sha256": "52743d9511aa70d4603e245d95a7837e06fe1f4b14c35105526d414653f9778a",
          "caption": "Jali elephants, tortoises and a lattice box among drill bits, spanners and adhesive tubs"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "konark-stone-carving",
      "catalogue": "Konark-Stone-Carving",
      "name": "Konark Stone carving",
      "regionOnly": false,
      "summary": "Konark Stone Carving is a geographical indication of Odisha for stone statues of gods and goddesses, nature and human forms, Konark wheels, candle stands and other goods, produced mainly at Konark in Puri district and at Bhubaneswar. The GI application says the work is confined to the Pathuria caste, with surnames such as Das, Mistri, Nayak and Maharana, and dates the art back to the late 6th or early 7th century AD. It names serpentine stone as the craft's most important feature, and Odisha Tourism lists soapstone, chlorite, khondalite and black granite among the stones Odisha's carvers handle. Konark specialises in icons and figures carved in different dance poses, and the sculptures adorning temples, among them the 13th-century Sun Temple at Konark, provide the models for the carvers' motifs.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Konark-Stone-Carving, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "odisha",
      "regionSource": "the state of all 2 approved artisans, whose homes are in 2 districts (Puri, Baleshwar)",
      "originYear": null,
      "originNote": "The GI application dates the art back to the late 6th or early 7th century AD.",
      "originSource": "KalaVigyan's lede, sentence 2: \"The GI application … dates the art back to the late 6th or early 7th century AD.\"",
      "materials": [
        "Chlorite",
        "Granite",
        "Pink stone",
        "Sandstone",
        "Serpentine",
        "Muslin cloth",
        "Sandpaper",
        "Traditional polishing powder",
        "Zinc powder"
      ],
      "materialsSource": "the materials of KalaVigyan's 4 process stages",
      "techniques": [
        "Drawing and incising the outline",
        "Rough shaping",
        "Intricate carving",
        "Finishing and polishing"
      ],
      "techniquesSource": "KalaVigyan's 4 process stages, by name",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "mahabalipuram-stone-sculpture",
      "catalogue": "Mahabalipuram-Stone-Sculpture",
      "name": "Mahabalipuram Stone Sculpture",
      "regionOnly": false,
      "summary": "Mahabalipuram Stone Sculpture is a registered geographical indication for hand-crafted stone carving products, such as statues of gods and goddesses, human forms and animals. The Pallava monuments of Mamallapuram were carved out of rock along the Coromandel coast in the 7th and 8th centuries, and the GI application states that their techniques are still practised by the present sculptors. The GI journal describes six stages guided by the Shilpa Sastra, with machines used in stages 2 and 3 and the hammer and chisel still used on the hard granite. Mamallapuram lies in Chengalpattu district, carved out of Kancheepuram district on 29.11.2019, and the World Crafts Council named it a World Craft City for Stone Carving in 2015. The Centre's process document for Mahabalipuram stone sculpture records a sculpture of Lord Murugan: stone preparation, proportion marking, chiselling, machine refinement and final detailing.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Mahabalipuram-Stone-Sculpture, 4 sentences, evidence level PROVISIONAL",
        "its last sentence: the Centre's monthly report for December 2026 (Year 1, Month 10), page 3, \"Process documentation\""
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "kanchipuram",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Kanchipuram, Tamil Nadu",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Charcoal",
        "Kaavi",
        "Red oxide solution",
        "Granite",
        "Water",
        "Oil",
        "Sandstone"
      ],
      "materialsSource": "the materials of KalaVigyan's 9 process stages",
      "techniques": [
        "Tracing and fixing the design on the stone",
        "Removing the surplus stone",
        "Carving the outline, limbs and posture",
        "Smoothing the stone",
        "Hand polishing",
        "Carving ornament and facial detail",
        "Cutting and levelling the block",
        "Treating the finished stone with water, chemical and oil",
        "Rubbing the finished surface smooth"
      ],
      "techniquesSource": "KalaVigyan's 9 process stages, by name",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "mysuru-stone-carving",
      "catalogue": "Mysuru-Stone-Carving",
      "name": "Mysuru Stone Carving",
      "regionOnly": false,
      "summary": "Mysuru is famous in the world for its sandalwood and rosewood artifacts, stone sculptures, incense sticks, ivory inlay work and silk sarees. Arun Yogiraj, of a family of sculptors, and his team belong to Kashyapa Shilpa Kala Nikethana, an art and sculpting centre on Chamaraja Road in Mysuru. His 51-inch Ram Lalla idol in black stone was selected for the sanctum sanctorum of the Ayodhya temple, and Mysuru sculptor Paramesh Acharya and his sons crafted a Ganesha idol from Krishna Shile, black stone. Arun Yogiraj's website describes the Mysore sculpting style he mastered as an improvisation of the methods used in Hoysala architecture. The Centre's December 2026 report gives soapstone and granite as the stone of Mysuru stone carving, and its process document records design marking, rough carving, form refinement and sculptural detailing.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Mysuru-Stone-Carving, 4 sentences, evidence level PROVISIONAL",
        "its last sentence: the Centre's monthly report for December 2026 (Year 1, Month 10), page 3, the tradition table (\"Stone\") and \"Process documentation\""
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "mysuru",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Mysuru, Karnataka",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Black schist",
        "Granite",
        "Marble",
        "Steatite",
        "Coconut and burnt cocoa powder",
        "Coconut oil",
        "Dry coconut ash",
        "Sandpaper"
      ],
      "materialsSource": "the materials of KalaVigyan's 5 process stages",
      "techniques": [
        "Sketching the figure on the block",
        "Shaping, etching, sculpting and chiselling",
        "Polishing, filing and blackening",
        "Selecting the stone",
        "Carving the eyes"
      ],
      "techniquesSource": "KalaVigyan's 5 process stages, by name",
      "cover": "w4-19.jpg",
      "pictures": [
        {
          "file": "w4-19.jpg",
          "sha256": "8d345a2bfd472bf78369d76b04ac0b02405d95d6e6a0964665172b8578f1980b",
          "caption": "Sandesh P holds up his Ganesha relief in grey stone, Mysuru stone carving"
        },
        {
          "file": "w4-18.jpg",
          "sha256": "0853485028bbe7df686b6b8febaa46c67edc464d1f660c6d03151d14e52725e7",
          "caption": "Sandesh P carves a Ganesha relief, Mysuru stone carving"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "meghalaya-stone-carving",
      "catalogue": "Meghalaya-Stone-Carving",
      "name": "Meghalaya Stone Carving",
      "regionOnly": false,
      "summary": "Stone carving is one of the craft domains of Meghalaya's Updated Master Craftsmen Scheme, covering cultural artifacts and utility products crafted from stone. The Khasi and Jaintia hills hold North East India's greatest concentration of megalithic remains, and among the Khasi-Pnar the practice of stone monuments is a living tradition. Carvings on stones and sculptures on rocks are found along the stone path from Jaintiapur to Nartiang, and pools carved out of a single rock in the Syndai area carry sculpted elephant heads. A design report on a 2015 workshop names stone craft among the important crafts of rural communities around Nongstoin in West Khasi Hills, and Meghalaya Tourism describes Handum Marak's wood and stone carvings at Aminda Rangsa art village in West Garo Hills.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Meghalaya-Stone-Carving, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "west-khasi-hills",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: West Khasi Hills, Meghalaya",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Gneiss",
        "Granite",
        "Sandstone"
      ],
      "materialsSource": "the materials of KalaVigyan's 5 process stages",
      "techniques": [
        "Moving megaliths from the quarry",
        "Erecting megaliths",
        "Hewing and dressing",
        "Carving into rock and stone",
        "Placing mortuary stones over the bones"
      ],
      "techniquesSource": "KalaVigyan's 5 process stages, by name",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "agates-of-cambay",
      "catalogue": "Agates-Of-Cambay",
      "name": "Agates of Cambay",
      "regionOnly": false,
      "summary": "Agates of Cambay are semi-precious agates, a microcrystalline quartz of the chalcedony group, worked in Cambay, or Khambhat, in Anand district of Gujarat, a centre for lapidary craftsmanship. The main raw-material sources are mines around Ratanpur and Gori Pir Hill in Bharuch district, workings often called the Rajpipla deposits. Heating, which the GI application says Rajpipla carnelian needs, brings out the real colour of the agate, orange turning red as iron oxide spreads evenly; the stones are then chipped, ground, drilled and polished. Agates of Cambay is a registered geographical indication, and a Millennium Post writer calls Khambhat perhaps the only place in India where the Harappan craft of agate bead-making is found as a living tradition.",
      "summarySources": [
        "KalaVigyan's curated lede, https://kalavigyan.vercel.app/crafts/Agates-Of-Cambay, 4 sentences, evidence level PROVISIONAL"
      ],
      "summaryLevel": "PROVISIONAL",
      "summaryEdits": [],
      "noSummary": null,
      "region": "anand",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Anand, Gujarat",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Agate",
        "Goat or cow dung cakes",
        "Heat ash",
        "Sawdust",
        "Carnelian",
        "Cotton bandages",
        "Seed lac",
        "Emery",
        "Water",
        "Rough diamond chips",
        "Abrasive slurry",
        "Crude oil or tar",
        "Leather pieces"
      ],
      "materialsSource": "the materials of KalaVigyan's 8 process stages",
      "techniques": [
        "Mining and sorting at the mine",
        "Sun drying",
        "Firing",
        "Chipping",
        "Grinding",
        "Drilling",
        "Polishing",
        "Sorting for market"
      ],
      "techniquesSource": "KalaVigyan's 8 process stages, by name",
      "cover": null,
      "pictures": [],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "kallakurichi-wood-carving",
      "catalogue": "Kallakurichi-Wood-Carving",
      "name": "Kallakurichi Wood Carving",
      "regionOnly": false,
      "summary": "Kallakurichi wood carving, from Kallakurichi in Tamil Nadu.",
      "summarySources": [
        "the site's own copy: the 1st Toolkit Workshop's event page, its list of the artisans"
      ],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": null,
      "region": "kallakurichi",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: Kallakurichi, Tamil Nadu",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Wood",
        "Sandpaper",
        "Polish",
        "Stain",
        "Colour"
      ],
      "materialsSource": "the raw materials of its 16 approved products in the Field Repository, through FR_MATERIALS",
      "techniques": [
        "Draw the design",
        "Obtain the wood",
        "Outline cutting",
        "Murti outline cutting",
        "Background cutting",
        "Rough finishing",
        "Diesel addition",
        "Nice finishing",
        "Engraving",
        "Final face finishing",
        "Sanding",
        "Colouring and matt finish"
      ],
      "techniquesSource": "the steps of its approved process in the Field Repository, \"Carving a Murti (Deity Idol) (Kallakurichi)\"",
      "cover": "w1-06.jpg",
      "pictures": [
        {
          "file": "w1-06.jpg",
          "sha256": "0817065e330c21b7f7616e0ee28504422f176065c2cdc54dc0bfd3f6216eaf0d",
          "caption": "A pair of Kallakurichi peacock brackets, by Suriyaprakash B"
        },
        {
          "file": "w1-12.jpg",
          "sha256": "75b6ec8ac09918539f0a31310a63321ccf39145783a6ce40a4b8c594d5179f01",
          "caption": "A Kallakurichi bracket panel of Vinayaki on a hamsa, by Suriyaprakash B"
        },
        {
          "file": "w1-18.jpg",
          "sha256": "0fe7bfcf24a3966fad0466253bb38a2fef47f7078570976d2460aee07f1b14fc",
          "caption": "Thiruvalluvar seated, a Kallakurichi carving by Rajkumar M"
        },
        {
          "file": "w1-23.jpg",
          "sha256": "0a19921f53de9c631e0fb2b2328cd2045c4a90438c21c0dba272d1ebb0552157",
          "caption": "A Kallakurichi relief panel of Ganesha playing the mridangam, by R Sakthivel"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "khatamband",
      "catalogue": "Khatamband",
      "name": "Khatamband",
      "regionOnly": false,
      "summary": "Khatamband, the geometric wooden ceilings of Srinagar, Jammu and Kashmir.",
      "summarySources": [
        "the site's own copy: the 1st Toolkit Workshop's event page, its list of the artisans"
      ],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": null,
      "region": "srinagar",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: Srinagar, Jammu and Kashmir",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Budlu wood",
        "Deodar",
        "Walnut"
      ],
      "materialsSource": "the raw materials of its 10 approved products in the Field Repository, through FR_MATERIALS",
      "techniques": [
        "Select the wood",
        "Season the wood",
        "Saw and plane to size",
        "Design the pattern",
        "Cut the geometric pieces",
        "Padama deep carving",
        "Rangdai carving",
        "Grooving",
        "Angle marking",
        "Angle cutting",
        "Tongue-and-groove jointing",
        "Dry assembly",
        "Surface finishing",
        "Installation"
      ],
      "techniquesSource": "the steps of its approved process in the Field Repository, \"Making a Khatamband Geometric Ceiling Panel (Srinagar)\"",
      "cover": "w1-02.jpg",
      "pictures": [
        {
          "file": "w1-02.jpg",
          "sha256": "1f04957789683736669a50df86dd209486446b30eb3aa911a3e51ce083c8627e",
          "caption": "A star rosette Khatamband medallion, by Dildar Ahmad Najar"
        },
        {
          "file": "w1-01.jpg",
          "sha256": "5ffaf89eb9f155d3ad61cf932cb123352ceec7884d543fb1a9049c9f2c66283c",
          "caption": "Khatamband artisans at work, smoothing joint pieces with a jari ka randa plane"
        },
        {
          "file": "w1-03.jpg",
          "sha256": "c1061b89e1e40f9423a0544e43755d23f2aef95ad0800c6c9645f3d6480c3bc5",
          "caption": "Angle cutting with a zaaban bari saw, on planks marked out for Khatamband pieces"
        },
        {
          "file": "w1-11.jpg",
          "sha256": "e48eee0b4afe85eed73b5f73a13dd1af09217e31d83702a1351713198b684e10",
          "caption": "Hexagonal Khatamband tiles with jointing strips, by Umar Fayaz Shah"
        },
        {
          "file": "w1-21.jpg",
          "sha256": "ec860233565f17ac8f4fdc2f231e56e0d5e0cdab5b5ae870cdef329fd5805ce2",
          "caption": "A Khatamband panel with grape-bunch and tulip motifs, by Umer Rasheed Sofi"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "udayagiri-wooden-cutlery",
      "catalogue": "Udayagiri-Wooden-Cutlery",
      "name": "Udayagiri Wooden Cutlery",
      "regionOnly": false,
      "summary": "Udayagiri wooden cutlery is finely carved spoons, forks, knives and bowls, as useful as it is decorative, made from wood of the Durgampalli hills near the town. Its pieces are recognised by their Persian motifs of vines and floral designs. An Udayagiri artisan told the Centre that its carvers prepare about 200 designs. Once a craft of men, it is now designed and developed mostly by women. It is a registered geographical indication, under application number 522.",
      "summarySources": [
        "KalaVigyan's monograph, its masthead lede, https://kalavigyan.vercel.app/crafts/Udayagiri-Wooden-Cutlery"
      ],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": null,
      "region": "spsr-nellore",
      "regionSource": "the home district of all 3 approved artisans in the Field Repository: SPSR Nellore, Andhra Pradesh",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Wood",
        "Sandpaper",
        "Coconut oil"
      ],
      "materialsSource": "the raw materials of its 20 approved products in the Field Repository, through FR_MATERIALS",
      "techniques": [
        "Select the wood",
        "Rest the wood",
        "Cut blanks",
        "Rough shaping",
        "Soak in water",
        "Dry in the shade",
        "Clean the rough surface",
        "Mark the design",
        "Drill the openings",
        "Enlarge the openings",
        "Cut the nakshi design",
        "Second cleaning",
        "Machine sanding",
        "Hand sanding",
        "Oil finish"
      ],
      "techniquesSource": "the steps of its approved process in the Field Repository, \"Making a Carved Wooden Spoon with Nakshi Openwork (Udayagiri)\"",
      "cover": "w1-17.jpg",
      "pictures": [
        {
          "file": "w1-17.jpg",
          "sha256": "5fc34145ff922f33754459635190198f61ad65f0711b7f4ea47194ef623af66d",
          "caption": "A four-piece wooden cutlery set from Udayagiri, by Shaik Rahimummisa"
        },
        {
          "file": "w1-08.jpg",
          "sha256": "06e4ed5b5b2a7193fd8df374eff2f91a9c46c3728aea3279df7db86391191b79",
          "caption": "A fish-shaped wooden dish from Udayagiri, by Shaik Ghousiya Begum"
        },
        {
          "file": "w1-22.jpg",
          "sha256": "9e6ee28c1dbe907d2acf1ca938a9bf5f0c96f30571f30bc9a53d1eb24162e49c",
          "caption": "A four-petal flower snack dish from Udayagiri, by Shaik Ghousiya Begum"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "delhi-wood-carving",
      "catalogue": "Delhi-Wood-Carving",
      "name": "Delhi Wood Carving",
      "regionOnly": false,
      "summary": null,
      "summarySources": [],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": "KalaVigyan has no curated page for it, and the site's own copy names its artisan but gives it no descriptor",
      "region": "central-delhi",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Central, Delhi",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Camel bone",
        "Brass",
        "Wood",
        "Lo-wood",
        "Kadam wood",
        "Rosewood",
        "Ebony",
        "Sandalwood",
        "Sandpaper",
        "Polish"
      ],
      "materialsSource": "the raw materials of its 11 approved products in the Field Repository, through FR_MATERIALS",
      "techniques": [
        "Select the wood",
        "Measure and cut to plates",
        "Season the wood",
        "Draw the design",
        "Cut the block",
        "Rough shaping",
        "Intermediate shaping",
        "Fine carving and detailing",
        "Smoothing",
        "Cleaning",
        "Polishing"
      ],
      "techniquesSource": "the steps of its approved process in the Field Repository, \"Carving a Decorated Elephant Figure (Delhi-Murshidabad Tradition)\"",
      "cover": "w1-07.jpg",
      "pictures": [
        {
          "file": "w1-07.jpg",
          "sha256": "3beb82b1e400a6cc0e14ffed0bfe599878d2598c8b12544b2bb64ba977891fab",
          "caption": "An elephant with a pierced jali caparison, a Delhi wood carving by Bidyut Bhaskar"
        },
        {
          "file": "w1-13.jpg",
          "sha256": "1b712a4d1bf77ba3f1d779b8d234551f5417c59f98fddec12a049967d04ff9b1",
          "caption": "A bone-inlaid oval trinket box, by Bidyut Bhaskar"
        },
        {
          "file": "w1-19.jpg",
          "sha256": "82634f75737f05211b78e5ec8f117cf698de28680f9dbdb02dccd92631b0ec2d",
          "caption": "A crouching, roaring lion on an oval base, by Bidyut Bhaskar"
        },
        {
          "file": "w1-24.jpg",
          "sha256": "163e851b47ec3c2ca567fb6620814977aa02510b08850c64ab0a026d1f21320f",
          "caption": "An elephant with a double-domed pavilion howdah, by Bidyut Bhaskar"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    },
    {
      "slug": "odisha-wood-carving",
      "catalogue": "Odisha-Wood-Carving",
      "name": "Odisha Wood Carving",
      "regionOnly": false,
      "summary": null,
      "summarySources": [],
      "summaryLevel": null,
      "summaryEdits": [],
      "noSummary": "KalaVigyan has no curated page for it, and the site's own copy names its artisans but gives it no descriptor",
      "region": "cuttack",
      "regionSource": "the home district of all 1 approved artisans in the Field Repository: Cuttack, Odisha",
      "originYear": null,
      "originNote": null,
      "originSource": null,
      "materials": [
        "Wood",
        "Gamhari wood",
        "Teak wood",
        "Neem wood",
        "Shisham wood",
        "Sandpaper",
        "Polish"
      ],
      "materialsSource": "the raw materials of its 10 approved products in the Field Repository, through FR_MATERIALS",
      "techniques": [
        "Procure the wood",
        "Select the wood",
        "Season the wood",
        "Size the block",
        "Draw the design",
        "Rough carving",
        "Open internal spaces",
        "Refine and check proportions",
        "Detail carving",
        "Fine sanding",
        "Polishing"
      ],
      "techniquesSource": "the steps of its approved process in the Field Repository, \"Carving a Ganesha Idol (Odisha)\"",
      "cover": "w1-16.jpg",
      "pictures": [
        {
          "file": "w1-16.jpg",
          "sha256": "c9216d852b130b3c6820446486335da3c122b735912c8969476a6123b376b0ec",
          "caption": "A four-armed seated Ganesha, an Odisha wood carving by Pradyumna Moharana"
        },
        {
          "file": "w1-05.jpg",
          "sha256": "db2455a3194867b4c0bafe0f191e442494152632eb6ccb5f884b32077314fce1",
          "caption": "A Buddha head on a turned pedestal, an Odisha wood carving by Ashok Kumar Mohapatra"
        },
        {
          "file": "w1-09.jpg",
          "sha256": "678828ee3b1d2eefa8a4b8500fbdb5c39bc87a5edf1a7798e7f0ea941e63e414",
          "caption": "A stylised musician with a cymbal, by Pradyumna Moharana"
        },
        {
          "file": "w1-25.jpg",
          "sha256": "61d130cc1c9d14bd44aa405fcfdefd2a2a688aa07c4235d9d7c96a9759a06262",
          "caption": "Buddha Leela: the life of the Buddha in 15 carved scenes, by Ashok Kumar Mohapatra"
        }
      ],
      "localName": null,
      "localNameLang": null,
      "localNameSource": null
    }
  ];
