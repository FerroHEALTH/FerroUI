// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    BanIcon,
    CheckIcon,
    CircleCheckIcon,
    CircleDashedIcon,
    LoaderCircleIcon,
    OctagonXIcon,
    type LucideIcon,
} from 'lucide-react';
import { useId } from 'react';
import { cn } from 'cn';

import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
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

// The circle of a step in a row: the accent with its number now, a check once done, its mark when it
// stopped the run, and a bordered number still to do.
function RowMark({ step, n }: Readonly<{ step: Step; n: number }>) {
    const round = 'flex size-5 shrink-0 items-center justify-center rounded-full text-[0.6875rem] tabular-nums';
    if (step.state === 'current') return <span className={cn(round, 'bg-primary text-primary-foreground')}>{n}</span>;
    if (step.state === 'todo') return <span className={cn(round, 'border')}>{n}</span>;
    const Icon = step.state === 'done' ? CheckIcon : look[step.state].icon;
    return (
        <span className={cn(round, 'bg-muted')}>
            <Icon className={cn('size-3', step.state === 'done' ? undefined : look[step.state].mark)} />
        </span>
    );
}

// The steps of a short flow in one row, after the launch picker's steps: the place line describes the
// list for a screen reader, and every step but the current one keeps its word there.
function StepRow({
    label,
    steps,
    place,
    placeId,
}: Readonly<{ label: string; steps: readonly Step[]; place?: string; placeId: string }>) {
    const t = useMessages().stepper;
    return (
        <>
            {place ? (
                <p id={placeId} className="sr-only">
                    {place}
                </p>
            ) : null}
            <ol
                aria-label={label}
                aria-describedby={place ? placeId : undefined}
                className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[0.8125rem]"
            >
                {steps.map((step, index) => (
                    <li
                        key={step.id}
                        data-state={step.state}
                        aria-current={step.state === 'current' ? 'step' : undefined}
                        className={cn(
                            'flex items-center gap-1.5',
                            step.state === 'current' ? 'font-medium' : 'text-muted-foreground',
                        )}
                    >
                        {index > 0 ? (
                            <span aria-hidden="true" className="mr-0.5 text-muted-foreground">
                                ·
                            </span>
                        ) : null}
                        <span aria-hidden="true" className="contents">
                            <RowMark step={step} n={index + 1} />
                        </span>
                        {step.title}
                        {step.state === 'current' ? null : <span className="sr-only">{t.states[step.state]}</span>}
                    </li>
                ))}
            </ol>
        </>
    );
}

/**
 * The steps of a run in order, each with a mark, its title with any detail wrapped under it, and its
 * word, and a line that says where the run stands ("Step 3 of 5"). The step running now carries
 * `aria-current="step"`. A done step keeps its word for a screen reader and shows the check and its
 * detail, as a finished run reads.
 * `orientation="horizontal"` draws a short flow's steps in one centred row of numbered circles,
 * with the place line for a screen reader alone.
 */
export function Stepper({
    label,
    steps,
    orientation = 'vertical',
}: Readonly<{ label: string; steps: readonly Step[]; orientation?: 'vertical' | 'horizontal' }>) {
    const t = useMessages().stepper;
    const placeId = useId();
    const at = steps.findIndex(stands);
    const stopped = steps.find(stands);
    const place = stopped ? t.place[stopped.state](at + 1, steps.length) : undefined;
    if (orientation === 'horizontal') {
        return <StepRow label={label} steps={steps} place={place} placeId={placeId} />;
    }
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
                            className="flex-nowrap items-start"
                        >
                            <Icon aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', mark)} />
                            <ItemContent className="min-w-0 gap-0.5">
                                <ItemTitle className="line-clamp-none w-auto font-normal break-words">
                                    {step.title}
                                </ItemTitle>
                                {step.detail ? (
                                    <ItemDescription className="line-clamp-none text-xs break-words tabular-nums">
                                        {step.detail}
                                    </ItemDescription>
                                ) : null}
                            </ItemContent>
                            <span className={cn('mt-0.5 shrink-0 text-xs', word)}>{t.states[step.state]}</span>
                        </Item>
                    );
                })}
            </ol>
        </div>
    );
}
