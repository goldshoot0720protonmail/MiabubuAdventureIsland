const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const shelf = html.match(/<nav id="games"[^>]*>([\s\S]*?)<\/nav>/)[1]
const links = [...shelf.matchAll(/<a href="([^"]+)"/g)].map(m => m[1])
const folders = fs.readdirSync(root, {withFileTypes: true})
  .filter(entry => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, 'index.html')))
  .map(entry => entry.name + '/index.html')
test('All sibling games are discoverable from the adventure lobby', () => {
  assert.deepEqual([...links].sort(), folders.sort())
  assert.equal(new Set(links).size, links.length)
})
test('Each game has artwork and a link back to the game room', () => {
  const images = [...shelf.matchAll(/<img src="([^"]+)"/g)]
  assert.equal(images.length, links.length)
  for (const [, image] of images) assert.ok(fs.existsSync(path.join(root, image)), image)
  for (const file of links) {
    const page = fs.readFileSync(path.join(root, file), 'utf8')
    assert.match(page, /href="\.\.\/index\.html#games"/, file)
  }
})
