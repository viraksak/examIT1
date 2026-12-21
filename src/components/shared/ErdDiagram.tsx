import { useMemo } from 'react'

interface ErdEntity {
  id: string
  name: string
  pk?: string
}

interface ErdRelation {
  id: string
  label: string
  links: Array<{ entityId: string; card: string }>
}

function parseEntityToken(raw: string): ErdEntity {
  const trimmed = raw.trim()
  const pkMatch = trimmed.match(/^(.+?)\s*\(([^)]+)\)\s*$/)
  if (pkMatch) {
    const name = pkMatch[1].trim()
    return { id: name.toLowerCase(), name, pk: pkMatch[2].trim() }
  }
  return { id: trimmed.toLowerCase(), name: trimmed }
}

/**
 * Parses a simple, human-readable ERD text syntax:
 * Binary relationship:
 *   FACTORY (FactoryCity) -- 1 [makes] m -- MODEL (Model#)
 *   MODEL (Model#) -- m [Is-made-of] m -- PARTS (Part#)
 *   FACTORY (FactoryCity) -- 1 [produces] m -- PARTS (Part#)
 *
 * Ternary relationship:
 *   [Is-made-of]: FACTORY (FactoryCity) (1), MODEL (Model#) (m), PARTS (Part#) (m)
 */
function parseErdSpec(spec: string): { entities: ErdEntity[]; relations: ErdRelation[] } {
  const entityMap = new Map<string, ErdEntity>()
  const relations: ErdRelation[] = []

  const registerEntity = (raw: string) => {
    const parsed = parseEntityToken(raw)
    const existing = entityMap.get(parsed.id)
    if (!existing) {
      entityMap.set(parsed.id, parsed)
      return parsed
    }
    if (!existing.pk && parsed.pk) {
      existing.pk = parsed.pk
    }
    return existing
  }

  const lines = spec
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Ternary / N-ary syntax: [RelName]: Entity1 (pk) (1), Entity2 (m), Entity3 (m)
    const naryMatch = line.match(/^\[([^\]]+)\]\s*:\s*(.+)$/)
    if (naryMatch) {
      const label = naryMatch[1].trim()
      const parts = naryMatch[2].split(',').map((p) => p.trim()).filter(Boolean)
      const links: Array<{ entityId: string; card: string }> = []
      for (const part of parts) {
        const cardMatch = part.match(/^(.+?)\s*\(([^()]+)\)\s*$/)
        if (cardMatch) {
          const ent = registerEntity(cardMatch[1])
          links.push({ entityId: ent.id, card: cardMatch[2].trim() })
        } else {
          const ent = registerEntity(part)
          links.push({ entityId: ent.id, card: '' })
        }
      }
      if (links.length >= 2) {
        relations.push({ id: `rel_${i}`, label, links })
      }
      continue
    }

    // Binary syntax: EntityA (pk) -- 1 [makes] m -- EntityB (pk)
    const binaryMatch = line.match(
      /^(.+?)\s*-{1,2}\s*([^\s[\]]+)?\s*\[([^\]]+)\]\s*([^\s[\]]+)?\s*-{1,2}\s*(.+)$/,
    )
    if (binaryMatch) {
      const leftEnt = registerEntity(binaryMatch[1])
      const leftCard = (binaryMatch[2] ?? '').trim()
      const label = binaryMatch[3].trim()
      const rightCard = (binaryMatch[4] ?? '').trim()
      const rightEnt = registerEntity(binaryMatch[5])
      relations.push({
        id: `rel_${i}`,
        label,
        links: [
          { entityId: leftEnt.id, card: leftCard },
          { entityId: rightEnt.id, card: rightCard },
        ],
      })
    }
  }

  return {
    entities: Array.from(entityMap.values()),
    relations,
  }
}

export function ErdDiagram({ spec }: { spec: string }) {
  const { entities, relations } = useMemo(() => parseErdSpec(spec), [spec])

  if (entities.length === 0) {
    return (
      <pre className="my-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] px-3.5 py-2.5 text-xs font-mono overflow-x-auto whitespace-pre">
        {spec}
      </pre>
    )
  }

  // Clean horizontal/triangle layout for 2–4 entities
  const entityPositions = new Map<string, { x: number; y: number }>()
  const isTernaryOrLoop =
    relations.some((r) => r.links.length >= 3) ||
    (entities.length === 3 && relations.length >= 3)

  const boxW = 148
  const boxH = 48
  let svgW = Math.max(460, entities.length * 230)
  let svgH = isTernaryOrLoop ? 225 : 132

  if (isTernaryOrLoop && entities.length === 3) {
    svgW = 540
    svgH = 225
    entityPositions.set(entities[0].id, { x: 96, y: 46 })
    entityPositions.set(entities[1].id, { x: 444, y: 46 })
    entityPositions.set(entities[2].id, { x: 270, y: 186 })
  } else {
    const gapX = 225
    svgW = Math.max(460, (entities.length - 1) * gapX + boxW + 64)
    svgH = relations.length > entities.length - 1 ? 185 : 112
    entities.forEach((ent, idx) => {
      entityPositions.set(ent.id, { x: 32 + boxW / 2 + idx * gapX, y: 56 })
    })
  }

  // Compute diamond positions for each relation
  const relPositions = relations.map((rel, idx) => {
    const pts = rel.links
      .map((l) => entityPositions.get(l.entityId))
      .filter((p): p is { x: number; y: number } => Boolean(p))
    const avgX = pts.reduce((s, p) => s + p.x, 0) / Math.max(1, pts.length)
    let avgY = pts.reduce((s, p) => s + p.y, 0) / Math.max(1, pts.length)

    // Offset parallel/non-adjacent horizontal links downward so lines don't overlap
    if (
      !isTernaryOrLoop &&
      rel.links.length === 2 &&
      Math.abs(pts[0].x - pts[1].x) > 260
    ) {
      avgY = 144
    } else if (isTernaryOrLoop && rel.links.length === 2 && idx === 2) {
      avgY = Math.max(avgY, 114)
    }
    return { rel, x: avgX, y: avgY }
  })

  return (
    <span className="block my-2.5 w-full overflow-x-auto">
      <span className="inline-block min-w-full rounded-2xl border border-[var(--border)] bg-white p-3 shadow-xs">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full max-w-[640px] h-auto mx-auto block"
          role="img"
          aria-label="Entity-Relationship Diagram"
        >
          {/* Connection lines + cardinalities */}
          {relPositions.map(({ rel, x: rx, y: ry }) =>
            rel.links.map((link, lIdx) => {
              const ep = entityPositions.get(link.entityId)
              if (!ep) return null
              const mx = ep.x + (rx - ep.x) * 0.48
              const my = ep.y + (ry - ep.y) * 0.48
              return (
                <g key={`${rel.id}_${lIdx}`}>
                  <line
                    x1={ep.x}
                    y1={ep.y}
                    x2={rx}
                    y2={ry}
                    stroke="#655C8A"
                    strokeWidth="1.6"
                  />
                  {link.card ? (
                    <g>
                      <rect
                        x={mx - 12}
                        y={my - 11}
                        width="24"
                        height="18"
                        rx="6"
                        fill="#FFFFFF"
                      />
                      <text
                        x={mx}
                        y={my + 2}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#7A3BFF"
                      >
                        {link.card}
                      </text>
                    </g>
                  ) : null}
                </g>
              )
            }),
          )}

          {/* Relationship diamonds */}
          {relPositions.map(({ rel, x, y }) => {
            const dw = Math.max(44, rel.label.length * 4.4 + 18)
            const dh = 24
            const points = `${x},${y - dh} ${x + dw},${y} ${x},${y + dh} ${x - dw},${y}`
            return (
              <g key={rel.id}>
                <polygon
                  points={points}
                  fill="#F3EEFF"
                  stroke="#7A3BFF"
                  strokeWidth="1.6"
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#2E1065"
                >
                  {rel.label}
                </text>
              </g>
            )
          })}

          {/* Entity rectangles */}
          {entities.map((ent) => {
            const pos = entityPositions.get(ent.id)
            if (!pos) return null
            const w = Math.max(boxW, ent.name.length * 8 + 24)
            const x = pos.x - w / 2
            const y = pos.y - boxH / 2
            return (
              <g key={ent.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={boxH}
                  rx="10"
                  fill="#FFFFFF"
                  stroke="#1A1033"
                  strokeWidth="1.8"
                />
                <text
                  x={pos.x}
                  y={ent.pk ? pos.y - 3 : pos.y + 4}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="#1A1033"
                >
                  {ent.name}
                </text>
                {ent.pk ? (
                  <text
                    x={pos.x}
                    y={pos.y + 13}
                    textAnchor="middle"
                    fontSize="10"
                    textDecoration="underline"
                    fill="#5F5585"
                  >
                    {ent.pk}
                  </text>
                ) : null}
              </g>
            )
          })}
        </svg>
      </span>
    </span>
  )
}
