/**
 * Curated fallback ideas shown when AI is unavailable.
 *
 * ≥ 12 ideas per event type (source: 'curated').
 * Each idea covers ≥ 5 different categories across the full set.
 * No brand names, URLs, or currency amounts.
 * The output-guard regexes are applied to this data in tests.
 */
import type { IdeaCategory, CostTier, EffortTier, VibeTag, VenueType } from '../domain/types';
import type {
  WeddingBudgetCategoryId,
  BirthdayBudgetCategoryId,
  CommunityBudgetCategoryId,
} from '../domain/types';

export interface CuratedIdea<T extends string> {
  readonly category: IdeaCategory;
  readonly title: string;
  readonly description: string;
  readonly whyItFits: string;
  readonly costTier: CostTier;
  readonly effort: EffortTier;
  readonly budgetCategoryId: T;
  readonly source: 'curated';
  /** Vibe tags this idea is well-suited for. */
  readonly vibes: readonly VibeTag[];
  /** Venue types this idea works for. */
  readonly suitableVenue: readonly VenueType[];
}

// ─────────────────────────────────────────────
// Wedding fallback ideas
// ─────────────────────────────────────────────

export const WEDDING_FALLBACK_IDEAS: readonly CuratedIdea<WeddingBudgetCategoryId>[] = [
  {
    category: 'theme',
    title: 'Heritage-inspired floral and colour palette',
    description:
      'Draw your colour palette from traditional textiles or regional florals meaningful to your family, weaving them through centrepieces, attire accents and stationery for a cohesive look.',
    whyItFits:
      'Grounds the celebration in personal and cultural meaning without requiring a large budget.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'decor-flowers',
    source: 'curated',
    vibes: ['traditional', 'cultural', 'intimate'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'decor',
    title: 'Candle and lantern tablescapes',
    description:
      'Replace expensive floral centrepieces with clusters of pillar candles, taper candles and lanterns at varying heights, accented with greenery or seasonal foliage.',
    whyItFits:
      'Creates a warm, romantic atmosphere at a fraction of traditional floral costs and suits almost any venue.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'decor-flowers',
    source: 'curated',
    vibes: ['elegant', 'rustic', 'intimate', 'minimalist'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'menu',
    title: 'Live cooking station instead of a buffet',
    description:
      'Replace a standard buffet with one or two live stations (such as a chaat counter, pasta station or carving station) that guests visit at will, adding theatre and reducing food waste.',
    whyItFits:
      'Interactive dining creates conversation, reduces waste compared to pre-plated meals, and adds a memorable element.',
    costTier: 'medium',
    effort: 'medium',
    budgetCategoryId: 'catering',
    source: 'curated',
    vibes: ['festive', 'modern', 'family-friendly'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'entertainment',
    title: 'Photo booth with meaningful props',
    description:
      'Set up a self-operated photo booth with a backdrop that matches your theme and a basket of simple props — hats, signs, frames — that guests can use throughout the reception.',
    whyItFits:
      'Keeps guests entertained between formalities, creates keepsake memories, and works for all ages.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'entertainment-music',
    source: 'curated',
    vibes: ['playful', 'modern', 'family-friendly', 'festive'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Guest recipe or memory booklet',
    description:
      'Send a small card with invitations asking guests to contribute a favourite recipe, memory or piece of advice. Compile and print as a booklet for the couple to keep.',
    whyItFits:
      'Engages guests before the day and produces a personalised keepsake with near-zero cost.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'invitations',
    source: 'curated',
    vibes: ['intimate', 'traditional', 'rustic', 'family-friendly'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'favor',
    title: 'Seed packet or plant cutting favors',
    description:
      'Give each guest a small packet of wildflower seeds or a rooted cutting from a meaningful plant, labelled with your wedding date and a short note.',
    whyItFits:
      'Eco-friendly, memorable, and something guests are likely to actually use — unlike many traditional favours.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'favors-gifts',
    source: 'curated',
    vibes: ['eco-friendly', 'rustic', 'minimalist'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'venue-style',
    title: 'Ceremony in a garden or outdoor heritage space',
    description:
      'Choose a garden, courtyard or heritage outdoor space for the ceremony to reduce décor costs — the natural setting provides the backdrop — then move indoors for the reception.',
    whyItFits:
      'Outdoor ceremony spaces are often lower-cost and require minimal decoration while providing natural beauty.',
    costTier: 'medium',
    effort: 'medium',
    budgetCategoryId: 'venue',
    source: 'curated',
    vibes: ['rustic', 'elegant', 'eco-friendly', 'intimate'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'theme',
    title: 'Midnight dessert bar',
    description:
      "Instead of a standard cake, offer a dessert bar with five or six varieties — including the couple's personal favourites — presented on a decorated table for guests to graze.",
    whyItFits:
      'Reduces single-cake cost, caters to more dietary needs, and creates a talking point during the late evening.',
    costTier: 'medium',
    effort: 'low',
    budgetCategoryId: 'catering',
    source: 'curated',
    vibes: ['modern', 'festive', 'luxury', 'elegant'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Curated wedding playlist with guest suggestions',
    description:
      'Invite guests to suggest one song each with their RSVP. A musician or DJ plays the curated list, giving guests a stake in the atmosphere and reducing set-planning time.',
    whyItFits: 'Lowers entertainment cost while increasing guest engagement and personalisation.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'entertainment-music',
    source: 'curated',
    vibes: ['festive', 'playful', 'modern', 'family-friendly'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'decor',
    title: 'Locally foraged or seasonal greenery',
    description:
      'Work with a local florist or forager to use seasonal greenery, branches, and wildflowers. Volume and texture replace expensive imported blooms.',
    whyItFits:
      'Significantly reduces floral costs, supports local suppliers, and gives an authentic, natural aesthetic.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'decor-flowers',
    source: 'curated',
    vibes: ['eco-friendly', 'rustic', 'minimalist', 'intimate'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'menu',
    title: 'Family-style sharing platters',
    description:
      'Serve food on large sharing platters at the table rather than individual plates, encouraging conversation and reducing formal service costs.',
    whyItFits:
      'Creates a convivial, communal atmosphere and typically costs less per head than individually plated service.',
    costTier: 'medium',
    effort: 'low',
    budgetCategoryId: 'catering',
    source: 'curated',
    vibes: ['rustic', 'family-friendly', 'traditional', 'cultural'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'favor',
    title: 'Homemade preserve or baked good',
    description:
      'Prepare a small batch of homemade jam, chutney or biscuits in the weeks before, jar or bag them and attach a handwritten label. Enlist family members to help.',
    whyItFits:
      'Deeply personal, low-cost, and guests appreciate handmade items far more than generic gifts.',
    costTier: 'low',
    effort: 'high',
    budgetCategoryId: 'favors-gifts',
    source: 'curated',
    vibes: ['rustic', 'traditional', 'intimate', 'eco-friendly'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
] as const;

// ─────────────────────────────────────────────
// Birthday fallback ideas
// ─────────────────────────────────────────────

export const BIRTHDAY_FALLBACK_IDEAS: readonly CuratedIdea<BirthdayBudgetCategoryId>[] = [
  {
    category: 'theme',
    title: 'Adventure map and treasure hunt',
    description:
      'Create a hand-drawn treasure map of your garden or party space, hiding small treats at each location. Children follow clues to discover the party "treasure".',
    whyItFits:
      'Works indoors or outdoors, requires minimal spend, and engages children of many ages.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'entertainment',
    source: 'curated',
    vibes: ['playful', 'family-friendly'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'decor',
    title: 'Photo timeline display',
    description:
      'String a washing line with photos of the birthday person from birth to now, one for each year. Guests enjoy spotting the changes and it sparks conversation.',
    whyItFits:
      'Personal, low-cost, and doubles as entertainment — adults love it as much as children.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'decor',
    source: 'curated',
    vibes: ['family-friendly', 'intimate', 'rustic'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'menu',
    title: 'Build-your-own food station',
    description:
      'Set up a DIY station (pizza, tacos, wraps or sandwiches) where children can assemble their own meal from a selection of toppings and fillings.',
    whyItFits:
      'Reduces food waste, accommodates fussy eaters and dietary needs, and gives children agency.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'food-cake',
    source: 'curated',
    vibes: ['playful', 'family-friendly'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Craft and take-home activity station',
    description:
      'Set up a table with simple crafting supplies — painting wooden shapes, decorating bags, making bracelets. Children make something to take home as their return favour.',
    whyItFits:
      'Combines entertainment and party favour in one activity, and children are occupied for 30–45 minutes.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'entertainment',
    source: 'curated',
    vibes: ['playful', 'family-friendly', 'eco-friendly'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'entertainment',
    title: 'Outdoor games circuit',
    description:
      'Set up five or six classic outdoor games in rotation — sack race, egg-and-spoon, hula hoop, skittles — with simple prizes for participants.',
    whyItFits:
      'High-energy, low-cost, requires no specialist supplier, and keeps a range of ages engaged.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'entertainment',
    source: 'curated',
    vibes: ['playful', 'family-friendly', 'festive'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'favor',
    title: 'Personalised bookmark or puzzle set',
    description:
      'Give each child a laminated, themed bookmark or a small puzzle set in a labelled bag. Both are practical, durable, and loved by a wide age range.',
    whyItFits:
      'Inexpensive, customisable, and far more likely to be used than edible or breakable party bags.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'favors',
    source: 'curated',
    vibes: ['playful', 'family-friendly', 'minimalist'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'theme',
    title: 'Decade or favourite-era theme',
    description:
      "Base the party on the birthday person's favourite decade or cultural era — decor, music and food reflect the era. Ask guests to come dressed in theme.",
    whyItFits:
      'Works especially well for milestone birthdays; décor can be sourced cheaply from second-hand shops.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'decor',
    source: 'curated',
    vibes: ['playful', 'festive', 'rustic'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'menu',
    title: 'Afternoon tea spread',
    description:
      'Replace a sit-down meal with an afternoon tea: finger sandwiches, scones, small cakes and a central birthday cake. Easy for home preparation and elegant for mixed-age groups.',
    whyItFits:
      'Lower food cost than a hot meal, easy to cater to dietary needs, and elegant without specialist catering.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'food-cake',
    source: 'curated',
    vibes: ['elegant', 'intimate', 'family-friendly'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Karaoke round',
    description:
      "Set up a simple karaoke system (many streaming services offer this) and run themed rounds, including the birthday person's favourite songs.",
    whyItFits:
      'Low cost, high-energy activity that works for adults and older children; creates memorable moments.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'entertainment',
    source: 'curated',
    vibes: ['playful', 'festive', 'modern'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'decor',
    title: 'Balloon arch as photo backdrop',
    description:
      "Create a balloon arch in the birthday person's favourite colours as a central photo spot. Use organic balloon arrangements for a modern, fuller look.",
    whyItFits:
      'High visual impact for a low material cost when assembled at home; doubles as a decoration and photo opportunity.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'decor',
    source: 'curated',
    vibes: ['playful', 'festive', 'modern'],
    suitableVenue: ['indoor', 'either'],
  },
  {
    category: 'venue-style',
    title: 'Backyard or community garden party',
    description:
      'Host in a backyard, community garden or local park. Add picnic blankets, bunting, and outdoor games to transform the space without a venue hire fee.',
    whyItFits:
      'Eliminates venue costs, allows flexible catering, and gives children space to run and play freely.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'venue',
    source: 'curated',
    vibes: ['family-friendly', 'eco-friendly', 'rustic', 'playful'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'favor',
    title: 'Seed growing kit',
    description:
      'Give each child a small pot, a packet of easy-to-grow seeds (sunflowers, cress, herbs) and a handwritten label. Children take home a living, growing reminder of the party.',
    whyItFits: 'Eco-friendly, educational, and unique — children love watching things grow.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'favors',
    source: 'curated',
    vibes: ['eco-friendly', 'family-friendly', 'playful'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
] as const;

// ─────────────────────────────────────────────
// Community event fallback ideas
// ─────────────────────────────────────────────

export const COMMUNITY_FALLBACK_IDEAS: readonly CuratedIdea<CommunityBudgetCategoryId>[] = [
  {
    category: 'activity',
    title: 'Skill-swap workshop stalls',
    description:
      'Invite community members to run 20-minute skill-sharing sessions on whatever they know — cooking, crafts, language, coding. Rotational format keeps energy high.',
    whyItFits:
      'Zero cost to run (volunteers teach), deeply community-building, and celebrates local talent.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'activities',
    source: 'curated',
    vibes: ['family-friendly', 'cultural', 'festive'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'entertainment',
    title: 'Open-mic stage for local performers',
    description:
      'Invite local musicians, poets, comedians and storytellers to sign up for 5–10 minute slots. Curate a mix of genres and age groups.',
    whyItFits:
      'Showcases community talent, fills the programme at very low cost, and builds pride.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'sound-av-stage',
    source: 'curated',
    vibes: ['festive', 'cultural', 'family-friendly'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'menu',
    title: 'Community potluck or dish-sharing table',
    description:
      'Ask each attending household to bring one dish representing their household or culture. Provide a shared table with labels noting ingredients and allergens.',
    whyItFits:
      'Dramatically reduces catering costs while celebrating the diversity of the community.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'food-refreshments',
    source: 'curated',
    vibes: ['cultural', 'family-friendly', 'eco-friendly'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'decor',
    title: 'Community-made bunting and signage',
    description:
      'Run a bunting-making workshop in the weeks before the event. Children and adults create triangles from donated fabric scraps; volunteers assemble the bunting.',
    whyItFits:
      'Builds anticipation, involves the community before the event, and is essentially free.',
    costTier: 'low',
    effort: 'high',
    budgetCategoryId: 'decor-signage',
    source: 'curated',
    vibes: ['family-friendly', 'eco-friendly', 'festive'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Community time capsule',
    description:
      'Invite attendees to write a message, draw a picture or contribute a small item to a community time capsule. Seal and store it to be opened in a future event.',
    whyItFits:
      'Costs nothing, creates a ritual of continuity, and gives people a reason to come back next year.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'activities',
    source: 'curated',
    vibes: ['cultural', 'family-friendly', 'intimate'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'theme',
    title: 'Local history and heritage trail',
    description:
      'Create a simple self-guided trail around the event space with printed boards about the history of the neighbourhood. Local historians or elders can volunteer as guides.',
    whyItFits:
      'Educates and engages attendees of all ages; costs only printing and requires no specialist hire.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'publicity-printing',
    source: 'curated',
    vibes: ['cultural', 'family-friendly', 'traditional'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Volunteer appreciation board',
    description:
      'Display a large thank-you board listing all volunteers with a brief note about their contribution. Invite attendees to add a note of thanks on sticky notes.',
    whyItFits:
      'Recognises volunteer effort publicly, costs almost nothing, and strengthens community bonds.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'volunteer-appreciation',
    source: 'curated',
    vibes: ['family-friendly', 'intimate', 'cultural'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'favor',
    title: 'Event programme with local business credits',
    description:
      'Print a simple event programme that acknowledges sponsors, volunteers and local supporters. Include a community directory or map on the back.',
    whyItFits:
      'Costs are covered by sponsor acknowledgement; attendees take home a practical keepsake.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'publicity-printing',
    source: 'curated',
    vibes: ['family-friendly', 'cultural'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
  {
    category: 'venue-style',
    title: 'Park or public square layout with activity zones',
    description:
      "Divide the outdoor space into clearly signposted zones — quiet zone, children's activities, food, performances — with maps at entry points.",
    whyItFits:
      'Manages crowd flow safely, makes the event accessible for people with different needs, and reduces congestion.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'venue-permits',
    source: 'curated',
    vibes: ['family-friendly', 'festive'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'menu',
    title: 'Street-food vendor collective',
    description:
      'Invite three to five street-food vendors to set up stalls on a revenue-share or low-hire-fee basis. Variety keeps the crowd happy and reduces your catering cost.',
    whyItFits:
      'Supports local traders, provides variety for dietary needs, and requires minimal catering logistics from the organiser.',
    costTier: 'medium',
    effort: 'medium',
    budgetCategoryId: 'food-refreshments',
    source: 'curated',
    vibes: ['festive', 'cultural', 'family-friendly'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'entertainment',
    title: "Children's activity corner with volunteer facilitators",
    description:
      "Dedicate a fenced-off corner to children's activities led by DBS-checked volunteers: face painting, colouring, storytelling or simple games.",
    whyItFits:
      'Frees parents to engage with the wider event, ensures child safety, and is run at volunteer cost.',
    costTier: 'low',
    effort: 'medium',
    budgetCategoryId: 'activities',
    source: 'curated',
    vibes: ['family-friendly', 'festive'],
    suitableVenue: ['outdoor', 'either'],
  },
  {
    category: 'activity',
    title: 'Community notice board and feedback station',
    description:
      'Set up a board where attendees can pin questions, ideas or requests for the community, and a box for written feedback on the event itself.',
    whyItFits:
      'Turns the event into a dialogue, gives organisers actionable input, and costs only supplies.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'activities',
    source: 'curated',
    vibes: ['cultural', 'family-friendly', 'intimate'],
    suitableVenue: ['indoor', 'outdoor', 'either'],
  },
] as const;
