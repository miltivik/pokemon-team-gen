/** Safe to import from client code (no dex data). */
export const MAX_TEAM_RULES_LENGTH = 4000;
export const TEAM_RULES_STORAGE_KEY = "team-rules";

export const TEAM_RULES_EXAMPLE = {
  es: `## Obligatorios
- Great Tusk

## Prohibidos
- tipo: Hielo
- movimiento: Baton Pass
- objeto: Choice Scarf

## El equipo debe tener
- Stealth Rock
- 2 pivots

## Límites
- máximo 1 legendario

## Sets
- Great Tusk: objeto Leftovers
`,
  en: `## Required
- Great Tusk

## Banned
- type: Ice
- move: Baton Pass
- item: Choice Scarf

## Team must have
- Stealth Rock
- 2 pivots

## Limits
- max 1 legendary

## Sets
- Great Tusk: item Leftovers
`,
};
