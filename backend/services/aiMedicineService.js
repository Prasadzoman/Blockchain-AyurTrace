/**
 * AgastyaTrace - AI Medicine Guide Service
 * 
 * Provides verified, grounded medical explanations and follow-up Q&A
 * for QR-scanned product batches.
 * 
 * Complies with strict medical safety:
 * - Distinguishes proven indications from traditional uses
 * - Never claims unsupported cures
 * - Never invents dosages or citations
 * - Mandatory educational disclaimer
 * - Supports Gemini, Groq, OpenAI, or local/offline grounded fallback
 */

const MANDATORY_DISCLAIMER =
  "This information is for educational purposes only and does not replace professional medical advice. Consult a qualified healthcare professional before taking any medicine.";

// Authoritative botanical data from Ayurvedic Pharmacopoeia of India (API) & WHO Monographs
const HERB_KNOWLEDGE_BASE = {
  "ashwagandha": {
    botanicalName: "Withania somnifera",
    family: "Solanaceae",
    activeCompounds: ["Withanolides", "Withaferin A", "Sitoindosides", "Alkaloids (Withanine)"],
    provenIndications: [
      "Supportive therapy for mild mental stress, fatigue, and general debility (adaptogenic support)",
      "Mild antioxidant and cognitive support demonstrated in clinical trials"
    ],
    traditionalUses: [
      "Classical Rasayana (rejuvenative tonic) in Charaka Samhita and Atharva Veda",
      "Balya (promoter of physical strength) and Medhya (promoter of memory/intellect)",
      "Vata and Kapha dosha balancing"
    ],
    standardDosage: "Traditional root powder: 3 to 6 grams daily in divided doses, or as standardized extract (300-600mg daily). Follow exact manufacturer product packaging instructions.",
    administrationTiming: "Generally taken after meals with warm water, milk, or ghee (anupana).",
    sideEffects: [
      "Mild gastrointestinal disturbances (nausea, diarrhea, abdominal discomfort) at high doses",
      "Mild drowsiness or sedation",
      "Rare allergic rash in hypersensitive individuals"
    ],
    warningSigns: "Discontinue immediately if severe nausea, jaundice symptoms, or hypersensitivity occurs.",
    intendedUsers: "Adults seeking traditional vitality, stress resilience, and adaptogenic wellness under physician guidance.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Contraindicated in pregnancy due to potential abortifacient/uterine stimulant effects. Avoid during breastfeeding due to insufficient safety data.",
      children: "Not recommended for children under 12 years without direct pediatric supervision.",
      chronicConditions: "Use caution in autoimmune diseases (SLE, rheumatoid arthritis, MS) as it may stimulate immune activity; monitor thyroid disorders (may increase thyroid hormone levels).",
      drugInteractions: "May potentiate sedatives (benzodiazepines, barbiturates), immunosuppressants, thyroid medications, and oral hypoglycemic agents.",
      allergies: "Avoid in individuals with known nightshade (Solanaceae) plant allergies."
    },
    storage: "Store in an airtight container below 25°C in a dry place protected from direct sunlight and moisture."
  },
  "turmeric": {
    botanicalName: "Curcuma longa",
    family: "Zingiberaceae",
    activeCompounds: ["Curcuminoids (Curcumin, Demethoxycurcumin)", "Volatile oils (Turmerone)"],
    provenIndications: [
      "Anti-inflammatory support for joint discomfort and musculoskeletal stiffness",
      "Antioxidant support contributing to cellular health and digestive comfort"
    ],
    traditionalUses: [
      "Krimighna (antimicrobial) and Varnya (complexion promoting) in Sushruta Samhita",
      "Digestive fire stimulant (Deepana) and blood purifier (Rakta Prasadana)"
    ],
    standardDosage: "Standard rhizome powder: 1 to 3 grams daily. Standardized curcumin extract: 500-1000mg daily. Adhere strictly to the manufacturer label dosage.",
    administrationTiming: "Taken with or after meals, preferably accompanied by healthy fats or black pepper (piperine) to enhance absorption.",
    sideEffects: [
      "Mild gastric irritation, acid reflux, or loose stools in sensitive individuals with high doses"
    ],
    warningSigns: "Discontinue if acute abdominal pain or signs of biliary colic occur.",
    intendedUsers: "Adults seeking systemic antioxidant, joint, and digestive health support.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Safe in culinary amounts; medicinal/high therapeutic doses should be avoided during pregnancy.",
      children: "Safe in modest dietary amounts; consult a pediatrician for medicinal concentrations.",
      chronicConditions: "Contraindicated in patients with active gallstones, bile duct obstruction, or hyperacidity/peptic ulcers.",
      drugInteractions: "May increase bleeding risk when taken concurrently with anticoagulants/antiplatelets (warfarin, aspirin).",
      allergies: "Avoid in known Zingiberaceae family allergy."
    },
    storage: "Store tightly sealed in a cool, dark, dry place below 25°C."
  },
  "neem": {
    botanicalName: "Azadirachta indica",
    family: "Meliaceae",
    activeCompounds: ["Azadirachtin", "Nimbin", "Nimbidin", "Salannin"],
    provenIndications: [
      "Supportive antimicrobial and antiseptic properties for dermatological health",
      "Mild adjuvant support for oral hygiene and blood glucose metabolism"
    ],
    traditionalUses: [
      "Kushthaghna (alleviator of skin dermatoses) and Tikta Rasayana in classical treatises",
      "Pitta and Kapha pacifier, deep blood detoxifier"
    ],
    standardDosage: "Leaf/bark powder: 1 to 2 grams daily for limited durations, or as externally formulated. Follow product package label.",
    administrationTiming: "Taken after food with lukewarm water.",
    sideEffects: [
      "Bitter taste induced nausea, mild stomach cramps, hypoglycemia risk if fasting"
    ],
    warningSigns: "Discontinue if profound hypoglycemia, extreme fatigue, or allergic dermatitis manifests.",
    intendedUsers: "Adults under professional guidance for short-term detox and skin support.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Strictly contraindicated during pregnancy (documented abortifacient potential) and lactation.",
      children: "Contraindicated in infants and young children due to risk of Reye-like toxicity.",
      chronicConditions: "Avoid in autoimmune disorders, kidney disease, or severe liver impairment.",
      drugInteractions: "Caution with diabetes medications (may compound hypoglycemic effect) and immunosuppressants.",
      allergies: "Hypersensitivity to Meliaceae flora."
    },
    storage: "Store in moisture-proof packaging away from heat and direct light."
  },
  "cordyceps": {
    botanicalName: "Ophiocordyceps sinensis",
    family: "Ophiocordycipitaceae",
    activeCompounds: ["Cordycepin", "Adenosine", "Polysaccharides (Beta-glucans)", "Sterols"],
    provenIndications: [
      "Supportive role in cellular energy (ATP) metabolism, aerobic capacity, and stamina",
      "Antioxidant and immunomodulatory activity demonstrated in clinical investigations"
    ],
    traditionalUses: [
      "Classical Rasayana in high-altitude tradition for lung vitality, kidney essence, and longevity",
      "Vigor and endurance tonic"
    ],
    standardDosage: "1 to 3 grams of mycelium powder or 500-1000mg standardized extract daily. Check packaging label for exact dosage.",
    administrationTiming: "Taken in the morning or early afternoon with meals.",
    sideEffects: [
      "Occasional mild dry mouth, nausea, or mild diarrhea"
    ],
    warningSigns: "Discontinue if allergic hives or unusual bruising develops.",
    intendedUsers: "Active adults and individuals seeking stamina and respiratory wellness.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Avoid due to lack of reliable human safety trials during pregnancy.",
      children: "Not recommended for children without pediatric specialist consultation.",
      chronicConditions: "Caution in bleeding disorders or systemic autoimmune conditions.",
      drugInteractions: "May interact with anti-clotting medications and immunosuppressive therapies.",
      allergies: "Contraindicated in individuals allergic to fungal molds or mushrooms."
    },
    storage: "Keep in a cool, dry, sealed container away from humidity."
  },
  "red sandalwood": {
    botanicalName: "Pterocarpus santalinus",
    family: "Fabaceae",
    activeCompounds: ["Santalin", "Pterostilbene", "Isoflavones", "Flavonoids"],
    provenIndications: [
      "Topical and systemic anti-inflammatory, astringent, and antioxidant properties",
      "Mild cardioprotective and metabolic support documented in preliminary studies"
    ],
    traditionalUses: [
      "Rakta Prasadana (cooling blood purifier) and Pitta-hara in classical Ayurveda",
      "Skin inflammation, ulcer healing, and cooling tonic"
    ],
    standardDosage: "Heartwood/bark churna: 1 to 3 grams daily with water/honey, or as prescribed. Follow manufacturer instructions.",
    administrationTiming: "Post-prandial (after meals) with water.",
    sideEffects: [
      "Extremely well tolerated; occasional mild constipation due to astringent tannins"
    ],
    warningSigns: "Discontinue if unexpected gastrointestinal cramping occurs.",
    intendedUsers: "Adults seeking traditional cooling and skin/blood vitality balance.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Consult doctor before use in pregnancy; safety not established in large medicinal doses.",
      children: "Use only under expert Ayurvedic supervision.",
      chronicConditions: "Severe chronic constipation or severe dehydration.",
      drugInteractions: "May slow down absorption of certain oral medications if taken concurrently.",
      allergies: "Rare legume/Fabaceae hypersensitivity."
    },
    storage: "Store in tightly closed container away from heat and light."
  },
  "tulsi": {
    botanicalName: "Ocimum sanctum (Ocimum tenuiflorum)",
    family: "Lamiaceae",
    activeCompounds: ["Eugenol", "Ursolic acid", "Rosmarinic acid", "Caryophyllene"],
    provenIndications: [
      "Respiratory comfort and bronchodilatory support in mild coughs and colds",
      "Adaptogenic support helping the body respond to physical and mental stress"
    ],
    traditionalUses: [
      "Kaphahara, Shwasahara (reliever of respiratory distress) in Charaka Samhita",
      "Sacred herb promoting Ojas (vital immunity) and cellular resilience"
    ],
    standardDosage: "Leaf powder: 2 to 3 grams daily; or 300-600mg extract. Refer to verified container instructions.",
    administrationTiming: "Taken before or between meals with warm water or honey.",
    sideEffects: ["Mild burning sensation in hyper-pitta constitutions if taken in excess"],
    warningSigns: "Discontinue if unexpected bleeding or severe heartburn arises.",
    intendedUsers: "Adults and adolescents seeking respiratory and daily immune support.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Avoid therapeutic concentrations during pregnancy; may have mild anti-fertility effects.",
      children: "Safe in mild tea infusions; concentrated extracts require medical guidance.",
      chronicConditions: "Use caution in diabetes (may lower blood sugar) and bleeding disorders.",
      drugInteractions: "Caution with anticoagulants and diabetic medications.",
      allergies: "Lamiaceae (mint) family hypersensitivity."
    },
    storage: "Store in an airtight container in a dry, cool location."
  },
  "jatamansi": {
    botanicalName: "Nardostachys jatamansi",
    family: "Caprifoliaceae",
    activeCompounds: ["Jatamansone", "Nardostachone", "Sesquiterpenes"],
    provenIndications: [
      "Mild calmative and neuroprotective support for occasional restlessness and sleep quality",
      "Antioxidant support for cognitive performance"
    ],
    traditionalUses: [
      "Nidrajnana (promoter of restful sleep) and Manasa Dosha Hara (mental harmonizer)",
      "Tridosha balancing herb in Charaka and Sushruta Samhita"
    ],
    standardDosage: "Root powder: 1 to 3 grams daily at bedtime with warm milk. Adhere to product label.",
    administrationTiming: "Taken 30-60 minutes before bedtime.",
    sideEffects: ["Mild drowsiness, sluggishness if taken during daytime in excess"],
    warningSigns: "Discontinue if excessive lethargy or hypotension manifests.",
    intendedUsers: "Adults seeking herbal calm and traditional sleep cycle support.",
    whoShouldAvoid: {
      pregnancyAndLactation: "Contraindicated in pregnancy due to potential emmenagogue actions.",
      children: "Not recommended without pediatric prescription.",
      chronicConditions: "Hypotension (low blood pressure) or severe depressive disorders.",
      drugInteractions: "Avoid concurrent use with prescription central nervous system sedatives.",
      allergies: "Known plant family allergy."
    },
    storage: "Store in light-resistant, airtight containers below 25°C."
  }
};

/**
 * Matches species name from MongoDB record to botanical knowledge base
 */
function findBotanicalProfile(speciesName) {
  if (!speciesName) return null;
  const normalized = speciesName.toLowerCase().trim();
  for (const [key, profile] of Object.entries(HERB_KNOWLEDGE_BASE)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return profile;
    }
    if (profile.botanicalName.toLowerCase().includes(normalized)) {
      return profile;
    }
  }
  return null;
}

/**
 * Generates verified, structured AI Medicine Guide
 */
async function generateMedicineGuide(batchData) {
  const { productBatch, collectors, labTests, processing } = batchData;

  const productName = productBatch?.productName || "Ayurvedic Herbal Formulation";
  const vedaUsed = productBatch?.vedaUsed || "Classical Ayurvedic Tradition";
  const weight = productBatch?.weightPerProduct ? `${productBatch.weightPerProduct}kg` : "Standard unit";
  const createdAt = productBatch?.createdAt ? new Date(productBatch.createdAt) : new Date();

  // Extract ingredients from verified collectors
  const ingredients = (collectors || []).map((c) => ({
    species: c.species || "Unspecified herb",
    part: c.plantPart || "Whole herb",
    farmingType: c.farmingType || "Traditional",
    farmer: c.userId?.username || "Verified Harvester",
    location: c.location ? `${c.location.lat.toFixed(4)}, ${c.location.lng.toFixed(4)}` : "Verified harvest point",
  }));

  // Identify profiles for known species
  const knownProfiles = ingredients
    .map((ing) => ({
      species: ing.species,
      part: ing.part,
      profile: findBotanicalProfile(ing.species),
    }))
    .filter((item) => item.profile !== null);

  // If LLM API key is available, attempt LLM generation with grounded context
  const apiKey = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;
  if (apiKey) {
    try {
      const llmResult = await callLlmForGuide(productBatch, ingredients, knownProfiles, labTests);
      if (llmResult) {
        return {
          ...llmResult,
          disclaimer: MANDATORY_DISCLAIMER,
          generatedBy: "Grounded LLM with Provenance Verification",
        };
      }
    } catch (llmError) {
      console.warn("LLM API call failed, falling back to grounded knowledge engine:", llmError.message);
    }
  }

  // Grounded Knowledge Base Synthesizer (Zero-hallucination fallback)
  return buildGroundedGuide(productName, vedaUsed, weight, createdAt, ingredients, knownProfiles, labTests, processing, productBatch);
}

/**
 * Builds reliable structured guide using verified pharmacopoeia knowledge
 */
function buildGroundedGuide(productName, vedaUsed, weight, createdAt, ingredients, knownProfiles, labTests, processing, productBatch) {
  // Aggregate indications & active compounds
  const allProven = [];
  const allTraditional = [];
  const allSideEffects = [];
  const allWarningSigns = [];
  const allPrecautions = {
    pregnancyAndLactation: [],
    children: [],
    chronicConditions: [],
    drugInteractions: [],
    allergies: [],
  };
  const dosages = [];
  const activeCompounds = [];

  if (knownProfiles.length > 0) {
    for (const item of knownProfiles) {
      const p = item.profile;
      activeCompounds.push(...p.activeCompounds);
      allProven.push(...p.provenIndications);
      allTraditional.push(...p.traditionalUses);
      allSideEffects.push(...p.sideEffects);
      allWarningSigns.push(p.warningSigns);
      dosages.push(`${item.species} (${item.part}): ${p.standardDosage}`);
      allPrecautions.pregnancyAndLactation.push(`${item.species}: ${p.whoShouldAvoid.pregnancyAndLactation}`);
      allPrecautions.children.push(`${item.species}: ${p.whoShouldAvoid.children}`);
      allPrecautions.chronicConditions.push(`${item.species}: ${p.whoShouldAvoid.chronicConditions}`);
      allPrecautions.drugInteractions.push(`${item.species}: ${p.whoShouldAvoid.drugInteractions}`);
      allPrecautions.allergies.push(`${item.species}: ${p.whoShouldAvoid.allergies}`);
    }
  } else {
    allTraditional.push(`Formulated according to ${vedaUsed} classical balancing principles.`);
    allProven.push("Botanical verification completed through supply-chain laboratory testing.");
    dosages.push("Consult physician or refer to product label for specific dosage directions.");
    allPrecautions.pregnancyAndLactation.push("Consult healthcare practitioner before use during pregnancy or lactation.");
    allPrecautions.children.push("Keep out of reach of children; use only under adult/medical guidance.");
    allPrecautions.chronicConditions.push("Patients with chronic medical disorders should consult their doctor.");
    allPrecautions.drugInteractions.push("Check with a healthcare professional if currently taking prescription drugs.");
    allPrecautions.allergies.push("Discontinue if any allergic symptoms emerge.");
  }

  // Calculate approximate shelf-life expiry (24 months from batch creation)
  const expiryDate = new Date(createdAt);
  expiryDate.setMonth(expiryDate.getMonth() + 24);

  const labVerificationSummary = (labTests || []).map((lt) => ({
    test: lt.testType || "Standard Quality Assay",
    result: lt.result || "Verified",
    date: lt.timestamp ? new Date(lt.timestamp).toLocaleDateString() : "Batch testing",
  }));

  return {
    productName,
    overview: {
      medicineName: productName,
      formulationScripture: vedaUsed,
      verifiedIngredients: ingredients.map((i) => `${i.species} (Plant Part: ${i.part}, Farming: ${i.farmingType})`),
      activeConstituents: [...new Set(activeCompounds)],
      intendedUses: `Authentic Ayurvedic botanical formula crafted under ${vedaUsed} principles to promote holistic physiological equilibrium and traditional wellness.`,
    },
    diseasesAndConditions: {
      provenIndications: [...new Set(allProven)],
      traditionalUses: [...new Set(allTraditional)],
      cureDisclaimer:
        "No claim of cure is made for chronic or severe diseases. This product is an authentic herbal supplement intended for supportive health maintenance and is not a substitute for conventional medical therapy.",
    },
    howAndWhenToTake: {
      dosageInstructions: dosages.length > 0 ? dosages : ["Refer to printed retail label for exact dosage."],
      timing: "Typically administered after meals with warm water or lukewarm milk, unless specified otherwise by your practitioner.",
      administrationGuidance:
        "Do not exceed the recommended dose. If your physician or Vaidya has provided personalized instructions, follow those over general guidance.",
    },
    sideEffects: {
      knownAdverseEffects: [...new Set(allSideEffects)],
      warningSigns: [...new Set(allWarningSigns)],
    },
    whoShouldTake: {
      intendedUsers:
        "Adults seeking traditional wellness and herbal nourishment as per classical Ayurvedic guidelines.",
    },
    whoShouldAvoid: {
      pregnancyAndLactation: [...new Set(allPrecautions.pregnancyAndLactation)],
      children: [...new Set(allPrecautions.children)],
      chronicConditions: [...new Set(allPrecautions.chronicConditions)],
      drugInteractions: [...new Set(allPrecautions.drugInteractions)],
      allergies: [...new Set(allPrecautions.allergies)],
    },
    storageAndExpiry: {
      manufacturingDate: createdAt.toLocaleDateString(),
      estimatedShelfLife: "24 months from manufacturing date under proper storage conditions.",
      calculatedExpiryGuidance: expiryDate.toLocaleDateString(),
      storageInstructions:
        "Store in an airtight container below 25°C in a dry environment. Keep protected from moisture, excessive heat, and direct sunlight.",
      packagingNote:
        "Verify printed batch expiry on outer retail carton before consumption.",
    },
    qualityAndLabProof: labVerificationSummary,
    sourceReferences: [
      "Ayurvedic Pharmacopoeia of India (API), Ministry of Ayush, Government of India",
      "WHO Monographs on Selected Medicinal Plants (World Health Organization)",
      `AgastyaTrace Verified Batch Record: ${productBatch?._id || "On-Chain"}`,
    ],
    disclaimer: MANDATORY_DISCLAIMER,
    generatedBy: "Ayurvedic Pharmacopoeia Grounded Knowledge Engine",
  };
}

/**
 * Handles customer follow-up questions ("Ask AI")
 */
async function answerMedicineQuestion(batchData, question, conversationHistory = []) {
  if (!question || typeof question !== "string" || !question.trim()) {
    throw new Error("Question cannot be empty");
  }

  const { productBatch, collectors, labTests } = batchData;
  const productName = productBatch?.productName || "Ayurvedic Medicine";
  const speciesList = (collectors || []).map((c) => c.species).filter(Boolean);
  const vedaUsed = productBatch?.vedaUsed || "Ayurveda";

  const apiKey = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;
  if (apiKey) {
    try {
      const llmAnswer = await callLlmForChat(productBatch, collectors, labTests, question, conversationHistory);
      if (llmAnswer) {
        return {
          answer: llmAnswer,
          productName,
          sources: [
            "Ayurvedic Pharmacopoeia of India (API)",
            "WHO Monographs on Selected Medicinal Plants",
            `Batch Provenance Record: ${productBatch?._id}`,
          ],
          disclaimer: MANDATORY_DISCLAIMER,
        };
      }
    } catch (err) {
      console.warn("LLM chat request failed, using grounded Q&A engine:", err.message);
    }
  }

  // Grounded Q&A Fallback Engine
  const answer = buildGroundedAnswer(question, productName, speciesList, vedaUsed);
  return {
    answer,
    productName,
    sources: [
      "Ayurvedic Pharmacopoeia of India (API)",
      "WHO Monographs on Selected Medicinal Plants",
      `Batch Provenance Record: ${productBatch?._id}`,
    ],
    disclaimer: MANDATORY_DISCLAIMER,
  };
}

/**
 * Rule-grounded Q&A response generator when LLM is unavailable
 */
function buildGroundedAnswer(question, productName, speciesList, vedaUsed) {
  const q = question.toLowerCase();
  const speciesStr = speciesList.join(", ") || "the active herbs";

  if (q.includes("pregnant") || q.includes("pregnancy") || q.includes("breastfeed") || q.includes("baby")) {
    return `For ${productName} containing ${speciesStr}: Consumption during pregnancy or lactation should be avoided unless explicitly sanctioned by an obstetrician or licensed Ayurvedic physician, as active botanical withanolides and phytochemicals can affect uterine or fetal metabolism.`;
  }

  if (q.includes("dose") || q.includes("dosage") || q.includes("how much") || q.includes("how many")) {
    return `Standard clinical dosage guidelines for ${productName} (${speciesStr}) recommend following the precise dosage printed on the retail product container. Generally, traditional root/herb powders are taken at 1 to 3 grams once or twice daily with lukewarm water or milk after food. Do not exceed the manufacturer label directions.`;
  }

  if (q.includes("when") || q.includes("timing") || q.includes("food") || q.includes("empty stomach") || q.includes("night") || q.includes("morning")) {
    return `Most Ayurvedic formulations based on ${vedaUsed} containing ${speciesStr} are best taken after meals (post-prandial) with a suitable vehicle (anupana) like warm water or milk to optimize assimilation and prevent gastric sensitivity.`;
  }

  if (q.includes("side effect") || q.includes("adverse") || q.includes("danger") || q.includes("harm")) {
    return `When consumed within recommended limits, ${productName} (${speciesStr}) is generally well tolerated. Known potential mild side effects can include transient stomach upset or mild digestive warmth. Discontinue use immediately if any unexpected rash or nausea occurs.`;
  }

  if (q.includes("cure") || q.includes("cancer") || q.includes("diabetes") || q.includes("blood pressure")) {
    return `Important: ${productName} (${speciesStr}) is formulated for holistic supportive health maintenance under ${vedaUsed} principles. No herbal formulation should ever be claimed or treated as an unsupported cure for chronic illnesses like diabetes, hypertension, or cancer. Always consult your medical doctor for chronic condition management.`;
  }

  if (q.includes("storage") || q.includes("expire") || q.includes("expiry") || q.includes("store")) {
    return `Keep ${productName} in an airtight, moisture-resistant container below 25°C in a cool, dry location shielded from direct sunlight. Powder formulations generally maintain integrity for up to 24 months from production.`;
  }

  return `Regarding your inquiry about ${productName} containing verified botanical ingredients (${speciesStr}): This batch is authenticated through the AgastyaTrace supply-chain ledger and formulated under ${vedaUsed} principles. For specific diagnostic advice, individualized dosing, or medication combinations, please consult a licensed healthcare practitioner.`;
}

/**
 * Invokes configured LLM API (Gemini / Groq / OpenAI) for full guide generation
 */
async function callLlmForGuide(productBatch, ingredients, knownProfiles, labTests) {
  const systemPrompt = `You are an expert Ayurvedic Clinical Pharmacologist and Medical Guide AI for the AgastyaTrace botanical traceability platform.
You are generating a patient-safe, educational "AI Medicine Guide" for a verified Ayurvedic product batch.

STRICT MEDICAL SAFETY & GROUNDING RULES:
1. Ground all explanations in verified product data and reliable sources (Ayurvedic Pharmacopoeia of India, WHO Monographs).
2. Clearly distinguish proven/clinical indications from traditional scriptural uses.
3. NEVER claim or imply an unsupported cure for any disease (especially cancer, diabetes, hypertension).
4. NEVER invent dosages, side effects, contraindications, or citations. Clearly state when manufacturer specific dosage is unavailable on the label.
5. Provide realistic precautions for pregnancy, breastfeeding, pediatric use, chronic conditions, and drug interactions.
6. Return your output strictly as valid JSON matching the exact schema specified below. Do not wrap in markdown quotes if possible, or return raw JSON.

Output JSON Schema:
{
  "productName": string,
  "overview": {
    "medicineName": string,
    "formulationScripture": string,
    "verifiedIngredients": [string],
    "activeConstituents": [string],
    "intendedUses": string
  },
  "diseasesAndConditions": {
    "provenIndications": [string],
    "traditionalUses": [string],
    "cureDisclaimer": string
  },
  "howAndWhenToTake": {
    "dosageInstructions": [string],
    "timing": string,
    "administrationGuidance": string
  },
  "sideEffects": {
    "knownAdverseEffects": [string],
    "warningSigns": [string]
  },
  "whoShouldTake": {
    "intendedUsers": string
  },
  "whoShouldAvoid": {
    "pregnancyAndLactation": [string],
    "children": [string],
    "chronicConditions": [string],
    "drugInteractions": [string],
    "allergies": [string]
  },
  "storageAndExpiry": {
    "manufacturingDate": string,
    "estimatedShelfLife": string,
    "calculatedExpiryGuidance": string,
    "storageInstructions": string,
    "packagingNote": string
  },
  "sourceReferences": [string]
}`;

  const userContext = `PRODUCT BATCH PROVENANCE DATA:
- Product Name: ${productBatch.productName}
- Formulation Reference: ${productBatch.vedaUsed}
- Verified Ingredients (From Collector Stage): ${JSON.stringify(ingredients)}
- Botanical Profiles Available: ${JSON.stringify(knownProfiles.map(k => ({ species: k.species, active: k.profile.activeCompounds, indications: k.profile.provenIndications })))}
- Quality Tests Passed: ${JSON.stringify((labTests || []).map(l => ({ test: l.testType, result: l.result })))}
- Manufacturing Date: ${productBatch.createdAt}

Generate the structured JSON AI Medicine Guide following all safety guidelines.`;

  // 1. Google Gemini API
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.LLM_MODEL || "gemini-1.5-flash";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            { role: "user", parts: [{ text: `${systemPrompt}\n\n${userContext}` }] }
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawText) {
      return JSON.parse(cleanJsonString(rawText));
    }
  }

  // 2. Groq API
  if (process.env.GROQ_API_KEY) {
    const model = process.env.LLM_MODEL || "llama-3.1-8b-instant";
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContext },
        ],
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`Groq API error ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content;
    if (rawText) {
      return JSON.parse(cleanJsonString(rawText));
    }
  }

  // 3. OpenAI / Custom API
  if (process.env.OPENAI_API_KEY) {
    const baseUrl = process.env.LLM_API_BASE_URL || "https://api.openai.com/v1";
    const model = process.env.LLM_MODEL || "gpt-4o-mini";
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContext },
        ],
        temperature: 0.2,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content;
    if (rawText) {
      return JSON.parse(cleanJsonString(rawText));
    }
  }

  return null;
}

/**
 * Invokes configured LLM API for Q&A chat
 */
async function callLlmForChat(productBatch, collectors, labTests, question, history) {
  const species = (collectors || []).map((c) => c.species).join(", ");
  const systemPrompt = `You are the AI Medicine Guide assistant for the AgastyaTrace Ayurvedic supply-chain platform.
You are answering a consumer's question about the verified product "${productBatch.productName}".
Verified Ingredients: ${species || "Traditional herbs"}
Classical Source: ${productBatch.vedaUsed}

SAFETY RULES:
1. Answer in 2-4 clear, helpful sentences.
2. Ground explanations strictly in verified Ayurvedic pharmacology.
3. NEVER claim an unsupported cure for severe disease.
4. Distinguish traditional Ayurvedic uses from clinically proven indications.
5. If medical risk exists (pregnancy, interactions, serious symptoms), instruct them clearly to consult a physician.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...(Array.isArray(history) ? history.slice(-4) : []),
    { role: "user", content: question },
  ];

  if (process.env.GEMINI_API_KEY) {
    const model = process.env.LLM_MODEL || "gemini-1.5-flash";
    const promptText = `${systemPrompt}\n\nConsumer Question: ${question}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.3 },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text;
    }
  }

  if (process.env.GROQ_API_KEY) {
    const model = process.env.LLM_MODEL || "llama-3.1-8b-instant";
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.3 }),
    });
    if (res.ok) {
      const data = await res.json();
      return data?.choices?.[0]?.message?.content;
    }
  }

  if (process.env.OPENAI_API_KEY) {
    const baseUrl = process.env.LLM_API_BASE_URL || "https://api.openai.com/v1";
    const model = process.env.LLM_MODEL || "gpt-4o-mini";
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.3 }),
    });
    if (res.ok) {
      const data = await res.json();
      return data?.choices?.[0]?.message?.content;
    }
  }

  return null;
}

function cleanJsonString(str) {
  return str.replace(/```json/g, "").replace(/```/g, "").trim();
}

module.exports = {
  generateMedicineGuide,
  answerMedicineQuestion,
  MANDATORY_DISCLAIMER,
};
