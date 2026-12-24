/**
 * Keeps a generated team on a single weather: one setter would just overwrite
 * the other.
 */
import { toID } from "@/lib/utils";

export type Weather = "rain" | "sun" | "sand" | "snow";

const WEATHER_BY_ABILITY: Record<string, Weather> = {
  drizzle: "rain",
  primordialsea: "rain",
  drought: "sun",
  orichalcumpulse: "sun",
  desolateland: "sun",
  sandstream: "sand",
  snowwarning: "snow",
};

const WEATHER_BY_MOVE: Record<string, Weather> = {
  raindance: "rain",
  sunnyday: "sun",
  sandstorm: "sand",
  snowscape: "snow",
  hail: "snow",
  chillyreception: "snow",
};

const TEMPLATE_WEATHER: Record<string, Weather> = {
  rain: "rain",
  sun: "sun",
  sand: "sand",
};

/** Weathers summoned by the given abilities and moves. */
export function getSummonedWeathers(
  abilities: Iterable<string>,
  moves: Iterable<string>
): Set<Weather> {
  const weathers = new Set<Weather>();
  for (const ability of abilities) {
    const weather = WEATHER_BY_ABILITY[toID(ability)];
    if (weather) weathers.add(weather);
  }
  for (const move of moves) {
    const weather = WEATHER_BY_MOVE[toID(move)];
    if (weather) weathers.add(weather);
  }
  return weathers;
}

/**
 * True when adding the set would bring a second weather into the team, or one
 * that goes against a weather template.
 */
export function clashesWithWeather(
  set: { ability: string; moves: string[] },
  teamAbilities: Iterable<string>,
  teamMoves: Iterable<string>,
  templateId?: string
) {
  const incoming = getSummonedWeathers([set.ability], set.moves);
  if (incoming.size === 0) return false;

  const locked = getSummonedWeathers(teamAbilities, teamMoves);
  const templateWeather = TEMPLATE_WEATHER[templateId ?? ""];
  if (templateWeather) locked.add(templateWeather);

  return [...incoming].some((weather) =>
    [...locked].some((other) => other !== weather)
  );
}
