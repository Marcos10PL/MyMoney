import { and, asc, desc, eq, ne, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { assetSnapshots, assets } from '~~/server/db/schema'
import type { AssetSnapshotBody } from '#shared/schemas'

export const listSnapshots = async (
  user: UserScope,
  id: string
): Promise<AssetSnapshot[]> => {
  await requireAsset(user, id)
  const rows = await db
    .select({
      id: assetSnapshots.id,
      date: assetSnapshots.date,
      value: assetSnapshots.value,
    })
    .from(assetSnapshots)
    .where(eq(assetSnapshots.assetId, id))
    .orderBy(asc(assetSnapshots.date))

  return rows.map((row) => ({ ...row, value: toNum(row.value) }))
}

// the caller has checked the asset is the user's; a taken day is replaced
export const upsertAssetSnapshot = async (
  user: UserScope,
  assetId: string,
  value: number,
  date: string | undefined,
  executor: Executor
): Promise<void> => {
  const day = date ?? todayIso()
  const [taken] = await executor
    .select({ id: assetSnapshots.id })
    .from(assetSnapshots)
    .where(
      and(eq(assetSnapshots.assetId, assetId), eq(assetSnapshots.date, day))
    )
    .limit(1)
  if (!taken)
    await requireBelowLimit(user, 'snapshotsPerAsset', {
      scopeId: assetId,
      executor,
    })
  await executor
    .insert(assetSnapshots)
    .values({ assetId, value: String(value), date: day })
    .onConflictDoUpdate({
      target: [assetSnapshots.assetId, assetSnapshots.date],
      set: { value: sql`excluded.value` },
    })
}

export const syncAssetValue = async (assetId: string, executor: Executor) => {
  const [latest] = await executor
    .select({ value: assetSnapshots.value })
    .from(assetSnapshots)
    .where(eq(assetSnapshots.assetId, assetId))
    .orderBy(desc(assetSnapshots.date))
    .limit(1)

  await executor
    .update(assets)
    .set({ value: latest?.value ?? null })
    .where(eq(assets.id, assetId))
}

export const addSnapshot = async (
  user: UserScope,
  id: string,
  body: AssetSnapshotBody
) => {
  await db.transaction(async (tx) => {
    await requireAsset(user, id, tx)
    await upsertAssetSnapshot(user, id, body.value, body.date, tx)
    await syncAssetValue(id, tx)
  })
}

const snapshotOf = (assetId: string, snapshotId: string) =>
  and(eq(assetSnapshots.id, snapshotId), eq(assetSnapshots.assetId, assetId))

export const updateSnapshot = async (
  user: UserScope,
  id: string,
  snapshotId: string,
  body: AssetSnapshotBody
) => {
  await db.transaction(async (tx) => {
    await requireAsset(user, id, tx)
    // moving onto a taken day is refused, not merged
    if (body.date) {
      const [taken] = await tx
        .select({ id: assetSnapshots.id })
        .from(assetSnapshots)
        .where(
          and(
            eq(assetSnapshots.assetId, id),
            eq(assetSnapshots.date, body.date),
            ne(assetSnapshots.id, snapshotId)
          )
        )
        .limit(1)
      if (taken) throw apiError(409, ERROR_CODES.SNAPSHOT_DATE_TAKEN)
    }
    const [updated] = await tx
      .update(assetSnapshots)
      .set({
        value: String(body.value),
        ...(body.date ? { date: body.date } : {}),
      })
      .where(snapshotOf(id, snapshotId))
      .returning({ id: assetSnapshots.id })
    if (!updated) throw apiError(404, ERROR_CODES.SNAPSHOT_NOT_FOUND)
    await syncAssetValue(id, tx)
  })
}

export const deleteSnapshot = async (
  user: UserScope,
  id: string,
  snapshotId: string
) => {
  await db.transaction(async (tx) => {
    await requireAsset(user, id, tx)
    const [deleted] = await tx
      .delete(assetSnapshots)
      .where(snapshotOf(id, snapshotId))
      .returning({ id: assetSnapshots.id })
    if (!deleted) throw apiError(404, ERROR_CODES.SNAPSHOT_NOT_FOUND)
    await syncAssetValue(id, tx)
  })
}
