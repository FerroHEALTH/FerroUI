// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    CircleCheckIcon,
    CircleDashedIcon,
    InfoIcon,
    OctagonXIcon,
    TriangleAlertIcon,
    type LucideIcon,
} from 'lucide-react';
import { cn } from 'cn';

import { Badge } from '@/components/ui/badge';

/** The tones a state takes: what it means, never only how it looks. */
export const tones = ['ok', 'warn', 'bad', 'info', 'neutral'] as const;

/** A state's tone. */
export type Tone = (typeof tones)[number];

const look: Record<Tone, { icon: LucideIcon; className: string }> = {
    ok: { icon: CircleCheckIcon, className: 'border-ok/40 bg-ok-ground text-ok' },
    warn: { icon: TriangleAlertIcon, className: 'border-warn/40 bg-warn-ground text-warn' },
    bad: { icon: OctagonXIcon, className: 'border-bad/40 bg-bad-ground text-bad' },
    info: { icon: InfoIcon, className: 'border-info/40 bg-info-ground text-info' },
    neutral: { icon: CircleDashedIcon, className: 'border-neutral/40 bg-neutral-ground text-neutral' },
};

/**
 * A state drawn as a shape, an icon and a word together, so it never rests on colour alone
 * (WCAG 2.2 SC 1.4.1). The console maps its lifecycle states to tones.
 */
export function StatusBadge({
    tone,
    children,
    className,
}: Readonly<{ tone: Tone; children: string; className?: string }>) {
    const { icon: Icon, className: toneClass } = look[tone];
    return (
        <Badge variant="outline" data-tone={tone} className={cn(toneClass, className)}>
            <Icon aria-hidden="true" data-icon="inline-start" className="shrink-0" />
            {children}
        </Badge>
    );
}
