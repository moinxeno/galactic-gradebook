// Line diff (longest common subsequence). Only Node built-ins, no dependencies.
//
//   diffLines(['a', 'b'], ['a', 'c'])
//   → [{ op: ' ', line: 'a', a: 0, b: 0 }, { op: '-', line: 'b', a: 1 }, { op: '+', line: 'c', b: 1 }]
//
// `a` / `b` are the zero-based indices of the line in the old / new text.
// Files here are a few hundred lines, so the quadratic table is fine.

export function diffLines(oldLines, newLines, same = (x, y) => x === y) {
  let head = 0
  while (head < oldLines.length && head < newLines.length && same(oldLines[head], newLines[head])) head++
  let tail = 0
  while (
    tail < oldLines.length - head &&
    tail < newLines.length - head &&
    same(oldLines[oldLines.length - 1 - tail], newLines[newLines.length - 1 - tail])
  ) {
    tail++
  }

  const a = oldLines.slice(head, oldLines.length - tail)
  const b = newLines.slice(head, newLines.length - tail)

  // lcs[i][j] = length of the longest common subsequence of a[i..] and b[j..]
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = same(a[i], b[j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  }

  const out = []
  for (let k = 0; k < head; k++) out.push({ op: ' ', line: newLines[k], a: k, b: k })
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(a[i], b[j])) {
      out.push({ op: ' ', line: b[j], a: head + i, b: head + j })
      i++
      j++
    } else if (i < a.length && (j === b.length || lcs[i + 1][j] >= lcs[i][j + 1])) {
      // removals first, like `git diff`
      out.push({ op: '-', line: a[i], a: head + i })
      i++
    } else {
      out.push({ op: '+', line: b[j], b: head + j })
      j++
    }
  }
  for (let k = 0; k < tail; k++) {
    const ai = oldLines.length - tail + k
    const bi = newLines.length - tail + k
    out.push({ op: ' ', line: newLines[bi], a: ai, b: bi })
  }
  return out
}
