import fs from 'fs';
import path from 'path';
import { parseThemeJson } from '../src/theme/schema';

test('shipped example theme file is valid', () => {
  const dir = path.join(__dirname, '..', 'examples');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    const r = parseThemeJson(fs.readFileSync(path.join(dir, f), 'utf8'));
    expect(r.fatal).toBeNull(); expect(r.skipped).toEqual([]); expect(r.themes).toHaveLength(1);
  }
});
