"""Reference disease metadata keyed strictly by canonical PlantVillage labels.

IMPORTANT:
- A class is ONLY considered supported at runtime if it is explicitly present in
  the trained model's exported `class_labels.json` file.
- Guidance here avoids unverified chemical dosages and directs farmers to confirm
  high-impact treatments with their local Krishi Vigyan Kendra (KVK) or agronomist.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple


@dataclass(frozen=True)
class LabelMetadata:
    crop: str
    display_name: str
    is_healthy: bool
    possible_symptoms: List[str]
    recommended_next_steps: List[str]
    reference_source: str


CANONICAL_LABEL_METADATA: Dict[str, LabelMetadata] = {
    # --- Tomato ---
    "Tomato___Early_blight": LabelMetadata(
        crop="Tomato",
        display_name="Early Blight (Alternaria solani)",
        is_healthy=False,
        possible_symptoms=[
            "Dark brown concentric ring lesions ('target spots') starting on older lower leaves.",
            "Yellowing halo around leaf spots and premature leaf drop in humid weather.",
        ],
        recommended_next_steps=[
            "Inspect lower older leaves and remove heavily affected foliage away from the field.",
            "Avoid overhead irrigation; water at the soil surface early in the day to reduce leaf wetness.",
            "Maintain crop rotation with non-solanaceous crops and clear post-harvest plant debris.",
            "Confirm severity and any fungicide choice with your local KVK or agricultural officer.",
        ],
        reference_source="ICAR / TNAU Agritech Portal — Tomato Integrated Disease Management",
    ),
    "Tomato___Late_blight": LabelMetadata(
        crop="Tomato",
        display_name="Late Blight (Phytophthora infestans)",
        is_healthy=False,
        possible_symptoms=[
            "Irregular pale green to dark water-soaked patches on leaves and stems.",
            "White fuzzy growth may appear on the leaf underside during cool, damp mornings.",
        ],
        recommended_next_steps=[
            "Isolate and remove severely infected plants promptly to limit spread in cool, humid conditions.",
            "Ensure good airflow between rows and avoid wetting leaves during irrigation.",
            "Inspect neighbouring tomato and potato plots closely after cool, misty weather.",
            "Consult your local KVK immediately for region-approved preventive or curative management.",
        ],
        reference_source="ICAR / FAO Plant Production & Protection — Late Blight Advisory",
    ),
    "Tomato___Septoria_leaf_spot": LabelMetadata(
        crop="Tomato",
        display_name="Septoria Leaf Spot",
        is_healthy=False,
        possible_symptoms=[
            "Numerous small circular spots with grey-tan centres and dark brown borders.",
            "Tiny dark specks (fruiting bodies) may be visible inside older lesions.",
        ],
        recommended_next_steps=[
            "Remove infected lower leaves and keep foliage from touching wet soil using mulching.",
            "Water at the root zone and avoid working in the plot when leaves are wet.",
            "Rotate out of tomato/potato crops in subsequent seasons.",
            "Verify with your local KVK before selecting any foliar spray.",
        ],
        reference_source="TNAU Agritech Portal — Tomato Foliar Diseases",
    ),
    "Tomato___Bacterial_spot": LabelMetadata(
        crop="Tomato",
        display_name="Bacterial Spot",
        is_healthy=False,
        possible_symptoms=[
            "Small, dark, water-soaked spots on leaves that may turn greasy brown.",
            "Lesions can coalesce along leaf margins causing yellowing and tattered tissue.",
        ],
        recommended_next_steps=[
            "Avoid overhead watering and minimize field handling while leaves are wet.",
            "Use clean, disease-free seeds or transplants in future plantings.",
            "Remove badly affected plant residues after harvest.",
            "Consult your local KVK to confirm bacterial vs fungal cause before applying sprays.",
        ],
        reference_source="ICAR / TNAU Agritech Portal — Tomato Disease Guide",
    ),
    "Tomato___Leaf_Mold": LabelMetadata(
        crop="Tomato",
        display_name="Leaf Mold",
        is_healthy=False,
        possible_symptoms=[
            "Pale green or yellow spots on upper leaf surfaces.",
            "Olive-green to grey velvety mold growth on the corresponding underside.",
        ],
        recommended_next_steps=[
            "Increase ventilation and spacing, especially inside polyhouses or protected structures.",
            "Irrigate early in the morning at soil level to reduce prolonged humidity.",
            "Prune crowded lower foliage to improve airflow.",
            "Confirm recommended management for your cultivar with a local agronomist or KVK.",
        ],
        reference_source="TNAU Agritech Portal — Protected Cultivation Tomato Management",
    ),
    "Tomato___Target_Spot": LabelMetadata(
        crop="Tomato",
        display_name="Target Spot",
        is_healthy=False,
        possible_symptoms=[
            "Small brown circular spots with subtle concentric rings on leaves.",
            "Severe spotting can cause leaf yellowing and defoliation.",
        ],
        recommended_next_steps=[
            "Improve airflow through proper pruning and spacing.",
            "Remove fallen infected leaves and keep soil mulched.",
            "Avoid evening overhead irrigation.",
            "Confirm diagnosis with your local KVK because Target Spot resembles Early Blight.",
        ],
        reference_source="FAO / Extension Plant Pathology Reference",
    ),
    "Tomato___Spider_mites Two-spotted_spider_mite": LabelMetadata(
        crop="Tomato",
        display_name="Two-Spotted Spider Mite Damage",
        is_healthy=False,
        possible_symptoms=[
            "Fine yellow stippling or bronzing across leaf surfaces.",
            "Very fine webbing on leaf undersides under warm, dry conditions.",
        ],
        recommended_next_steps=[
            "Inspect leaf undersides closely using a hand lens for tiny moving mites.",
            "Avoid excessive dusty conditions and maintain adequate plant moisture.",
            "Prioritize Integrated Pest Management (IPM) and protect beneficial predators.",
            "Consult your local KVK before applying any miticide.",
        ],
        reference_source="ICAR IPM Package — Tomato",
    ),
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": LabelMetadata(
        crop="Tomato",
        display_name="Tomato Yellow Leaf Curl Virus (TYLCV)",
        is_healthy=False,
        possible_symptoms=[
            "Upward curling and cupping of young leaves with yellowing margins.",
            "Stunted plant growth and reduced flowering or fruit set.",
        ],
        recommended_next_steps=[
            "Monitor closely for whiteflies, which transmit this virus between plants.",
            "Remove and bag severely symptomatic young plants to reduce further spread.",
            "Use insect-proof net nurseries and yellow sticky traps as part of IPM.",
            "Note that viral infections cannot be cured with fungicides; consult your KVK.",
        ],
        reference_source="ICAR / IIHR — Tomato Viral Disease Management",
    ),
    "Tomato___Tomato_mosaic_virus": LabelMetadata(
        crop="Tomato",
        display_name="Tomato Mosaic Virus (ToMV)",
        is_healthy=False,
        possible_symptoms=[
            "Mottled light-green and dark-green mosaic patterning on leaves.",
            "Occasional leaf distortion or narrowing in new shoots.",
        ],
        recommended_next_steps=[
            "Disinfect hands and pruning tools between plants to prevent mechanical spread.",
            "Isolate suspected plants and avoid smoking or tobacco residue near seedlings.",
            "Use certified disease-free seed and resistant hybrids for future plantings.",
            "Confirm viral presence with your local KVK before uprooting large sections.",
        ],
        reference_source="ICAR / IIHR — Tomato Viral Disease Advisory",
    ),
    "Tomato___healthy": LabelMetadata(
        crop="Tomato",
        display_name="Healthy Tomato Leaf",
        is_healthy=True,
        possible_symptoms=[
            "No characteristic blight, spot, or viral curling lesions were flagged by the model.",
        ],
        recommended_next_steps=[
            "Continue routine weekly scouting on both upper and lower leaf surfaces.",
            "Maintain balanced irrigation, mulching, and good row airflow.",
            "Re-scan promptly if spots, curling, or underside discoloration appear.",
        ],
        reference_source="ICAR General Good Agricultural Practices",
    ),
    # --- Potato ---
    "Potato___Early_blight": LabelMetadata(
        crop="Potato",
        display_name="Early Blight (Alternaria solani)",
        is_healthy=False,
        possible_symptoms=[
            "Dark brown spots with concentric rings on older lower leaves.",
            "Chlorotic (yellowing) borders around lesions leading to premature leaf senescence.",
        ],
        recommended_next_steps=[
            "Monitor lower canopy leaves and avoid prolonged water stress or nitrogen deficiency.",
            "Practice crop rotation with non-solanaceous crops and remove infected haulms after harvest.",
            "Avoid overhead irrigation late in the evening.",
            "Verify severity and appropriate control options with your local KVK.",
        ],
        reference_source="ICAR-CPRI Shimla — Potato Early Blight Management",
    ),
    "Potato___Late_blight": LabelMetadata(
        crop="Potato",
        display_name="Late Blight (Phytophthora infestans)",
        is_healthy=False,
        possible_symptoms=[
            "Water-soaked dark green to brown-black blotches on leaf tips and margins.",
            "Whitish downy growth on leaf undersides in cool, high-humidity weather.",
        ],
        recommended_next_steps=[
            "Inspect the entire field and nearby plots immediately during cool, humid periods.",
            "Remove severely infected foliage and avoid overhead watering.",
            "Use disease-free certified seed tubers and well-aerated ridges.",
            "Contact your local KVK urgently for weather-based late blight management guidance.",
        ],
        reference_source="ICAR-CPRI Shimla — Potato Late Blight Advisory",
    ),
    "Potato___healthy": LabelMetadata(
        crop="Potato",
        display_name="Healthy Potato Leaf",
        is_healthy=True,
        possible_symptoms=[
            "No blight lesions were flagged on the photographed potato leaf.",
        ],
        recommended_next_steps=[
            "Continue scouting regularly, especially after cool, foggy, or rainy nights.",
            "Maintain proper earthing-up and drainage to protect developing tubers.",
            "Re-scan immediately if water-soaked patches or dark rings develop.",
        ],
        reference_source="ICAR-CPRI Shimla — General Potato Care",
    ),
    # --- Apple ---
    "Apple___Apple_scab": LabelMetadata(
        crop="Apple",
        display_name="Apple Scab (Venturia inaequalis)",
        is_healthy=False,
        possible_symptoms=[
            "Olive-green to dark brown velvety lesions on leaves.",
            "Older spots may become corky, dark, and cause slight leaf puckering.",
        ],
        recommended_next_steps=[
            "Rake and compost or remove fallen orchard leaves to lower overwintering inoculum.",
            "Prune canopy branches to improve sunlight penetration and drying speed.",
            "Track humid rainy windows closely during spring shoot and fruit development.",
            "Consult your state horticulture department or KVK for orchard spray scheduling.",
        ],
        reference_source="ICAR / SKUAST — Apple Scab Management",
    ),
    "Apple___Black_rot": LabelMetadata(
        crop="Apple",
        display_name="Black Rot (Botryosphaeria obtusa)",
        is_healthy=False,
        possible_symptoms=[
            "Small purple flecks enlarging into brown circular spots with darker borders ('frog-eye leaf spot').",
            "Can coexist with dead twigs or mummified fruit in the orchard canopy.",
        ],
        recommended_next_steps=[
            "Prune out dead twigs, cankers, and remove mummified fruit from trees and ground.",
            "Maintain orchard sanitation and avoid mechanical wounding during pruning.",
            "Confirm diagnosis with a horticulture specialist or KVK before chemical intervention.",
        ],
        reference_source="FAO / University Horticulture Extension — Apple Black Rot",
    ),
    "Apple___Cedar_apple_rust": LabelMetadata(
        crop="Apple",
        display_name="Cedar-Apple Rust (Gymnosporangium juniperi-virginianae)",
        is_healthy=False,
        possible_symptoms=[
            "Bright yellow to orange-red circular spots on upper leaf surfaces.",
            "Raised spots or small tubular projections may develop underneath during late spring.",
        ],
        recommended_next_steps=[
            "Inspect surrounding windbreaks for juniper/cedar alternate hosts if present.",
            "Support good canopy airflow through regular pruning.",
            "Monitor closely during wet spring periods after petal fall.",
            "Check with your local KVK or horticulture officer for cultivar-appropriate care.",
        ],
        reference_source="Horticulture Extension — Apple Rust Reference",
    ),
    "Apple___healthy": LabelMetadata(
        crop="Apple",
        display_name="Healthy Apple Leaf",
        is_healthy=True,
        possible_symptoms=[
            "No scab, black rot, or rust lesions were flagged on the photographed leaf.",
        ],
        recommended_next_steps=[
            "Continue orchard scouting through flowering, fruit set, and monsoon humidity.",
            "Maintain sanitation by clearing fallen foliage after harvest.",
            "Re-scan if olive-brown velvety spots or orange lesions appear.",
        ],
        reference_source="ICAR / Horticulture Good Orchard Practices",
    ),
}


def parse_label_parts(raw_label: str) -> Tuple[str, str]:
    """Derive `(crop, readable_condition)` from a canonical label such as `Tomato___Early_blight`."""
    meta = CANONICAL_LABEL_METADATA.get(raw_label)
    if meta:
        return meta.crop, meta.display_name

    if "___" in raw_label:
        crop_part, cond_part = raw_label.split("___", 1)
    else:
        crop_part, cond_part = "Unknown", raw_label
    readable_crop = crop_part.replace("_", " ").strip()
    readable_cond = cond_part.replace("_", " ").strip()
    return readable_crop, readable_cond


def get_metadata(raw_label: str) -> Optional[LabelMetadata]:
    return CANONICAL_LABEL_METADATA.get(raw_label)
