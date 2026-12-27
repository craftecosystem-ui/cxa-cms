import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const or: Translation<typeof en> = {
  pageHero: {
    coverAlt: "ମଲାଟ ଚିତ୍ର: {title}"
  },
  breadcrumbs: {
    label: "ପଥ-ନିର୍ଦ୍ଦେଶିକା"
  },
  toolbar: {
    time: "ସମୟ",
    anyTime: "ଯେକୌଣସି ସମୟ",
    from: "କେବେଠାରୁ",
    to: "କେବେ ପର୍ଯ୍ୟନ୍ତ",
    apply: "ପ୍ରୟୋଗ କରନ୍ତୁ",
    filters: "ଫିଲ୍ଟର"
  },
  resultSummary: {
    none: "ଦେଖାଇବା ପାଇଁ କୌଣସି {singular} ନାହିଁ",
    all: { one: "ଦେଖାଯାଉଛି — {noun}: {total}", other: "ସମସ୍ତ ଦେଖାଯାଉଛି — {noun}: ମୋଟ {total}" },
    range: "{noun}: ମୋଟ {total} ମଧ୍ୟରୁ {first}–{last} ଦେଖାଯାଉଛି",
    atLeast: "ଅନ୍ତତଃ {count}",
    capOmitted: {
      one: "ଏହି ତାଲିକାର ସୀମା: {cap} {plural}। {left}: ମେଳ ଖାଉଥିବା ଆଉ {omitted}ଟି ଫଳାଫଳ ଏଠାରେ ଦେଖାଯାଉନାହିଁ।",
      other: "ଏହି ତାଲିକାର ସୀମା: {cap} {plural}। {left}: ମେଳ ଖାଉଥିବା ଆଉ {omitted}ଟି ଫଳାଫଳ ଏଠାରେ ଦେଖାଯାଉନାହିଁ।"
    },
    omitted: {
      one: "{left}: ମେଳ ଖାଉଥିବା ଆଉ {omitted}ଟି ଫଳାଫଳ ଏଠାରେ ଦେଖାଯାଉନାହିଁ।",
      other: "{left}: ମେଳ ଖାଉଥିବା ଆଉ {omitted}ଟି ଫଳାଫଳ ଏଠାରେ ଦେଖାଯାଉନାହିଁ।"
    },
    capOnly: "ଏହି ତାଲିକାର ସୀମା: {cap} {plural}। ମେଳ ଖାଉଥିବା ଆହୁରି ଫଳାଫଳ ଅଛି, ଯାହା ଏଠାରେ ଦେଖାଯାଉନାହିଁ।",
    cut: "ଏହି ତାଲିକା ମଝିରେ ଅଟକାଯାଇଛି। ଏଠାରେ ଦେଖାଯାଉଥିବାଠାରୁ ଅଧିକ {plural} ଅଛି।"
  },
  personCard: {
    since: "{from}ରୁ",
    until: "{to} ପର୍ଯ୍ୟନ୍ତ",
    interests: "ଗବେଷଣା ଆଗ୍ରହ"
  },
  hero: {
    pictured: "ଚିତ୍ରରେ",
    plateAlt: "ଆଲୋକଚିତ୍ରର ସଂକଳନ: {title}"
  },
  sheets: {
    "Textile-based crafts": "ବସ୍ତ୍ର-ଆଧାରିତ କାରୁଶିଳ୍ପ",
    "Metal crafts": "ଧାତୁ କାରୁଶିଳ୍ପ",
    "Stone crafts": "ପଥର କାରୁଶିଳ୍ପ",
    "Wood crafts": "କାଠ କାରୁଶିଳ୍ପ",
    "Leather crafts": "ଚମଡ଼ା କାରୁଶିଳ୍ପ",
    "Natural fibre and grass crafts": "ପ୍ରାକୃତିକ ତନ୍ତୁ ଏବଂ ଘାସ କାରୁଶିଳ୍ପ",
    "Mud-based crafts": "ମାଟି-ଆଧାରିତ କାରୁଶିଳ୍ପ",
    "Paper crafts": "କାଗଜ କାରୁଶିଳ୍ପ",
    "Miscellaneous crafts": "ବିବିଧ କାରୁଶିଳ୍ପ",
    Embroidery: "ସୂଚୀକର୍ମ",
    "Hand block printing": "ହାତ ବ୍ଲକ ଛପା",
    "Carpets, rugs and durries": "କାର୍ପେଟ, ଗାଲିଚା ଏବଂ ଦରି",
    "Other textile-based crafts": "ଅନ୍ୟାନ୍ୟ ବସ୍ତ୍ର-ଆଧାରିତ କାରୁଶିଳ୍ପ",
    Silver: "ରୂପା",
    Gold: "ସୁନା",
    Bronze: "କଂସା",
    Brass: "ପିତ୍ତଳ",
    Iron: "ଲୁହା",
    Copper: "ତମ୍ବା",
    "Other metal crafts": "ଅନ୍ୟାନ୍ୟ ଧାତୁ କାରୁଶିଳ୍ପ",
    "Stone carving": "ପଥର ଖୋଦେଇ",
    "Stone inlay": "ପଥର ଜଡ଼ାଉ କାମ",
    "Other stone crafts": "ଅନ୍ୟାନ୍ୟ ପଥର କାରୁଶିଳ୍ପ",
    "Wooden artwares": "କାଠର କଳାସାମଗ୍ରୀ",
    "Wood carving": "କାଠ ଖୋଦେଇ",
    "Wood inlay and marquetry": "କାଠ ଜଡ଼ାଉ କାମ ଏବଂ ମାର୍କେଟ୍ରି",
    "Wood turning and lacquer ware": "କାଠ କୁନ୍ଦା ଏବଂ ଲାଖ ସାମଗ୍ରୀ",
    "Wooden furniture": "କାଠ ଆସବାବପତ୍ର",
    "Leather footwear": "ଚମଡ଼ା ଜୋତା",
    "Other leather articles": "ଅନ୍ୟାନ୍ୟ ଚମଡ଼ା ସାମଗ୍ରୀ",
    "Natural fibre": "ପ୍ରାକୃତିକ ତନ୍ତୁ",
    "Cane and bamboo": "ବେତ ଏବଂ ବାଉଁଶ",
    "Grass work": "ଘାସ କାମ",
    "Leaf, reed and rattan": "ପତ୍ର, ନଳ ଏବଂ ବେତ",
    "Terracotta and pottery": "ପୋଡ଼ାମାଟି ଏବଂ ମୃତ୍ତିକା ଶିଳ୍ପ",
    "Other mud-based crafts": "ଅନ୍ୟାନ୍ୟ ମାଟି-ଆଧାରିତ କାରୁଶିଳ୍ପ",
    "Folk painting": "ଲୋକଚିତ୍ରକଳା",
    Jewellery: "ଅଳଙ୍କାର",
    "Bone, horn and shell": "ହାଡ଼, ଶିଙ୍ଗ ଏବଂ ଶାମୁକା",
    "Lac and wax": "ଲାଖ ଏବଂ ମହମ",
    "Figurines and toys": "ମୂର୍ତ୍ତି ଏବଂ ଖେଳଣା",
    "Musical instruments": "ବାଦ୍ୟଯନ୍ତ୍ର",
    "Glass and beads": "କାଚ ଏବଂ ମାଳି"
  },
  craftImages: {
    bandhani: {
      title: "ବାନ୍ଧନୀ: ବାନ୍ଧି ରଙ୍ଗାଇବା କାମ",
      region: "ଗୁଜରାଟ ଏବଂ ରାଜସ୍ଥାନ"
    },
    bidriware: {
      title: "ବିଦ୍ରି ଜଡ଼ାଉ କାମ",
      region: "ବିଦର, କର୍ଣ୍ଣାଟକ"
    },
    "block-print": {
      title: "ହାତ ବ୍ଲକ ଛପା",
      region: "ବାଗରୁ ଏବଂ ସାଙ୍ଗାନେର, ରାଜସ୍ଥାନ"
    },
    "blue-pottery": {
      title: "ନୀଳ ମୃତ୍ତିକା ଶିଳ୍ପ",
      region: "ଜୟପୁର, ରାଜସ୍ଥାନ"
    },
    "brass-casting": {
      title: "ପିତ୍ତଳ ଏବଂ କଂସା କାମ",
      region: "ମୋରାଦାବାଦ, ଉତ୍ତର ପ୍ରଦେଶ"
    },
    channapatna: {
      title: "ଚନ୍ନାପାଟଣାର ଲାଖ ଦିଆ ଖେଳଣା",
      region: "ଚନ୍ନାପାଟଣା, କର୍ଣ୍ଣାଟକ"
    },
    chikankari: {
      title: "ଚିକନକାରୀ ସୂଚୀକର୍ମ",
      region: "ଲକ୍ଷ୍ନୌ, ଉତ୍ତର ପ୍ରଦେଶ"
    },
    dhokra: {
      title: "ଡୋକରା ଲୁପ୍ତ-ମହମ ଢଳେଇ",
      region: "ବସ୍ତର, ଛତିଶଗଡ଼"
    },
    handloom: {
      title: "ହସ୍ତତନ୍ତ ବୁଣାକାମ",
      region: "କାଞ୍ଚିପୁରମ, ତାମିଲନାଡୁ"
    },
    "harappan-carnelian": {
      title: "ହରପ୍ପା କର୍ଣ୍ଣେଲିଆନ ମାଳି",
      region: "ସିନ୍ଧୁ ଉପତ୍ୟକା ସଭ୍ୟତାର କର୍ମସ୍ଥଳରେ ତିଆରି, ଉରରୁ ମିଳିଛି"
    },
    jaali: {
      title: "ପଥର ଜାଲି",
      region: "ରାଜସ୍ଥାନ ଏବଂ ଗୁଜରାଟ"
    },
    kalamkari: {
      title: "କଲମକାରୀ: ହାତରେ ଅଙ୍କା ଚିତ୍ର",
      region: "ଶ୍ରୀକଳାହସ୍ତୀ, ଆନ୍ଧ୍ରପ୍ରଦେଶ"
    },
    kantha: {
      title: "କନ୍ଥାର ସିଧା ସିଲେଇ",
      region: "ବଙ୍ଗ"
    },
    "khurja-pottery": {
      title: "ଖୁର୍ଜାର ଗ୍ଲେଜ୍ ଦିଆ ମୃତ୍ତିକା ଶିଳ୍ପ",
      region: "ଖୁର୍ଜା, ଉତ୍ତର ପ୍ରଦେଶ"
    },
    kolam: {
      title: "କୋଲମ: ଚଟାଣରେ ଅଙ୍କା ନକ୍ସା",
      region: "ତାମିଲନାଡୁ"
    },
    "krishnanagar-clay": {
      title: "କୃଷ୍ଣନଗରର ମାଟି ପ୍ରତିମୂର୍ତ୍ତି",
      region: "ଘୂର୍ଣ୍ଣି, କୃଷ୍ଣନଗର, ପଶ୍ଚିମବଙ୍ଗ"
    },
    madhubani: {
      title: "ମଧୁବନୀ ଚିତ୍ରକଳା",
      region: "ମିଥିଳା, ବିହାର"
    },
    "mahabalipuram-sculpture": {
      title: "ଗ୍ରାନାଇଟ ମୂର୍ତ୍ତିକଳାର କର୍ମସ୍ଥଳ",
      region: "ମହାବଳିପୁରମ, ତାମିଲନାଡୁ"
    },
    "nartiang-monoliths": {
      title: "ନାର୍ତିଆଙ୍ଗର ଶିଳାସ୍ତମ୍ଭ",
      region: "ପଶ୍ଚିମ ଜୟନ୍ତିଆ ହିଲ୍ସ, ମେଘାଳୟ"
    },
    "papier-mache": {
      title: "ପେପର ମାଶେର କଲମ ବାକ୍ସ",
      region: "କାଶ୍ମୀର"
    },
    pashmina: {
      title: "ପଶ୍ମିନା ହାତ-ବୁଣାକାମ",
      region: "ଶ୍ରୀନଗର, କାଶ୍ମୀର"
    },
    patola: {
      title: "ପଟୋଲା ଡବଲ ଇକତ",
      region: "ପାଟଣ, ଗୁଜରାଟ"
    },
    pattachitra: {
      title: "ପଟ୍ଟଚିତ୍ର: କନା ଉପରେ ଚିତ୍ରକଳା",
      region: "ରଘୁରାଜପୁର, ଓଡ଼ିଶା"
    },
    phulkari: {
      title: "ଫୁଲକରିର ରଫୁ ସିଲେଇ",
      region: "ପଞ୍ଜାବ"
    },
    pichwai: {
      title: "ପିଚୱାଇ: ମନ୍ଦିରରେ ଟଙ୍ଗାଯାଉଥିବା ଚିତ୍ରପଟ",
      region: "ନାଥଦ୍ୱାରା, ରାଜସ୍ଥାନ"
    },
    terracotta: {
      title: "ମନ୍ଦିରର ପୋଡ଼ାମାଟି କାମ",
      region: "ବିଷ୍ଣୁପୁର, ପଶ୍ଚିମବଙ୍ଗ"
    },
    thanjavur: {
      title: "ତାଂଜୋରର ସୁନା ପାତ ଲଗା ଚିତ୍ରକଳା",
      region: "ତାଂଜୋର, ତାମିଲନାଡୁ"
    },
    warli: {
      title: "ୱାର୍ଲି ଭିତ୍ତିଚିତ୍ର",
      region: "ପାଲଘର, ମହାରାଷ୍ଟ୍ର"
    },
    "wood-carving": {
      title: "କାଠ ଖୋଦେଇ",
      region: "ଓଡ଼ିଶା"
    },
    zardozi: {
      title: "ଜରଦୋଜି: ଧାତୁ ତାରର ସୂଚୀକର୍ମ",
      region: "ହାଇଦ୍ରାବାଦ, ତେଲଙ୍ଗାନା"
    }
  },
  blocks: {
    researchHeading: "ଗବେଷଣା କ୍ଷେତ୍ର",
    researchEmptyTitle: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ଗବେଷଣା କ୍ଷେତ୍ର ନାହିଁ",
    researchEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ଗବେଷଣା କ୍ଷେତ୍ର ନାହିଁ।",
    exploreArea: "ଏହି କ୍ଷେତ୍ର ଦେଖନ୍ତୁ",
    peopleEmptyTitle: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି {plural} ନାହାନ୍ତି",
    peopleEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ବ୍ୟକ୍ତି ନାହାନ୍ତି।",
    projectsEmptyStage: "ଏହି ପର୍ଯ୍ୟାୟରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ପ୍ରକଳ୍ପ ନାହିଁ",
    projectsEmpty: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ପ୍ରକଳ୍ପ ନାହିଁ",
    projectsEmptyStageText: "ଏହି ସମୟରେ ଏହି ପର୍ଯ୍ୟାୟର ଦେଖାଇବା ପାଇଁ କୌଣସି ପ୍ରକଳ୍ପ ନାହିଁ।",
    projectsEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ପ୍ରକଳ୍ପ ନାହିଁ।",
    newsEmpty: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ସମାଚାର ନାହିଁ",
    newsEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ସମାଚାର ନାହିଁ।",
    eventsEmptyPast: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ପୂର୍ବ କାର୍ଯ୍ୟକ୍ରମ ନାହିଁ",
    eventsEmptyUpcoming: "ଏହି ସମୟରେ କୌଣସି ଆଗାମୀ କାର୍ଯ୍ୟକ୍ରମ ନାହିଁ",
    eventsEmptyPastText: "କାର୍ଯ୍ୟକ୍ରମ ଶେଷ ହେବା ପରେ ଏଠାକୁ ଆସେ।",
    eventsEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି କାର୍ଯ୍ୟକ୍ରମ ନାହିଁ।",
    partnersEmpty: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ସହଯୋଗୀ ସଂସ୍ଥା ନାହିଁ",
    partnersEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ସହଯୋଗୀ ସଂସ୍ଥା ନାହିଁ।",
    readMore: "ଅଧିକ ପଢ଼ନ୍ତୁ",
    statsSuspended: "ଏହି ସଂଖ୍ୟାଗୁଡ଼ିକ ବର୍ତ୍ତମାନ ଦେଖାଯାଉନାହିଁ।",
    pictureMissing: "ଏହି ଅଂଶ ପାଇଁ ବଛାଯାଇଥିବା ଚିତ୍ରଟି ଆଉ ଉପଲବ୍ଧ ନାହିଁ।",
    chapterPictureMissing: "ଏହି ଅଧ୍ୟାୟ ପାଇଁ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଆଲୋକଚିତ୍ର ବଛାଯାଇନାହିଁ।",
    researchNote: "{matched}ଟି ଗବେଷଣା କ୍ଷେତ୍ର ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    peopleNote: "{plural}: ମୋଟ {matched} ଜଣଙ୍କ ମଧ୍ୟରୁ {shown} ଜଣ ଦେଖାଯାଉଛନ୍ତି।",
    partnersNote: "{matched}ଟି ସହଯୋଗୀ ସଂସ୍ଥା ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    projectsNote: "{matched}ଟି ପ୍ରକଳ୍ପ ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    newsNote: "{matched}ଟି ସମାଚାର ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    eventsNote: "{matched}ଟି କାର୍ଯ୍ୟକ୍ରମ ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    eventsSplit: "{date} ତାରିଖକୁ ଭିତ୍ତି କରି ଦୁଇ ଭାଗରେ: ପ୍ରଥମେ ଆଗାମୀ କାର୍ଯ୍ୟକ୍ରମ, ତା’ପରେ ପୂର୍ବ କାର୍ଯ୍ୟକ୍ରମ।",
    eventsBefore: "{date} ପୂର୍ବରୁ ଶେଷ ହୋଇଥିବା କାର୍ଯ୍ୟକ୍ରମ, ନୂଆଗୁଡ଼ିକ ପ୍ରଥମେ।",
    eventsFrom: "{date} ତାରିଖରେ ବା ତା’ପରେ ହେବାକୁ ବାକି ଥିବା କାର୍ଯ୍ୟକ୍ରମ, ନିକଟତମ ତାରିଖରୁ ଆରମ୍ଭ କରି।",
    register: "ପଞ୍ଜୀକରଣ କରନ୍ତୁ",
    registerFor: "ପଞ୍ଜୀକରଣ କରନ୍ତୁ: {title}",
    albumsNote: "{matched}ଟି ଆଲବମ୍ ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    picturesNote: "{matched}ଟି ଆଲୋକଚିତ୍ର ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି।",
    picturesRail: "{name} — ସ୍କ୍ରୋଲ୍ କରିହେଉଥିବା ଆଲୋକଚିତ୍ର",
    pictureCount: { one: "{count}ଟି ଆଲୋକଚିତ୍ର", other: "{count}ଟି ଆଲୋକଚିତ୍ର" },
    opensInNewTab: " (ନୂଆ ଟ୍ୟାବରେ ଖୋଲେ)",
    linkUnavailable: "ଏହି ଲିଙ୍କ ଏହି ସମୟରେ ଉପଲବ୍ଧ ନାହିଁ।",
    peopleKinds: {
      all: "ବ୍ୟକ୍ତି",
      FACULTY: "ଶିକ୍ଷକ",
      SCIENTIST: "ବୈଜ୍ଞାନିକ",
      RESEARCHER: "ଗବେଷକ",
      STUDENT: "ଛାତ୍ରଛାତ୍ରୀ",
      STAFF: "କର୍ମଚାରୀ",
      VISITOR: "ଅତିଥି",
      ALUMNUS: "ପୂର୍ବତନ ସଦସ୍ୟ",
      DC_HANDICRAFTS: "ଉନ୍ନୟନ କମିଶନର (ହସ୍ତଶିଳ୍ପ)ଙ୍କ ପ୍ରୋଫାଇଲ"
    },
    bannerPictureMissing: "ଏହି ବ୍ୟାନର ପାଇଁ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଆଲୋକଚିତ୍ର ବଛାଯାଇନାହିଁ।",
    stagePictureMissing: "ଏହି ପର୍ଯ୍ୟାୟ ପାଇଁ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଆଲୋକଚିତ୍ର ବଛାଯାଇନାହିଁ।",
    cardPictureMissing: "ଏହି କାର୍ଡ ପାଇଁ ବଛାଯାଇଥିବା ଆଲୋକଚିତ୍ରଟି ଆଉ ଉପଲବ୍ଧ ନାହିଁ।",
    railEmpty: "ଏହି ଧାଡ଼ିରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କାର୍ଡ ଯୋଡ଼ାଯାଇନାହିଁ।",
    railLabel: "{name} — ସ୍କ୍ରୋଲ୍ କରିହେଉଥିବା ଧାଡ଼ି",
    railCardNoTitle: "ଏହି କାର୍ଡରେ ଲିଙ୍କ ଅଛି କିନ୍ତୁ ଶୀର୍ଷକ ନାହିଁ, ତେଣୁ ଏହାକୁ ଲିଙ୍କ ଭାବରେ ଦେଖାଯାଉନାହିଁ।",
    mapUnplaced: {
      one: "{count}ଟି କାରୁଶିଳ୍ପ ଏଭଳି ସ୍ଥାନରୁ ଆସିଛି, ଯାହା ମାନଚିତ୍ରରେ ଦେଖାଯାଉନାହିଁ।",
      other: "{count}ଟି କାରୁଶିଳ୍ପ ଏଭଳି ସ୍ଥାନରୁ ଆସିଛି, ଯେଉଁଗୁଡ଼ିକ ମାନଚିତ୍ରରେ ଦେଖାଯାଉନାହିଁ।"
    },
    galleryEmptyAlbums: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ଆଲବମ୍ ନାହିଁ",
    galleryEmptyPictures: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ଆଲୋକଚିତ୍ର ନାହିଁ",
    galleryEmptyAlbumsText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ଆଲବମ୍ ନାହିଁ।",
    galleryEmptyPicturesText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ଆଲୋକଚିତ୍ର ନାହିଁ।",
    downloadsEmptyCategory: "{category}: ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଫାଇଲ ନାହିଁ",
    downloadsEmpty: "ଏପର୍ଯ୍ୟନ୍ତ ଡାଉନଲୋଡ୍ ପାଇଁ କୌଣସି ଫାଇଲ ନାହିଁ",
    downloadsEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ଫାଇଲ ନାହିଁ।",
    publicationsEmptyKind: "{kind}: ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କିଛି ନାହିଁ",
    publicationsEmpty: "ଏପର୍ଯ୍ୟନ୍ତ ଦେଖାଇବା ପାଇଁ କୌଣସି ପ୍ରକାଶନ ନାହିଁ",
    publicationsEmptyText: "ଏହି ସମୟରେ ଦେଖାଇବା ପାଇଁ କୌଣସି ପ୍ରକାଶନ ନାହିଁ।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ପତ୍ରିକା ପ୍ରବନ୍ଧ",
      CONFERENCE_PAPER: "ସମ୍ମିଳନୀ ଗବେଷଣାପତ୍ର",
      BOOK: "ପୁସ୍ତକ",
      BOOK_CHAPTER: "ପୁସ୍ତକର ଅଧ୍ୟାୟ",
      PATENT: "ପେଟେଣ୍ଟ",
      DATASET: "ଡାଟାସେଟ୍",
      SOFTWARE: "ସଫ୍ଟୱେୟାର",
      PREPRINT: "ପ୍ରିପ୍ରିଣ୍ଟ",
      THESIS: "ଗବେଷଣା ନିବନ୍ଧ",
      REPORT: "ପ୍ରତିବେଦନ",
      FLYER: "ପ୍ରଚାରପତ୍ର",
      BOOKLET: "ପୁସ୍ତିକା"
    },
    videoMissing: "ଏହି ଭିଡିଓ ଏହି ସମୟରେ ଉପଲବ୍ଧ ନାହିଁ।",
    steps: {
      open: "ବର୍ତ୍ତମାନ ଖୋଲା",
      closed: "ବନ୍ଦ",
      coming: "ଏପର୍ଯ୍ୟନ୍ତ ଖୋଲିନାହିଁ",
      closingDate: "ଶେଷ ତାରିଖ:",
      closesIn: "{count} ଦିନରେ ବନ୍ଦ ହେବ",
      closesTomorrow: "ଆସନ୍ତାକାଲି ବନ୍ଦ ହେବ",
      closesToday: "ଆଜି ବନ୍ଦ ହେବ",
      passedYesterday: "ଏହି ସମୟସୀମା ଗତକାଲି ଶେଷ ହେଲା",
      passedAgo: "ଏହି ସମୟସୀମା {count} ଦିନ ପୂର୍ବରୁ ଶେଷ ହେଲା",
      openStep: "ଏହି ପଦକ୍ଷେପ ଖୋଲନ୍ତୁ"
    },
    pillars: {
      bases: "ଜୀବନ୍ତ ସଂଗ୍ରହ",
      field: "କ୍ଷେତ୍ର-ଅଭିଲେଖ",
      systems: "ବୁଦ୍ଧିମତ୍ତାର ସ୍ତର"
    },
    pillarLines: {
      bases: "କେନ୍ଦ୍ର ପାଖରେ ଥିବା ପ୍ରତ୍ୟେକ ସାମଗ୍ରୀ, କୌଶଳ ଏବଂ ନକ୍ସା — ସଂରଚିତ ରୂପରେ ରଖାଯାଇଛି, ସନ୍ଧାନଯୋଗ୍ୟ।",
      field: "କ୍ଷେତ୍ର-ଅଧ୍ୟୟନ ଯାହା ନେଇ ଆସେ — ଯେଉଁ ସ୍ଥାନ, ଯେଉଁ ହାତ ଏବଂ ଯେଉଁ ପ୍ରସଙ୍ଗରୁ ଆସିଛି, ତାହା ସହିତ ତାଲିକାଭୁକ୍ତ।",
      systems: "ସେହି ସ୍ତର, ଯାହା ଏ ସମସ୍ତ ଉପରେ ବିଚାର କରେ ଏବଂ ଅଭିଲେଖଗୁଡ଼ିକୁ ଯୋଡ଼ି ନୂଆ ପ୍ରଶ୍ନର ଉତ୍ତର ଦିଏ।"
    },
    fallbackHeadings: {
      DOWNLOADS: "ଡାଉନଲୋଡ୍",
      EVENT_SHOWCASE: "କାର୍ଯ୍ୟକ୍ରମ",
      GALLERY: "ଗ୍ୟାଲେରୀ",
      NEWS_SHOWCASE: "ସମାଚାର",
      PARTNER_LOGOS: "ସହଯୋଗୀ ସଂସ୍ଥା",
      PEOPLE_SHOWCASE: "ବ୍ୟକ୍ତିବର୍ଗ",
      PROJECT_SHOWCASE: "ପ୍ରକଳ୍ପ",
      PUBLICATION_LIST: "ପ୍ରକାଶନ",
      FAQ: "ପ୍ରଶ୍ନ ଏବଂ ଉତ୍ତର",
      LINK_GRID: "ଲିଙ୍କ",
      PLATFORM_PILLARS: "ମଞ୍ଚର ସ୍ତମ୍ଭ",
      PROCESS_STEPS: "ଏହା କିପରି ତିଆରି ହୁଏ",
      STATS: "ମୁଖ୍ୟ ପରିସଂଖ୍ୟାନ",
      TIMELINE: "ସମୟରେଖା",
      HORIZONTAL_RAIL: "କାର୍ଡର ଧାଡ଼ି",
      ACTION_STEPS: "ଅନୁସରଣ କରିବାକୁ ଥିବା ପଦକ୍ଷେପ",
      FEATURE_GRID: "ମୁଖ୍ୟ ବୈଶିଷ୍ଟ୍ୟ"
    },
    timelineLabel: "{heading} — ସମୟରେଖା",
    chapterOf: "{total}ଟି ଅଧ୍ୟାୟ ମଧ୍ୟରୁ ଅଧ୍ୟାୟ {index}"
  },
  indiaMap: {
    crafts: { one: "{count}ଟି କାରୁଶିଳ୍ପ", other: "{count}ଟି କାରୁଶିଳ୍ପ" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", ଯେଉଁଥିରେ {name} ମଧ୍ୟ ଅଛି",
    contactSheet: "କଣ୍ଟାକ୍ଟ ସିଟ୍: {title}"
  },
  video: {
    untitled: "ଭିଡିଓ",
    frameUntitled: "ସଂଯୋଜିତ ମାଧ୍ୟମ",
    play: "ଚଲାନ୍ତୁ: ",
    watch: "ଏହି ଭିଡିଓ ଦେଖନ୍ତୁ",
    loadsFrom: "ଏହାକୁ ଚଲାଇଲେ ପ୍ଲେୟାର {host}ରୁ ଲୋଡ୍ ହୁଏ।",
    unavailable: "ଏହି ଭିଡିଓ ଏହି ସମୟରେ ଉପଲବ୍ଧ ନାହିଁ।",
    stopDocked: "{title} ବନ୍ଦ କରନ୍ତୁ ଏବଂ କୋଣର ପ୍ଲେୟାର ବନ୍ଦ କରନ୍ତୁ",
    captions: "ଉପଶୀର୍ଷକ",
    cannotPlay: "ଏହି ଭିଡିଓ ଏହି ବ୍ରାଉଜରରେ ଚଲାଯାଇପାରିବ ନାହିଁ।",
    downloadInstead: "ଏହା ବଦଳରେ ଫାଇଲଟି ଡାଉନଲୋଡ୍ କରନ୍ତୁ",
    speed: "ଗତି",
    rate: "{rate}×",
    openFile: "ଭିଡିଓ ଫାଇଲ ଖୋଲନ୍ତୁ",
    docked: "ଏହି ଭିଡିଓ ସ୍କ୍ରିନର କୋଣରେ ଚାଲୁଛି। ଏହାକୁ ପୁଣି ଏଠାକୁ ଆଣିବା ପାଇଁ ସ୍କ୍ରୋଲ୍ କରି ଏହି ସ୍ଥାନକୁ ଫେରନ୍ତୁ।"
  },
  richText: {
    callouts: { note: "ଟିପ୍ପଣୀ", tip: "ପରାମର୍ଶ", warning: "ସତର୍କତା", danger: "ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ" },
    linkToSection: "ଏହି ଅଂଶର ଲିଙ୍କ",
    imageMissing: "ଏହି ଚିତ୍ର ଉପଲବ୍ଧ ନାହିଁ। ଏହାର ଫାଇଲ ହୁଏତ ଅନ୍ୟତ୍ର ନିଆଯାଇଛି ବା ହଟାଇ ଦିଆଯାଇଛି।",
    table: "ସାରଣୀ",
    seeFootnote: " — ପାଦଟୀକା {index} ଦେଖନ୍ତୁ",
    footnotes: "ପାଦଟୀକା",
    backToFootnote: "ପାଠରେ ପାଦଟୀକା {index}କୁ ଫେରନ୍ତୁ"
  },
  carousel: {
    turnLeft: "କାର୍ଡଗୁଡ଼ିକୁ ବାମକୁ ଘୁରାନ୍ତୁ",
    turnRight: "କାର୍ଡଗୁଡ଼ିକୁ ଡାହାଣକୁ ଘୁରାନ୍ତୁ",
    noPicture: "ଏହି କାର୍ଡ ପାଇଁ କୌଣସି ଆଲୋକଚିତ୍ର ବଛାଯାଇନାହିଁ।"
  },
  select: {
    options: "ବିକଳ୍ପ",
    optionsNamed: "{label}: ବିକଳ୍ପ",
    filter: "ବିକଳ୍ପ ଫିଲ୍ଟର କରନ୍ତୁ",
    filterNamed: "{label}: ବିକଳ୍ପ ଫିଲ୍ଟର କରନ୍ତୁ",
    filterPlaceholder: "ଫିଲ୍ଟର କରିବା ପାଇଁ ଲେଖନ୍ତୁ",
    noMatches: "କୌଣସି ମେଳ ମିଳିଲା ନାହିଁ",
    count: "{count}ଟି ବିକଳ୍ପ",
    matching: "{total}ଟି ବିକଳ୍ପ ମଧ୍ୟରୁ {count}ଟି “{query}” ସହିତ ମେଳ ଖାଏ",
    capped: "{total}ଟି ମଧ୍ୟରୁ ପ୍ରଥମ {shown}ଟି ଦେଖାଯାଉଛି। ତାଲିକା ଛୋଟ କରିବା ପାଇଁ ଲେଖିଚାଲନ୍ତୁ।",
    clearSearch: "ସନ୍ଧାନ ହଟାନ୍ତୁ"
  },
  tagList: {
    more: "+ଆଉ {count}ଟି"
  },
  listing: {
    pages: "ପୃଷ୍ଠା",
    previous: "ପୂର୍ବବର୍ତ୍ତୀ",
    next: "ପରବର୍ତ୍ତୀ",
    page: "ପୃଷ୍ଠା {page}"
  },
  share: {
    heading: "ସେୟାର କରନ୍ତୁ",
    on: "{name}-ରେ ସେୟାର କରନ୍ତୁ (ନୂଆ ଟ୍ୟାବରେ ଖୋଲେ)",
    email: "ଇମେଲ ମାଧ୍ୟମରେ ସେୟାର କରନ୍ତୁ",
    copy: "ଲିଙ୍କ କପି କରନ୍ତୁ",
    copied: "ଲିଙ୍କ କପି ହୋଇଗଲା",
    copyFailed: "ଲିଙ୍କଟି କପି ହୋଇପାରିଲା ନାହିଁ",
    copyFailedText: "ଠିକଣା ବାରରୁ ଏହାକୁ କପି କରନ୍ତୁ: {url}",
    native: "କୌଣସି ଆପ୍ ମାଧ୍ୟମରେ ସେୟାର କରନ୍ତୁ"
  },
  lightbox: {
    viewer: "ପୂର୍ଣ୍ଣ ସ୍କ୍ରିନରେ ଆଲୋକଚିତ୍ର",
    viewerOf: "{label}: ପୂର୍ଣ୍ଣ ସ୍କ୍ରିନରେ ଆଲୋକଚିତ୍ର",
    position: "{count}ଟି ମଧ୍ୟରୁ {n}",
    announce: "{count}ଟି ଆଲୋକଚିତ୍ର ମଧ୍ୟରୁ ଆଲୋକଚିତ୍ର {n}",
    close: "ବନ୍ଦ କରନ୍ତୁ",
    previous: "ପୂର୍ବବର୍ତ୍ତୀ ଆଲୋକଚିତ୍ର",
    next: "ପରବର୍ତ୍ତୀ ଆଲୋକଚିତ୍ର"
  },
  retryAfter: {
    seconds: { one: "{count} ସେକେଣ୍ଡ", other: "{count} ସେକେଣ୍ଡ" },
    minutes: { one: "ପ୍ରାୟ {count} ମିନିଟ", other: "ପ୍ରାୟ {count} ମିନିଟ" },
    hours: { one: "ପ୍ରାୟ {count} ଘଣ୍ଟା", other: "ପ୍ରାୟ {count} ଘଣ୍ଟା" }
  }
};
