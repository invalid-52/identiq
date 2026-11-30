// Turn the model's pixel drawing into the same editable layers used by SVG export.
export function spriteArtwork({ rows, palette, mirror }) {
  if (!Array.isArray(rows) || rows.length < 12 || rows.length > 40 ||
      !Array.isArray(palette) || palette.length < 2 || palette.length > 9 ||
      typeof mirror !== 'boolean') throw Error('Invalid sprite')
  const width = Math.max(...rows.map(row => typeof row === 'string' ? row.length : 0))
  if (width < 6 || width > 40) throw Error('Invalid sprite width')
  const cell = Math.min(244 / (mirror ? width * 2 : width), 244 / rows.length)
  const x0 = (320 - cell * width * (mirror ? 2 : 1)) / 2
  const y0 = (320 - cell * rows.length) / 2
  const paths = palette.map(() => [])
  rows.forEach((row, y) => {
    if (typeof row !== 'string' || !/^[.1-9]+$/.test(row)) throw Error('Invalid pixels')
    let pixels = row.padEnd(width, '.')
    if (mirror) pixels += [...pixels].reverse().join('')
    for (const run of pixels.matchAll(/([1-9])\1*/g)) {
      const target = paths[Number(run[1]) - 1]
      if (!target) throw Error('Unknown palette color')
      target.push(`M${(x0 + cell * run.index).toFixed(1)} ${(y0 + cell * y).toFixed(1)}h${(cell * run[0].length + 0.05).toFixed(2)}v${(cell + 0.05).toFixed(2)}H${(x0 + cell * run.index).toFixed(1)}Z`)
    }
  })
  return paths.flatMap((commands, i) => {
    const layers = []
    for (let start = 0; start < commands.length; start += 32) {
      layers.push({ d: commands.slice(start, start + 32).join(' '), fill: palette[i] })
    }
    return layers
  })
}
