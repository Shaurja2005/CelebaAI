/**
 * Vendor checklist templates per event type.
 *
 * Each category has:
 * - questions: practical questions to ask vendors (5–8 each; no brands/URLs/prices)
 * - contractChecks: things to verify in the contract (4–6 each)
 *
 * These are categories, not named businesses. No contact details, no URLs.
 */
import type {
  WeddingVendorCategoryId,
  BirthdayVendorCategoryId,
  CommunityVendorCategoryId,
} from '../domain/types';

export interface VendorTemplateCategory<T extends string> {
  readonly categoryId: T;
  readonly label: string;
  readonly questions: readonly string[];
  readonly contractChecks: readonly string[];
}

// ─────────────────────────────────────────────
// Wedding vendors
// ─────────────────────────────────────────────

export const WEDDING_VENDORS: readonly VendorTemplateCategory<WeddingVendorCategoryId>[] = [
  {
    categoryId: 'venue',
    label: 'Venue',
    questions: [
      'What is the maximum indoor and outdoor guest capacity?',
      'Is the venue available for the full day including setup and breakdown time?',
      'What tables, chairs, linen and basic décor are included in the hire?',
      'Is there a list of preferred or mandatory vendors (caterers, bars)?',
      'What are the noise restrictions and cut-off times?',
      'Is there on-site parking and transport access for guests with mobility needs?',
      'What is the weather-contingency or backup plan for outdoor areas?',
    ],
    contractChecks: [
      'Booking deposit amount, due date and refund/cancellation policy',
      'Exclusive use clause or events on the same day',
      'Setup and breakdown start/end times written in contract',
      'List of included items (furniture, AV, catering equipment) specified',
      'Force-majeure and venue-side cancellation terms',
    ],
  },
  {
    categoryId: 'catering',
    label: 'Catering',
    questions: [
      'What is the per-plate price and what exactly is included?',
      'Can you accommodate our dietary needs with separate preparation and labelling?',
      'What is the staff-to-guest ratio for service?',
      'Is a tasting available before we pay the full deposit?',
      'How is leftover food handled — can we take it away or donate it?',
      'What is your food-safety certification and insurance status?',
      'What is the final headcount deadline and how much flexibility exists?',
    ],
    contractChecks: [
      'Final headcount deadline and tolerance band',
      'Deposit amount, due date and refund terms',
      'Menu, quantities and permitted substitutions written in contract',
      'Food-safety licence and liability insurance proof required',
      'Service hours and overtime rates specified',
    ],
  },
  {
    categoryId: 'photo-video',
    label: 'Photography & Videography',
    questions: [
      'How many hours of coverage are included, and what are the overtime rates?',
      'Can we see a full wedding gallery (not just highlights) from a recent event?',
      'Will the same photographer/videographer who we meet cover our wedding?',
      'What backup equipment do you carry in case of technical failure?',
      'What is the turnaround time for photos and video delivery?',
      'Do you retain rights to use our photos for your portfolio or marketing?',
    ],
    contractChecks: [
      'Hours of coverage, start time and what triggers overtime',
      'Delivery timeline and format (digital files, album, video resolution)',
      'Backup photographer/videographer clause if lead is unable to attend',
      'Copyright and usage rights for both parties',
      'Deposit and payment schedule',
    ],
  },
  {
    categoryId: 'decor-flowers',
    label: 'Décor & Flowers',
    questions: [
      'Can you work within our budget and show examples at our price point?',
      'How do you handle wilting or seasonal availability issues?',
      'What is the setup and breakdown timeline on the day?',
      'Do you hire out equipment (arches, candelabras, vases) or do we purchase?',
      'Are the flowers sourced locally or imported, and is eco-friendly sourcing available?',
    ],
    contractChecks: [
      'Itemised list of all floral and décor pieces with quantities',
      'Substitution policy if flowers are unavailable',
      'Setup and collection times on event day',
      'Damage or loss liability for hired items',
      'Deposit and final payment schedule',
    ],
  },
  {
    categoryId: 'attire-beauty',
    label: 'Attire & Beauty',
    questions: [
      'What is the expected lead time for the outfit and how many fittings are included?',
      'What is the alteration policy and are alterations included in the price?',
      'What happens if the outfit is not ready on time or does not fit as expected?',
      'For beauty: can you do a trial session before the wedding day?',
      'How many people in the wedding party can you cover, and how long per person?',
    ],
    contractChecks: [
      'Delivery or pickup date and time for the outfit',
      'Alteration terms and any additional costs',
      'Cancellation and refund policy',
      'Deposit amount and balance due date',
      'On-the-day arrival time for beauty team specified',
    ],
  },
  {
    categoryId: 'entertainment-music',
    label: 'Entertainment & Music',
    questions: [
      'What is your standard set length and what happens between sets?',
      'Can you provide a playlist or sample set list that matches our vibe?',
      'Do you have public liability insurance and a PAT certificate for equipment?',
      'What are your equipment and sound-system requirements from the venue?',
      'How do you handle song requests on the day?',
    ],
    contractChecks: [
      'Performance hours, breaks and overtime rates',
      'Equipment setup and sound-check time required',
      'Public liability and equipment insurance proof',
      'Cancellation terms and penalty clauses',
      'Deposit and balance payment schedule',
    ],
  },
  {
    categoryId: 'invitations',
    label: 'Invitations & Stationery',
    questions: [
      'What is the turnaround time from final approval to delivery?',
      'How many rounds of proof revisions are included?',
      'Can you match our colour palette and provide paper/finish samples?',
      'What quantity minimum applies and what are the per-unit rates above the minimum?',
      'Can you supply envelopes and address printing, and is that included in the price?',
    ],
    contractChecks: [
      'Proof approval process and print-ready deadline',
      'Delivery timeline and return/reprint policy for errors',
      'Deposit and balance payment terms',
      'Digital files provided or print-only',
    ],
  },
  {
    categoryId: 'transport-stay',
    label: 'Transport & Accommodation',
    questions: [
      'How many vehicles and what capacities do you offer?',
      'What is included (décor, refreshments, driver gratuity)?',
      'What is the contingency plan if a vehicle breaks down on the day?',
      'For accommodation blocks: what is the block reservation cut-off date?',
      'What is the cancellation policy for individual guests releasing reserved rooms?',
    ],
    contractChecks: [
      'Vehicle type, capacity and number of runs specified',
      'Driver arrival time and standby hours',
      'Fuel surcharge and overtime rates',
      'Cancellation and no-show policy',
      'Insurance and licensing confirmation',
    ],
  },
  {
    categoryId: 'officiant-rituals',
    label: 'Officiant & Ceremony',
    questions: [
      'Are you authorised to perform legally recognised ceremonies in this location?',
      'How many meetings or rehearsals are included in your service?',
      'Can you incorporate our specific cultural or religious customs?',
      'Do you provide the ceremony script in advance for our review and edits?',
      'What is your backup plan if you are unable to attend on the day?',
    ],
    contractChecks: [
      'Legal authorisation and registration confirmation',
      'Number of pre-ceremony meetings and rehearsal session',
      'Customisation scope and content approval process',
      'Cancellation terms and any travel fees',
      'Deposit and balance payment schedule',
    ],
  },
] as const;

// ─────────────────────────────────────────────
// Birthday vendors
// ─────────────────────────────────────────────

export const BIRTHDAY_VENDORS: readonly VendorTemplateCategory<BirthdayVendorCategoryId>[] = [
  {
    categoryId: 'venue',
    label: 'Venue',
    questions: [
      'What is the maximum guest capacity, including children and supervising adults?',
      'Is the venue child-proofed and are there any hazards to address?',
      'What is included in the hire (tables, chairs, audio equipment)?',
      'Can we bring our own food and drinks, or is catering mandatory?',
      'What is the setup and cleanup timeline?',
    ],
    contractChecks: [
      'Maximum guest count and any age-related restrictions',
      'Setup and teardown window written in contract',
      'Included furniture and equipment list',
      'Cancellation and deposit refund policy',
      'Liability for damages to the venue',
    ],
  },
  {
    categoryId: 'food-cake',
    label: 'Food & Cake',
    questions: [
      'Can the cake accommodate any dietary restrictions (nut-free, egg-free)?',
      'Is a tasting included before the order is placed?',
      'How far in advance must the final design be confirmed?',
      'What is the delivery time and setup process on the day?',
      'For catering: what are the food quantities per head and what happens with leftovers?',
    ],
    contractChecks: [
      'Final design confirmation deadline',
      'Delivery time, address and setup included or extra',
      'Dietary compliance statement',
      'Refund policy if the order is incorrect or late',
      'Deposit and balance payment schedule',
    ],
  },
  {
    categoryId: 'decor',
    label: 'Décor & Theme',
    questions: [
      'Can you source or create items matching our chosen theme?',
      'Do you handle setup and takedown, or just supply items?',
      'What is the hire period for rented items?',
      'Are balloon arrangements safe for young children (size, latex allergy)?',
      'How far in advance do you need final numbers and preferences?',
    ],
    contractChecks: [
      'Itemised list of supplied and hired items',
      'Setup time and collection time',
      'Damage/loss policy for hired items',
      'Cancellation and refund terms',
    ],
  },
  {
    categoryId: 'entertainment',
    label: 'Entertainment',
    questions: [
      'What age range are your activities and games designed for?',
      'Are you fully insured for working with children?',
      'How long is the performance or activity session?',
      'What space and equipment do you need from us?',
      'What is your backup plan if a piece of equipment fails?',
    ],
    contractChecks: [
      'Performance duration and any break times',
      'Child-safety and DBS/background check confirmation',
      'Equipment and space requirements',
      'Cancellation terms and deposit policy',
      'Public liability insurance proof',
    ],
  },
  {
    categoryId: 'photography',
    label: 'Photography',
    questions: [
      'How many hours of coverage are included?',
      'Do you have experience photographing children at parties?',
      'What is the turnaround time for edited photos?',
      'Can parents receive photos directly, or only through a shared gallery?',
      'What backup equipment do you carry in case of technical failure?',
    ],
    contractChecks: [
      'Hours of coverage and overtime rate',
      'Photo delivery format and timeline',
      'Consent and usage rights for images of children',
      'Cancellation and refund policy',
    ],
  },
  {
    categoryId: 'favors',
    label: 'Return Favors',
    questions: [
      'Are the items age-appropriate and safe for all children attending?',
      'Can you accommodate allergies if food items are included?',
      'What is the minimum order quantity?',
      'Can you customise with a name or date?',
      'What is the lead time from order confirmation to delivery?',
    ],
    contractChecks: [
      'Quantity and unit cost confirmed',
      'Delivery date and packaging details',
      'Return/replacement policy for defective items',
      'Safety certification for age group',
    ],
  },
] as const;

// ─────────────────────────────────────────────
// Community event vendors
// ─────────────────────────────────────────────

export const COMMUNITY_VENDORS: readonly VendorTemplateCategory<CommunityVendorCategoryId>[] = [
  {
    categoryId: 'venue-permits',
    label: 'Venue & Permits',
    questions: [
      'Has the local authority confirmed approval for public gatherings at this site?',
      'What permits are required for food sales, amplified sound and temporary structures?',
      'Is there a maximum crowd capacity approved by the local authority?',
      'Are there public liability insurance requirements from the venue or local council?',
      'What are the noise ordinance times, and what are the penalties for violations?',
      'Are disabled-access routes, ramps and facilities available?',
      'What is the emergency evacuation plan, and who is the responsible safety officer?',
    ],
    contractChecks: [
      'Written permit confirmation from the relevant local authority',
      'Venue hire terms including exclusive use period and access times',
      'Insurance certificate requirements from venue/local authority',
      'Cancellation and force-majeure terms',
      'Named responsible person for compliance on the day',
    ],
  },
  {
    categoryId: 'food-refreshments',
    label: 'Food & Refreshments',
    questions: [
      'Do all food vendors hold a current food-safety licence from the local authority?',
      'Can you cater for the main dietary requirements in our community?',
      'How will food handling and hot-holding be managed in an outdoor setting?',
      'What waste and grease disposal arrangements are in place?',
      'What is the agreed serving capacity per hour, and how will queues be managed?',
    ],
    contractChecks: [
      'Food-safety licence number and expiry date',
      'Agreed menu and minimum portions',
      'Waste disposal and cleanliness responsibilities',
      'Cancellation and weather-contingency terms',
      'Payment schedule and any deposit',
    ],
  },
  {
    categoryId: 'sound-av-stage',
    label: 'Sound, AV & Stage',
    questions: [
      'Is the sound equipment rated for the expected crowd size and outdoor environment?',
      'Do you carry public liability insurance and PAT certificates for all equipment?',
      'How long does the setup and sound check take before doors open?',
      'What generator or power source is required, and can you supply it?',
      'What is your weather contingency for outdoor AV equipment?',
    ],
    contractChecks: [
      'Equipment list, rated coverage area and power requirements',
      'Setup time, sound-check window and breakdown schedule',
      'PAT certification and public liability insurance confirmation',
      'Noise-level management and limiter settings if required',
      'Cancellation and emergency replacement policy',
    ],
  },
  {
    categoryId: 'activities',
    label: 'Activities & Programming',
    questions: [
      'Are activities inclusive and accessible for attendees with varying abilities?',
      'Do facilitators hold any required qualifications or certifications?',
      'What is the space and equipment requirement for each activity?',
      'How do you manage safety for activities involving children?',
      'Can activities be scaled up or down based on crowd turnout?',
    ],
    contractChecks: [
      'Activity descriptions, duration and space requirements',
      'Facilitator qualifications and insurance',
      'Minimum and maximum participant counts per session',
      'Cancellation policy and weather contingency',
      'Payment and deposit terms',
    ],
  },
  {
    categoryId: 'safety-medical',
    label: 'Safety & Medical',
    questions: [
      'How many qualified first-aiders will be on site, and what is the first-aid station location? (confirm minimum ratios with your local authority)',
      'Is there a designated crowd-management and emergency response plan?',
      'What fire-safety measures are in place, including extinguisher locations and routes?',
      'How will the event team communicate in an emergency?',
      'Where is the nearest emergency vehicle access point?',
    ],
    contractChecks: [
      'First-aider qualifications and certificates',
      'Written emergency response and evacuation plan',
      'Fire-safety equipment checklist and inspection record',
      'Communication plan (radios, mobile contacts) for the team',
      'Public liability insurance certificate for the safety provider',
    ],
  },
  {
    categoryId: 'publicity-printing',
    label: 'Publicity & Printing',
    questions: [
      'What channels (community boards, local press, social media) can reach our audience?',
      'What print materials are needed and what are the production timelines?',
      'Can you provide accessible digital formats (high-contrast, large text)?',
      'What is the policy on using attendee photos in post-event materials?',
      'How will you track distribution and coverage reach before the event?',
    ],
    contractChecks: [
      'Agreed materials list and quantities',
      'Proof approval timeline and revision rounds',
      'Delivery dates for print materials',
      'Digital asset rights and usage terms',
    ],
  },
  {
    categoryId: 'cleanup-waste',
    label: 'Cleanup & Waste',
    questions: [
      'What recycling, compost and general waste separation is required by the venue?',
      'Who is responsible for large items and hired-equipment collection?',
      'What is the agreed site-clearance deadline after the event?',
      'How many cleanup volunteers or contractors are needed, and who coordinates them?',
      'How will you handle hazardous waste or chemical disposal if catering equipment is involved?',
    ],
    contractChecks: [
      'Site clearance deadline and handover checklist',
      'Waste separation and disposal responsibilities',
      'Liability for damage or incomplete cleanup',
      'Named cleanup lead and contact details',
    ],
  },
] as const;
