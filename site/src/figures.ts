// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';

// The figures a site reads from elsewhere: the badges the products' CI writes, and their releases.
// They are committed in `figures.json`, so a build without a network makes a true page that is as
// old as the checkout, and `ferrohealth-site figures` brings them up to date.

/** A release of a repository, and the day its code last moved. */
export interface Release {
    /** What stands before the version in the repository's tags, where it releases more than one thing. */
    prefix?: string;
    tag: string;
    published: string;
    pushed: string;
}
export interface FiguresFile {
    badges: Record<string, { label: string; message: string }>;
    releases: Record<string, Release>;
}

const badgeAddress =
    /^https:\/\/(?:raw\.githubusercontent\.com\/FerroHEALTH\/[A-Za-z]+\/main|ferro[a-z]+\.eu)\/[\w./-]+\.json$/;
// What reaches a page as text holds no markup and no entity.
const badgeText = /^[\p{L}\p{N}\s.,:/()@+_·%-]{1,160}$/u;
const tagText = /^v?[\w.+-]+$/;
const dayText = /^\d{4}-\d{2}-\d{2}$/;

const words = (value: unknown, form: RegExp, what: string): string => {
    if (typeof value === 'string' && form.test(value)) return value;
    throw new Error(`${what} is not text a page may show: ${JSON.stringify(value)}`);
};

const run = promisify(execFile);
const api = async (path: string, filter: string) =>
    (await run('gh', ['api', path, '--jq', filter])).stdout.trim().split('\t');

/** Reads every figure of `file` again. What gives no answer keeps its committed value, and is named. */
export async function updateFigures(file: string, say: (line: string) => void): Promise<void> {
    const figures = JSON.parse(await readFile(file, 'utf8')) as FiguresFile;
    const attempt = async (what: string, read: () => Promise<void>) => {
        try {
            await read();
        } catch (cause) {
            say(`${what} keeps its committed value: ${cause instanceof Error ? cause.message.split('\n')[0] : cause}`);
        }
    };
    for (const address of Object.keys(figures.badges)) {
        if (!badgeAddress.test(address)) throw new Error(`${address} is not a badge of a FerroHEALTH product`);
        await attempt(address, async () => {
            const answer = await fetch(address, { signal: AbortSignal.timeout(20_000) });
            if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
            const { label, message } = (await answer.json()) as { label: unknown; message: unknown };
            figures.badges[address] = {
                label: words(label, badgeText, address),
                message: words(message, badgeText, address),
            };
        });
    }
    for (const [name, known] of Object.entries(figures.releases)) {
        await attempt(name, async () => {
            const [pushed] = await api(`repos/FerroHEALTH/${name}`, '.pushed_at[0:10]');
            const [tag, published] = await api(
                `repos/FerroHEALTH/${name}/releases?per_page=100`,
                `first(.[]|select((.draft or .prerelease)|not)|select(.tag_name|startswith("${known.prefix ?? ''}v")))|[.tag_name,.published_at[0:10]]|@tsv`,
            );
            figures.releases[name] = {
                ...known,
                tag: words(tag, tagText, name),
                published: words(published, dayText, name),
                pushed: words(pushed, dayText, name),
            };
        });
    }
    await writeFile(file, `${JSON.stringify(figures, null, 2)}\n`);
}

/** The figures as a page reads them. A figure that is not in the file fails the build. */
export class Figures {
    readonly #file: FiguresFile;

    constructor(file: FiguresFile) {
        this.#file = file;
    }

    /** What a badge says, such as `360/360 held`. */
    badge(address: string): string {
        const badge = this.#file.badges[address];
        if (!badge) throw new Error(`figures.json does not hold the badge ${address}`);
        return badge.message;
    }

    release(name: string): Release & { version: string } {
        const release = this.#file.releases[name];
        if (!release) throw new Error(`figures.json does not hold the releases of ${name}`);
        return { ...release, version: release.tag.slice((release.prefix ?? '').length).replace(/^v/, '') };
    }
}

/** A day as `24 December 2026`. */
export const day = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
