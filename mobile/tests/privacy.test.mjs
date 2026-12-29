import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { policy, policyBody, policyContact, policyURL } from '../core/privacy.ts';

const source = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
test('Both languages have a complete offline notice and the same public copy', () => {
  const ios = source('ios/project.yml');
  const android = source('android/app/build.gradle');
  const version = ios.match(/MARKETING_VERSION: "([\d.]+)"/)?.[1];
  const build = ios.match(/CURRENT_PROJECT_VERSION: "(\d+)"/)?.[1];
  assert.ok(version && build);
  assert.equal(android.match(/versionName = "([\d.]+)"/)?.[1], version);
  assert.equal(android.match(/versionCode = (\d+)/)?.[1], build);
  for (const [key, p] of Object.entries(policy)) {
    const offline = policyBody(key === 'en');
    const web = policyBody(key === 'en', true);
    for (const phrase of ['Odbrana', 'Katun 1876', 'Posljednji junak', policyContact, '1.0.1', '1.0.2', version, ...p.sections.map(([heading]) => heading)]) {
      assert.ok(offline.includes(phrase));
      assert.ok(web.includes(phrase));
    }
    assert.doesNotMatch(offline, /<script|<img|<iframe|\bsrc=/i);
    assert.equal(offline.split('href=').length, 2);
    assert.ok(offline.includes('href="' + policyURL + '"'));
    assert.ok(web.includes('href="mailto:' + policyContact + '"'));
    assert.equal(offline.split('<a href')[0], web.replace(/<a [^>]*>(.*?)<\/a>/, '$1').split('</article>')[0]);
  }
});
test('Offline release policy is only offered in matching builds and links to one address', () => {
  for (const file of ['core/shell.ts', 'odbrana/pages.ts']) {
    assert.match(source(file), /!online && !shop \? button\('privacy'/);
    assert.match(source(file), /policyBody\(english\)/);
  }
  const android = source('android/app/src/main/java/me/bogosavljevic/games/GameActivity.java');
  const ios = source('ios/Source/Game.swift');
  for (const file of [android, ios]) assert.ok(file.includes('"' + policyURL + '"'));
  assert.match(android, /r\.isForMainFrame\(\) && r\.hasGesture\(\)/);
  assert.match(ios, /navigationType == \.linkActivated/);
  assert.doesNotMatch(source('android/app/src/main/AndroidManifest.xml'), /android\.permission\.INTERNET/);
});
