import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseTeamRules } from "@/lib/team-rules";
import { buildTeamReport } from "@/lib/team-rules-report";

const memberSchema = z.object({
  name: z.string().max(60),
  types: z.array(z.string().max(20)).max(2).default([]),
  moves: z.array(z.string().max(60)).max(8).default([]),
  item: z.string().max(60).optional(),
  ability: z.string().max(60).optional(),
  nature: z.string().max(20).optional(),
  teraType: z.string().max(20).optional(),
});

const requestSchema = z.object({
  rules: z.string().max(4000).optional(),
  team: z.array(memberSchema).max(6).optional(),
  format: z.string().max(40).optional().default("gen9ou"),
  fixedMembers: z.array(z.string().max(60)).max(20).optional(),
  excludeLegendaries: z.boolean().optional(),
});

/** Without a team it checks the rules text; with one it also scores the team. */
export async function POST(request: NextRequest) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
  }

  const { team, rules, format, fixedMembers, excludeLegendaries } = parsed.data;
  if (team) {
    return NextResponse.json(
      buildTeamReport({ team, rules, format, fixedMembers, excludeLegendaries })
    );
  }

  const result = parseTeamRules(rules);
  return NextResponse.json({ understood: result.rules.length, issues: result.issues });
}
