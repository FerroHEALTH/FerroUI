#!/usr/bin/env node
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { writeBookTheme } from './book.ts';
import { build, readPages, readSite } from './build.ts';
import { check } from './check.ts';
import { updateFigures } from './figures.ts';

const usage = `ferrohealth-site build <site> <out>          build the pages, the style sheet and the typeface into <out>
ferrohealth-site figures <site>              read every figure of <site>/figures.json again
ferrohealth-site book <site> <theme> <mark>  write the book's theme; <mark> is the mark's address from there
ferrohealth-site check <site> <out>          check the assembled site, and <site>/addresses.txt against it`;

const say = (line: string) => void process.stdout.write(`ferrohealth-site: ${line}\n`);
const [command, dir, second, third] = process.argv.slice(2);

if (command === 'build' && dir && second) {
    say(`${await build(dir, second)} pages in ${second}`);
} else if (command === 'figures' && dir) {
    await updateFigures(join(dir, 'figures.json'), say);
} else if (command === 'book' && dir && second && third) {
    await writeBookTheme((await readSite(dir)).brand, third, second);
} else if (command === 'check' && dir && second) {
    const list = join(dir, 'addresses.txt');
    const addresses = existsSync(list) ? await readFile(list, 'utf8') : '';
    const pages = (await readPages(dir)).map(({ address }) => address);
    const wrong = await check(await readSite(dir), second, pages, addresses);
    for (const line of wrong) say(line);
    if (wrong.length) process.exitCode = 1;
    else say(`${second} holds`);
} else {
    process.stderr.write(`${usage}\n`);
    process.exitCode = 2;
}
