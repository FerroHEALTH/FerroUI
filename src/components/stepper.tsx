// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    BanIcon,
    CircleCheckIcon,
    CircleDashedIcon,
    LoaderCircleIcon,
    OctagonXIcon,
    type LucideIcon,
} from 'lucide-react';
import { useId } from 'react';
import { cn } from 'cn';

import { Item, ItemContent, ItemTitle } from '@/components/ui/item';
import { useMessages } from '@/i18n';

/** Where a step stands. */
export const stepStates = ['done', 'current', 'todo', 'failed', 'cancelled'] as const;

/** Where a step stands: done, the one running now, still to do, failed, or cancelled before it ran. */
export type StepState = (typeof stepStates)[number];

/** One step: its key, its title, where it stands and an optional detail such as its duration. */
export type Step = { id: string; title: string; state: StepState; detail?: string };

const look: Record<StepState, { icon: LucideIcon; mark: string; word: string }> = {
    done: { icon: CircleCheckIcon, mark: 'text-ok', word: 'sr-only' },
    current: { icon: LoaderCircleIcon, mark: 'text-info motion-safe:animate-spin', word: 'text-info' },
    todo: { icon: CircleDashedIcon, mark: 'text-muted-foreground', word: 'text-muted-foreground' },
    failed: { icon: OctagonXIcon, mark: 'text-bad', word: 'text-bad' },
    cancelled: { icon: BanIcon, mark: 'text-muted-foreground', word: 'text-muted-foreground' },
};

/** A step the run stands at: the one running now, or where it failed or was cancelled. */
function stands(step: Step): step is Step & { state: 'current' | 'failed' | 'cancelled' } {
    return step.state === 'current' || step.state === 'failed' || step.state === 'cancelled';
}

/**
 * The steps of a run in order, each with a mark, a word and its title, and a line that says where
 * the run stands ("Step 3 of 5"). The step running now carries `aria-current="step"`. A done step
 * keeps its word for a screen reader and shows the check and its detail, as a finished run reads.
 */
export function Stepper({ label, steps }: Readonly<{ label: string; steps: readonly Step[] }>) {
    const t = useMessages().stepper;
    const placeId = useId();
    const at = steps.findIndex(stands);
    const stopped = steps.find(stands);
    const place = stopped ? t.place[stopped.state](at + 1, steps.length) : undefined;
    return (
        <div className="flex flex-col gap-2">
            {place ? (
                <p id={placeId} className="text-sm text-muted-foreground">
                    {place}
                </p>
            ) : null}
            <ol aria-label={label} aria-describedby={place ? placeId : undefined} className="flex flex-col gap-1">
                {steps.map((step) => {
                    const { icon: Icon, mark, word } = look[step.state];
                    return (
                        <Item
                            key={step.id}
                            render={<li />}
                            size="sm"
                            variant={step.state === 'current' ? 'outline' : 'default'}
                            data-state={step.state}
                            aria-current={step.state === 'current' ? 'step' : undefined}
                            className="flex-nowrap"
                        >
                            <Icon aria-hidden="true" className={cn('size-4 shrink-0', mark)} />
                            <ItemContent className="min-w-0">
                                <ItemTitle className="font-normal">{step.title}</ItemTitle>
                            </ItemContent>
                            <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums">
                                <span className={word}>{t.states[step.state]}</span>
                                {step.detail ? <span className="text-muted-foreground">{step.detail}</span> : null}
                            </span>
                        </Item>
                    );
                })}
            </ol>
        </div>
    );
}
