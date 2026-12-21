import type {
  EventCategory,
  EventChoice,
  EventDefinition,
  EventEffects,
  EventId,
  EventTrigger,
} from '../engine/types'

function choice(
  id: string,
  label: string,
  description: string,
  effects: EventEffects,
  resultText: string,
): EventChoice {
  return { id, label, description, effects, resultText }
}

/** Relative draw weights used by Alternate History. */
export const EVENT_WEIGHTS: Partial<Record<EventId, number>> = {
  'signal-in-the-noise': 3,
  'border-incident': 3,
  'harvest-shock': 2,
  'grid-brownout': 2,
  'research-leak': 2,
  'neutral-delegation': 2,
  'mutual-alarm': 2,
  'the-long-winter': 2,
  'command-succession': 2,
  'arms-control-offer': 2,
  'power-surge': 2,
  'the-quiet-hospitals': 2,
}

function event(
  id: EventId,
  title: string,
  category: EventCategory,
  trigger: EventTrigger,
  body: string,
  choices: EventChoice[],
  weight = EVENT_WEIGHTS[id] ?? 1,
): EventDefinition {
  return {
    id,
    title,
    category,
    trigger,
    body,
    choices,
    codexId: `event:${id}`,
    weight,
  }
}

/**
 * 18 decision events. They are deliberately abstract: no real targeting,
 * weapon performance, or operational instructions.
 */
export const EVENTS: EventDefinition[] = [
  event(
    'signal-in-the-noise',
    'Signal in the Noise',
    'crisis',
    { minTurn: 2, maxTurn: 10 },
    'A burst of unexplained telemetry crosses the northern sensor chain. It could be a sensor fault, a test, or something worse.',
    [
      choice(
        'investigate',
        'Investigate quietly',
        'Divert analysts and a sensor platform to identify the source.',
        { bloc: { research: 2, political: -1 }, global: { escalation: 1 } },
        'The analysts find a fault in a relay, but the diversion sharpens the command’s appetite for more intelligence.',
      ),
      choice(
        'share',
        'Share the data',
        'Send the raw track to the other blocs and ask for confirmation.',
        { bloc: { political: 1 }, global: { peaceBattalion: 2, escalation: -1, doomsday: 1 } },
        'The track is confirmed as a test. The exchange builds a small reservoir of trust.',
      ),
      choice(
        'ignore',
        'Log it and move on',
        'Keep the alert level steady and wait for a second sighting.',
        { bloc: { stability: 1 } },
        'The track fades. Nothing happens, but the watch officers remember the ambiguity.',
      ),
    ],
  ),
  event(
    'border-incident',
    'Border Incident',
    'military',
    { minTurn: 3, maxTurn: 12 },
    'An autonomous patrol crosses a disputed boundary and refuses to answer. Local commanders want instructions.',
    [
      choice(
        'deescalate',
        'Order it to withdraw',
        'Pull the patrol back and open a local channel.',
        { bloc: { stability: 1 }, global: { escalation: -2, warExhaustion: 1, doomsday: 1 } },
        'The patrol withdraws. The other side matches the gesture, and the boundary is quiet again.',
      ),
      choice(
        'reinforce',
        'Reinforce the line',
        'Move a reserve formation forward and raise the alert level.',
        { bloc: { conventional: 2, stability: -1 }, global: { escalation: 2, doomsday: -1 } },
        'The line holds. The other side answers with its own movement, and the incident becomes a standoff.',
      ),
      choice(
        'negotiate',
        'Call for a local inquiry',
        'Propose a joint investigation before anyone moves.',
        { bloc: { political: -1, stability: 1 }, global: { peaceBattalion: 1, escalation: -1 } },
        'The inquiry is slow, but it keeps the incident from becoming a crisis.',
      ),
    ],
  ),
  event(
    'harvest-shock',
    'Harvest Shock',
    'environmental',
    { minTurn: 1, maxTurn: 30 },
    'A dry season has cut the harvest across several regions. Food prices are rising.',
    [
      choice(
        'reserves',
        'Open the reserves',
        'Release stored grain and keep the markets calm.',
        { bloc: { stability: 1, political: -1 }, global: { indicators: { food: 2 } } },
        'The reserves take the edge off the shortage. The granaries are thinner, and the government pays for the release.',
      ),
      choice(
        'ration',
        'Ration and prioritize',
        'Introduce rationing and protect the cities first.',
        { bloc: { stability: -2, conventional: 5 }, global: { indicators: { food: -1 } } },
        'The ration cards are unpopular, and the food index still slips as the shortage deepens.',
      ),
      choice(
        'imports',
        'Buy imports',
        'Spend political capital on emergency imports.',
        { bloc: { political: -2 }, global: { indicators: { food: 5, trade: -1 } } },
        'The imports arrive late but in time. The trade balance takes the cost.',
      ),
    ],
  ),
  event(
    'grid-brownout',
    'Grid Brownout',
    'domestic',
    { minTurn: 2, maxTurn: 30 },
    'A cascade of faults has darkened a string of cities. Hospitals are on backup power.',
    [
      choice(
        'repair',
        'Emergency repair',
        'Surge repair crews and divert industrial power.',
        { bloc: { industry: -24 }, global: { indicators: { electricity: 5 } } },
        'The lights return, but the industrial districts lose a week.',
      ),
      choice(
        'ration',
        'Ration the grid',
        'Keep the hospitals on and rotate outages through the rest of the grid.',
        { bloc: { stability: -2, industry: 12 }, global: { indicators: { electricity: -2 } } },
        'The outages are orderly but exhausting. The public begins to lose patience.',
      ),
      choice(
        'orbital',
        'Request orbital power',
        'Ask the orbital operators to beam power to the affected grid.',
        { bloc: { political: -2 }, global: { indicators: { electricity: 3, orbital: -2 } } },
        'The orbital relay bridges the gap. The operators warn that their margin is thinner than it looks.',
      ),
    ],
  ),
  event(
    'research-leak',
    'Research Leak',
    'technological',
    { minTurn: 4, maxTurn: 30 },
    'A laboratory’s data has surfaced outside its walls. The material is sensitive but not yet operational.',
    [
      choice(
        'share',
        'Publish the results',
        'Release the findings and let the scientific community review them.',
        { bloc: { research: 1 }, global: { peaceBattalion: 2, escalation: -1, doomsday: 1 } },
        'The review is vigorous. The results are less exclusive, and a little less dangerous.',
      ),
      choice(
        'secure',
        'Secure the leak',
        'Lock down the laboratory and investigate the breach.',
        { bloc: { research: 15, political: -2 }, global: { escalation: 3 } },
        'The leak is contained. The security services learn more than they wanted about their own labs.',
      ),
      choice(
        'destroy',
        'Destroy the program',
        'End the program and destroy the remaining data.',
        { bloc: { research: -8, stability: 4 }, global: { escalation: -4 } },
        'The program ends. The researchers are furious, but the material is gone.',
      ),
    ],
  ),
  event(
    'neutral-delegation',
    'Neutral Delegation',
    'diplomatic',
    { minTurn: 3, maxTurn: 30 },
    'A delegation from the neutral states proposes a conference on trade, transit, and crisis hotlines.',
    [
      choice(
        'attend',
        'Attend the conference',
        'Send a senior delegation and put concrete offers on the table.',
        {
          bloc: { political: -1, stability: 1 },
          global: { peaceBattalion: 2, indicators: { trade: 1 }, doomsday: 1 },
          flags: ['neutral-conference'],
        },
        'The conference opens. The neutral states remember who showed up.',
      ),
      choice(
        'refuse',
        'Refuse to attend',
        'Declare that the conference is a distraction from real security.',
        { bloc: { stability: -1 }, global: { escalation: 1 } },
        'The conference goes ahead without you. The neutral states make their disappointment public.',
      ),
      choice(
        'fund',
        'Fund the conference',
        'Provide logistics and a venue, but keep the talks informal.',
        {
          bloc: { political: -2 },
          global: { peaceBattalion: 2, indicators: { trade: 1 }, doomsday: 1 },
          flags: ['neutral-conference'],
        },
        'The talks are modest, but the hotline network begins to take shape.',
      ),
    ],
  ),
  event(
    'orbital-debris',
    'Orbital Debris',
    'crisis',
    { minTurn: 5, maxTurn: 30 },
    'A debris cloud has spread across a busy orbital lane. Two blocs blame each other.',
    [
      choice(
        'cleanup',
        'Fund the cleanup',
        'Pay for a shared debris-removal mission.',
        { bloc: { industry: -1 }, global: { indicators: { orbital: 2, trade: -1 }, peaceBattalion: 1 } },
        'The lane is cleared. The operation is expensive but unglamorous.',
      ),
      choice(
        'militarize',
        'Protect the lane',
        'Deploy interceptors and keep the traffic moving under escort.',
        { bloc: { defense: 1 }, global: { escalation: 2, indicators: { orbital: 1 } } },
        'The escorts reassure some operators and alarm others. The lane remains open, but it is no longer a commons.',
      ),
      choice(
        'tracking',
        'Share the tracking data',
        'Publish the orbit calculations and ask everyone to do the same.',
        { global: { peaceBattalion: 2, indicators: { orbital: 1 } } },
        'The shared picture reduces the risk of a collision. It also reveals how crowded the lane has become.',
      ),
    ],
  ),
  event(
    'mutual-alarm',
    'Mutual Alarm',
    'military',
    { minTurn: 6, maxTurn: 30, minEscalation: 20 },
    'A warning system reports a possible launch. The track is faint and ambiguous.',
    [
      choice(
        'verify',
        'Verify before acting',
        'Use every sensor available and wait for confirmation.',
        {
          bloc: { stability: 1 },
          global: { escalation: -2, peaceBattalion: 1, doomsday: 1 },
        },
        'The track resolves into a sensor artifact. The command center exhales.',
      ),
      choice(
        'alert',
        'Raise the alert',
        'Move the strategic force to a higher state of readiness.',
        { bloc: { strategic: 2 }, global: { escalation: 3, warExhaustion: 1, doomsday: -1 } },
        'The alert is visible to the other side. It responds in kind.',
      ),
      choice(
        'standdown',
        'Stand down publicly',
        'Announce that the track is not a threat and invite the other side to say the same.',
        {
          bloc: { political: -1 },
          global: { escalation: -3, peaceBattalion: 2, warExhaustion: 1, doomsday: 1 },
        },
        'The public stand-down lowers the temperature. Some commanders think it was too slow.',
      ),
    ],
  ),
  event(
    'the-long-winter',
    'The Long Winter',
    'environmental',
    { minTurn: 8, maxTurn: 30 },
    'A volcanic winter has dimmed the sun across the northern grain belts. The harvest forecasts are falling.',
    [
      choice(
        'emergency',
        'Emergency food program',
        'Buy, store, and distribute food before the winter bites.',
        { bloc: { political: -2 }, global: { indicators: { food: 2 } } },
        'The program is expensive, but the cities are calmer than they would have been.',
      ),
      choice(
        'crops',
        'Fund hardier crops',
        'Divert research funds to short-season varieties.',
        { bloc: { research: -18 }, global: { indicators: { food: 5 } } },
        'The new varieties reach some fields in time. The harvest is better than feared, but the research bureau loses a season.',
      ),
      choice(
        'accept',
        'Accept the losses',
        'Keep the budget focused on security and let the markets adjust.',
        { bloc: { stability: -3, defense: 6 }, global: { indicators: { food: -2 } } },
        'The markets adjust. The poorest regions pay the highest price.',
      ),
    ],
  ),
  event(
    'command-succession',
    'Command Succession',
    'domestic',
    { minTurn: 7, maxTurn: 30, maxStability: 55 },
    'A sudden leadership crisis has left the command structure without a clear successor.',
    [
      choice(
        'confirm',
        'Confirm the deputy',
        'Endorse the deputy and keep the chain of command intact.',
        { bloc: { political: -1, stability: 2 }, global: { indicators: { government: 1 } } },
        'The deputy takes over. The transition is quiet, but not everyone is satisfied.',
      ),
      choice(
        'delay',
        'Delay the decision',
        'Keep the council in session until a consensus emerges.',
        { bloc: { political: 1, stability: -2 }, global: { indicators: { government: -1 } } },
        'The delay buys time and costs confidence. The council eventually settles on a compromise.',
      ),
      choice(
        'compromise',
        'Broker a compromise',
        'Offer the deputy the post and a rival a senior portfolio.',
        { bloc: { political: -2, stability: 1 }, global: { indicators: { government: 1 }, peaceBattalion: 1 } },
        'The compromise holds. The command structure is more plural and a little slower.',
      ),
    ],
  ),
  event(
    'arms-control-offer',
    'Arms Control Offer',
    'diplomatic',
    { minTurn: 10, maxTurn: 30 },
    'A rival bloc proposes mutual limits on the most destabilizing strategic systems.',
    [
      choice(
        'accept',
        'Accept the limits',
        'Agree to the limits and open verification talks.',
        {
          bloc: { strategic: -2, stability: 1 },
          global: {
            escalation: -3,
            warExhaustion: 2,
            peaceBattalion: 3,
            doomsday: 2,
          },
        },
        'The limits are signed. The strategic balance is less favorable on paper and more stable in practice.',
      ),
      choice(
        'reject',
        'Reject the offer',
        'Keep the strategic program intact and call the proposal a trap.',
        { bloc: { strategic: 2 }, global: { escalation: 2, doomsday: -1 } },
        'The offer is rejected. The strategic program continues, and so does the uncertainty.',
      ),
      choice(
        'counter',
        'Make a counteroffer',
        'Propose lower limits and a wider verification regime.',
        {
          bloc: { political: -1 },
          global: { escalation: -1, peaceBattalion: 2, doomsday: 1 },
        },
        'The counteroffer keeps the talks alive. The details will take time.',
      ),
    ],
  ),
  event(
    'shadow-fleet',
    'Shadow Fleet',
    'military',
    { minTurn: 9, maxTurn: 30 },
    'Unmarked autonomous ships are shadowing a neutral trade lane. Their owner is unclear.',
    [
      choice(
        'shadow',
        'Shadow them',
        'Send a destroyer and a sensor drone to watch without engaging.',
        { bloc: { defense: 1, political: -1 }, global: { escalation: 1 } },
        'The ships continue their patrol. The standoff is tense but contained.',
      ),
      choice(
        'board',
        'Board and inspect',
        'Stop one of the ships and inspect its cargo.',
        {
          bloc: { conventional: 1, stability: -1 },
          global: { escalation: 2, doomsday: -1, indicators: { trade: -1 } },
        },
        'The boarding finds nothing illegal and angers the neutral operators. The lane becomes more dangerous.',
      ),
      choice(
        'warn',
        'Issue a public warning',
        'Name the behavior without naming a culprit, and offer a hotline.',
        { bloc: { political: -1 }, global: { peaceBattalion: 2, indicators: { trade: 1 } } },
        'The warning is heard. The ships remain, but the lane stays open.',
      ),
    ],
  ),
  event(
    'power-surge',
    'Power Surge',
    'domestic',
    { minTurn: 5, maxTurn: 30 },
    'A transmission failure has cut power to a major industrial region. The grid is islanding.',
    [
      choice(
        'reroute',
        'Reroute the grid',
        'Divert power from less critical regions and restart the factories.',
        { bloc: { industry: -20, conventional: 3 }, global: { indicators: { electricity: 2 } } },
        'The factories restart. The rest of the grid runs a little darker.',
      ),
      choice(
        'ration',
        'Ration the remaining power',
        'Protect households and hospitals and let the factories wait.',
        { bloc: { industry: -10, stability: 3 }, global: { indicators: { medical: 3, electricity: -1 } } },
        'The factories wait. Critical wards stay lit, and families rally around the relief crews.',
      ),
      choice(
        'aid',
        'Request allied aid',
        'Ask the other blocs for emergency technicians and equipment.',
        { bloc: { political: -2 }, global: { indicators: { electricity: 2, trade: 1 } } },
        'The aid arrives. It is welcome, and it comes with expectations.',
      ),
    ],
  ),
  event(
    'the-quiet-hospitals',
    'The Quiet Hospitals',
    'crisis',
    { minTurn: 8, maxTurn: 30 },
    'Medical reserves are running low after a season of emergencies. Clinics are asking for guidance.',
    [
      choice(
        'stockpiles',
        'Open the stockpiles',
        'Release the strategic medical reserve and keep the clinics open.',
        { bloc: { stability: 1, political: -1 }, global: { indicators: { medical: 2 } } },
        'The clinics stay open. The reserve is now a memory.',
      ),
      choice(
        'triage',
        'Triage and prioritize',
        'Keep the most critical care running and defer the rest.',
        { bloc: { stability: -1, political: 4 }, global: { indicators: { medical: -2 } } },
        'The system holds, barely. The public sees the limits of the plan.',
      ),
      choice(
        'appeal',
        'Make an international appeal',
        'Ask for medical supplies and volunteers from every bloc.',
        { bloc: { political: -1 }, global: { peaceBattalion: 2, indicators: { medical: 2 } } },
        'The appeal brings supplies and a rare moment of cooperation.',
      ),
    ],
  ),
  event(
    'weather-eye',
    'Weather Eye',
    'environmental',
    { minTurn: 4, maxTurn: 30 },
    'A powerful storm is forming off a densely settled coast. The forecast is uncertain.',
    [
      choice(
        'evacuate',
        'Evacuate the coast',
        'Move people inland and close the ports.',
        { bloc: { industry: -24, stability: 3 } },
        'The evacuation is orderly. The storm damages property but not the population.',
      ),
      choice(
        'fortify',
        'Fortify the sea wall',
        'Surge construction crews to reinforce the most exposed districts.',
        { bloc: { industry: -14, political: -1 }, global: { indicators: { trade: 4 } } },
        'The sea wall holds. The ports reopen sooner than expected.',
      ),
      choice(
        'ignore',
        'Wait and see',
        'Keep the ports open and trust the forecast to weaken.',
        { bloc: { stability: -2, industry: 18 }, global: { indicators: { food: -1, trade: -2 } } },
        'The storm weakens, but not before it closes the ports for a week.',
      ),
    ],
  ),
  event(
    'the-new-cipher',
    'The New Cipher',
    'technological',
    { minTurn: 6, maxTurn: 30 },
    'A research team reports a breakthrough in autonomous control. The result is promising and unsettling.',
    [
      choice(
        'exploit',
        'Exploit it',
        'Push the result into the conventional and orbital programs.',
        { bloc: { research: 2, conventional: 1, orbital: 1 }, global: { escalation: 1, doomsday: -1 } },
        'The programs accelerate. The control problem is real, and the team is not sure they understand it.',
      ),
      choice(
        'share',
        'Share it',
        'Publish the result and let other laboratories test it.',
        { bloc: { research: 1 }, global: { peaceBattalion: 2, doomsday: 1 } },
        'The result is replicated. The arms race is a little less of a race.',
      ),
      choice(
        'shelve',
        'Shelve it',
        'Lock the result away until the safety case is stronger.',
        { bloc: { research: -1, stability: 1 }, global: { escalation: -1 } },
        'The team is disappointed. The result is locked away, and the immediate risk recedes.',
      ),
    ],
  ),
  event(
    'neutral-bases',
    'Neutral Bases',
    'diplomatic',
    {
      minTurn: 11,
      maxTurn: 30,
      requiresFlag: 'neutral-conference',
      requiresAnyNeutral: ['mediterranean', 'arabia'],
    },
    'Several neutral states are willing to discuss basing and transit rights. They want guarantees.',
    [
      choice(
        'accept',
        'Accept the offer',
        'Offer a security guarantee and negotiate access.',
        {
          bloc: { conventional: 2, political: -2 },
          global: { escalation: 2, doomsday: -1 },
          regions: [
            { regionId: 'mediterranean', alignment: 1 },
            { regionId: 'arabia', alignment: 1 },
          ],
        },
        'The agreements are signed. The neutral states are more exposed, and so is your reputation.',
      ),
      choice(
        'decline',
        'Decline politely',
        'Keep the relationship commercial and avoid security commitments.',
        { bloc: { stability: 1 }, global: { peaceBattalion: 1 } },
        'The neutral states accept the refusal. The trade relationship survives.',
      ),
      choice(
        'aid',
        'Offer aid instead',
        'Fund infrastructure and training without asking for bases.',
        {
          bloc: { political: -2 },
          global: { peaceBattalion: 2, indicators: { trade: 1 } },
          regions: [
            { regionId: 'mediterranean', stability: 2, alignment: 1 },
            { regionId: 'sahel', stability: 2, alignment: 1 },
          ],
        },
        'The aid is welcome. The neutral states are friendlier, and no bases are built.',
      ),
    ],
  ),
  event(
    'the-last-spring',
    'The Last Spring',
    'environmental',
    { minTurn: 12, maxTurn: 30, requiresOwner: { regionId: 'sahel', owner: 'neutral' } },
    'The food crisis has reached a turning point. The Sahel is asking for help, and every bloc is watching.',
    [
      choice(
        'ration',
        'Ration and hold',
        'Keep the reserves for your own population and hope the crisis passes.',
        { bloc: { stability: -1 }, global: { indicators: { food: -2 } } },
        'The crisis deepens. The neutral states remember who rationed and who helped.',
      ),
      choice(
        'invest',
        'Invest in the Sahel',
        'Fund irrigation, storage, and seed programs.',
        {
          bloc: { industry: -1, political: -1 },
          global: { indicators: { food: 2 } },
          regions: [
            { regionId: 'sahel', stability: 3, infrastructure: 2, food: 2, alignment: 2 },
          ],
        },
        'The investment is slow, but the Sahel begins to recover. The region’s politics shift toward the bloc that helped.',
      ),
      choice(
        'appeal',
        'Call for a global appeal',
        'Ask every bloc to contribute to a shared food program.',
        {
          bloc: { political: -1 },
          global: { peaceBattalion: 3, indicators: { food: 2 }, doomsday: 1 },
          regions: [{ regionId: 'sahel', stability: 2, food: 2, alignment: 1 }],
        },
        'The appeal is oversubscribed. The Peace Battalion gains a rare concrete success.',
      ),
    ],
  ),
]

export const EVENT_BY_ID: Record<EventId, EventDefinition> = {}
for (const item of EVENTS) {
  EVENT_BY_ID[item.id] = item
}
