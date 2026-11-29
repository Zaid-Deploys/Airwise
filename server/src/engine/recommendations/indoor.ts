/**
 * Room-specific indoor air quality recommendations generator.
 */

import type {
  AirQualityData,
  UserPreferences,
  RoomType,
  IndoorRecommendation,
} from '../../types/index.js';
import type { IdGenerator } from './types.js';

export function generateIndoorRecommendations(
  aqData: AirQualityData,
  preferences: UserPreferences,
  createId: IdGenerator,
  room?: RoomType
): IndoorRecommendation[] {
  const { aqi, category } = aqData;
  const isHighPollution = category === 'Poor' || category === 'Very Poor' || category === 'Severe';

  const rooms: RoomType[] = room ? [room] : ['living_room', 'bedroom', 'kitchen', 'study'];
  const results: IndoorRecommendation[] = [];

  for (const r of rooms) {
    if (r === 'living_room') {
      results.push({
        room: 'living_room',
        pollutantSources: [
          'Outdoor dust infiltration through entryways and windows',
          'Footwear tracking outdoor soil, road dust, and particulate soot',
          'Upholstery and sofa fabric fiber shedding',
          'Incense (agarbatti), scented room sprays, and aerosol air fresheners',
        ],
        ventilationAdvice: isHighPollution
          ? 'Keep main balcony doors and street-facing windows shut throughout the day. If airing is necessary, restrict to brief midday hours away from peak traffic.'
          : 'Open opposite windows for 20-30 minutes during morning hours to generate cross-ventilation and exhaust accumulated CO2.',
        purifierAdvice: preferences.home.hasAirPurifier
          ? 'Position air purifier away from corners and furniture obstacles. Maintain fan speed at automatic or medium during family gatherings.'
          : 'Damp-mop floors with microfiber cloths to capture settled dust without resuspending particles; keep entryway doormats clean.',
        recommendations: [
          {
            id: createId('ind-lr-shoe'),
            action: 'Establish a strict "shoes off at entry" policy with an outdoor doormat',
            reason: 'Up to 60% of indoor dust and outdoor road residue is tracked inside on shoe soles.',
            context: 'Main entrance leading into living room.',
            expectedBenefit: 'Cuts heavy metal, pesticide, and soot accumulation in living area carpets and floors.',
            limitation: 'Requires designated shoe rack outside or in entrance vestibule.',
            source: 'US EPA Indoor Air Quality Guidelines',
            priority: isHighPollution ? 'high' : 'medium',
            category: 'indoor_air',
            timeOfDay: 'morning',
            impactType: 'exposure_reduction',
            isCompleted: false,
          },
          {
            id: createId('ind-lr-spray'),
            action: 'Avoid synthetic chemical air fresheners and aerosol sprays',
            reason: 'Aerosol fresheners release volatile organic compounds (VOCs) and terpenes that react with ozone to form secondary fine organic aerosols.',
            context: 'Room fragrance habits.',
            expectedBenefit: 'Prevents chemical respiratory irritation and headaches among household members.',
            limitation: 'Rely on clean ventilation or natural simmer pots with citrus/cinnamon for scent.',
            source: 'Environmental Science & Technology Journal (2020)',
            priority: 'medium',
            category: 'indoor_air',
            timeOfDay: 'afternoon',
            impactType: 'exposure_reduction',
            isCompleted: false,
          },
        ],
      });
    }

    if (r === 'bedroom') {
      results.push({
        room: 'bedroom',
        pollutantSources: [
          'Mattress and bedding dust mites and dead skin dander',
          'Exhaled carbon dioxide (CO2) accumulating during sleep period',
          'Infiltration from window frames during cold night-time inversion',
          'Synthetic fabric off-gassing and wardrobe mothballs',
        ],
        ventilationAdvice: isHighPollution
          ? 'Keep bedroom windows sealed overnight. If the room feels warm, use an interior oscillating fan to circulate air rather than opening outside windows.'
          : 'Aerate bedroom bedding by opening windows for 15-20 minutes after waking up to dissipate overnight humidity.',
        purifierAdvice: preferences.home.hasAirPurifier
          ? 'Place air purifier 1.5–2 meters from the head of the bed, ensuring clean airflow directs towards the breathing zone. Run on low/whisper mode for peaceful sleep.'
          : 'Wash pillowcases and sheets weekly in warm water (>55°C) to denature dust mite allergens and reduce particulate triggers.',
        recommendations: [
          {
            id: createId('ind-br-seal'),
            action: 'Inspect window frame weatherstripping and use draft stoppers during pollution episodes',
            reason: 'Gaps around standard sliding aluminum or wooden windows allow outdoor soot infiltration during nighttime inversions.',
            context: `Bedroom protection during AQI ${aqi} (${category}).`,
            expectedBenefit: 'Maintains cleaner microclimate inside sleeping quarters, shielding lungs during resting hours.',
            limitation: 'Ensure interior doors maintain slight airflow to prevent excessive CO2 buildup.',
            source: 'Central Building Research Institute (CBRI) Guidelines',
            priority: isHighPollution ? 'high' : 'low',
            category: 'indoor_air',
            timeOfDay: 'night',
            impactType: 'exposure_reduction',
            isCompleted: false,
          },
          {
            id: createId('ind-br-linen'),
            action: 'Shake out rugs and dust covers outside rather than indoors',
            reason: 'Beating or vigorously shaking rugs inside bedrooms immediately introduces millions of dust fragments into the breathing zone.',
            context: 'Routine housekeeping in sleeping quarters.',
            expectedBenefit: 'Prevents acute nighttime coughing fits and allergic rhinitis triggers.',
            limitation: 'Perform outside on a balcony or courtyard with a simple mask.',
            source: 'Indian Chest Society Clinical Practice Guidelines',
            priority: 'medium',
            category: 'indoor_air',
            timeOfDay: 'morning',
            impactType: 'exposure_reduction',
            isCompleted: false,
          },
        ],
      });
    }

    if (r === 'kitchen') {
      const hasExhaust = preferences.home.hasExhaust;
      results.push({
        room: 'kitchen',
        pollutantSources: [
          'High-heat oil frying emitting fine aerosolized droplets and acrolein',
          'Gas burner combustion releasing nitrogen dioxide (NO2) and carbon monoxide (CO)',
          'Food seasoning burning (tadka/tempering with spices releasing capsaicin)',
          'Toaster and oven heating element crusting',
        ],
        ventilationAdvice: hasExhaust
          ? 'Isolate the kitchen: keep interior doors to living areas closed while running the outdoor exhaust fan. Keep exhaust running for 5–10 minutes post-cooking.'
          : 'Isolate the kitchen: keep interior doors to living areas closed, cook with tight lids, and avoid unventilated high-heat frying. Crack an exterior window if outdoor air is clean to allow combustion gases to escape. Do NOT place room air purifiers near cooking grease.',
        purifierAdvice: 'Do NOT place HEPA air purifiers directly in cooking kitchens: hot grease and oil vapors quickly coat the HEPA fibers, permanently clogging the filter and causing foul odors.',
        recommendations: [
          {
            id: createId('ind-ki-exh'),
            action: hasExhaust
              ? 'Turn kitchen exhaust on BEFORE lighting the stove and keep on for 5–10 minutes post-cooking'
              : 'Isolate kitchen from living quarters, cook with lids on pots, and avoid unventilated high-heat frying',
            reason: hasExhaust
              ? 'Cooking generates sudden spikes in ultrafine particles and NO2 gas that quickly drift into surrounding living areas if exhaust is not preemptively running.'
              : 'Without an outdoor-venting exhaust fan, combustion gases (NO2, CO) and oil droplets accumulate indoors.',
            context: `Cooking setup: ${preferences.home.cookingFuel || 'gas'} (${hasExhaust ? 'exhaust fan available' : 'no exhaust fan'}).`,
            expectedBenefit: hasExhaust
              ? 'Captures combustion gases and cooking aerosols at the point of generation before they disperse into the home.'
              : 'Isolating the kitchen door prevents combustion by-products from penetrating bedrooms and living areas.',
            limitation: hasExhaust
              ? 'Exhaust fans consume slight electrical power and create background noise.'
              : 'Requires source control: avoid prolonged searing or charring in unventilated spaces.',
            source: 'Lawrence Berkeley National Laboratory (LBNL) Indoor Kitchen Air Study; WHO Guidelines',
            priority: 'high',
            category: 'cooking',
            timeOfDay: 'afternoon',
            impactType: 'exposure_reduction',
            isCompleted: false,
          },
          {
            id: createId('ind-ki-lid'),
            action: 'Cook with lids on pots and pans whenever possible, especially during boiling and simmering',
            reason: 'Covering cookware contains grease droplets, reduces required cooking energy, and minimizes indoor moisture accumulation.',
            context: 'Daily culinary practices.',
            expectedBenefit: 'Reduces aerosolized cooking emissions and lowers gas/electricity consumption.',
            limitation: 'Certain deep frying or crisping recipes cannot utilize closed lids.',
            source: 'BEE Energy Conservation & Clean Cooking Handbook',
            priority: 'medium',
            category: 'cooking',
            timeOfDay: 'evening',
            impactType: 'both',
            isCompleted: false,
          },
        ],
      });
    }

    if (r === 'study') {
      results.push({
        room: 'study',
        pollutantSources: [
          'Laser printers emitting ultrafine toner particles and ozone during print runs',
          'Computer cooling fans circulating floor dust',
          'Paper dust and cardboard storage off-gassing',
          'Elevated CO2 levels from closed doors during prolonged work sessions',
        ],
        ventilationAdvice: 'Maintain gentle cross-flow or open door to hallway occasionally to keep CO2 levels below 1000 ppm, preventing cognitive fatigue and drowsiness.',
        purifierAdvice: preferences.home.hasAirPurifier
          ? 'A compact desktop or small room HEPA filter placed on the desk provides a clean-air zone for the seated worker.'
          : 'Keep desk surfaces clean with a damp cloth; avoid blowing compressed air into electronics while in the room.',
        recommendations: [
          {
            id: createId('ind-st-print'),
            action: 'Locate heavy laser printers in well-ventilated corners away from immediate desk seating',
            reason: 'Laser printer fusers heat toner powders to ~200°C, releasing ultrafine nanoparticles and volatile organics during large print jobs.',
            context: 'Home office or study workspace.',
            expectedBenefit: 'Prevents acute inhalation of toner nanoparticles that can penetrate deep into alveoli.',
            limitation: 'Requires minor rearrangement of desk cabling.',
            source: 'International Journal of Environmental Research and Public Health (2021)',
            priority: 'medium',
            category: 'indoor_air',
            timeOfDay: 'afternoon',
            impactType: 'exposure_reduction',
            isCompleted: false,
          },
          {
            id: createId('ind-st-co2'),
            action: 'Open study door for 5 minutes every hour during long focused working sessions',
            reason: 'In small closed rooms, a single adult generates enough CO2 in 60 minutes to raise levels above 1200 ppm, reducing cognitive focus and reaction speed.',
            context: 'Work from home or studying in closed room.',
            expectedBenefit: 'Maintains peak mental alertness, prevents afternoon brain fog, and reduces eye strain.',
            limitation: 'Briefly interrupts acoustic privacy.',
            source: 'Harvard T.H. Chan School of Public Health COGfx Study',
            priority: 'medium',
            category: 'general',
            timeOfDay: 'afternoon',
            impactType: 'health_benefit',
            isCompleted: false,
          },
        ],
      });
    }
  }

  return results;
}
