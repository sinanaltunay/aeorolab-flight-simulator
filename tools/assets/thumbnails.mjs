// Optional renders supplied by a local installation. An empty list selects the menu's blueprint artwork.
import fs from 'node:fs';
import path from 'node:path';

export function aircraftThumbnails(root) {
  const dir = path.join(root, 'renders/aircraft');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(id =>
    fs.statSync(path.join(dir, id, 'thumb.jpg'), { throwIfNoEntry: false })?.isFile()
  ).sort();
}
