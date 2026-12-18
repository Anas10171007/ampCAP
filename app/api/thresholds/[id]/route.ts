import { prisma } from "@/app/_lib/prisma";
import {
  parseThresholdUpdate,
  readJsonObject,
} from "@/app/_lib/validation";

const FIXED_THRESHOLD_ERROR =
  "The fixed 200-unit threshold is locked and cannot be modified or deleted.";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/thresholds/[id]">,
) {
  const { id } = await ctx.params;

  const existing = await prisma.threshold.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Threshold not found." }, { status: 404 });
  }
  if (existing.isFixed) {
    return Response.json({ error: FIXED_THRESHOLD_ERROR }, { status: 403 });
  }

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseThresholdUpdate(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const threshold = await prisma.threshold.update({
    where: { id },
    data: parsed.value,
  });

  return Response.json({ threshold });
}

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/thresholds/[id]">,
) {
  const { id } = await ctx.params;

  const existing = await prisma.threshold.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Threshold not found." }, { status: 404 });
  }
  if (existing.isFixed) {
    return Response.json({ error: FIXED_THRESHOLD_ERROR }, { status: 403 });
  }

  await prisma.threshold.delete({ where: { id } });
  return Response.json({ ok: true });
}
