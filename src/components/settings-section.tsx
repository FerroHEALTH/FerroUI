// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { DefinitionList, KeyText } from '@/components/definition-list';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMessages } from '@/i18n';

/**
 * Where a setting's value comes from: the configuration file, the environment, a `--set`
 * argument, an operator in the console, the default, or a measurement now.
 */
export type SettingSource = 'file' | 'environment' | 'set' | 'runtime' | 'default' | 'live';

/** One system setting: its name, its value and where the value comes from. */
export type Setting = { id: string; label: string; value: string; source: SettingSource };

/** The badge that says where a setting's value comes from, with the full sentence on hover and focus. */
export function SettingSourceBadge({ source }: Readonly<{ source: SettingSource }>) {
    const t = useMessages();
    const [word, hint] = {
        file: [t.settings.file, t.settings.fileHint],
        environment: [t.settings.environment, t.settings.environmentHint],
        set: [t.settings.set, t.settings.setHint],
        runtime: [t.settings.runtime, t.settings.runtimeHint],
        default: [t.settings.default, t.settings.defaultHint],
        live: [t.settings.live, t.settings.liveHint],
    }[source];
    return (
        <Tooltip>
            <TooltipTrigger render={<Badge variant="outline" render={<button type="button" aria-label={word} />} />}>
                {word}
            </TooltipTrigger>
            <TooltipContent>{hint}</TooltipContent>
        </Tooltip>
    );
}

/** A card of read-only system settings, titled with the configuration section that holds them. */
export function SettingsSection({
    title,
    section,
    settings,
}: Readonly<{ title: string; section?: string; settings: readonly Setting[] }>) {
    return (
        <Card>
            <CardHeader className="flex items-center gap-2">
                <h2 className="mr-auto min-w-0 text-base font-medium">{title}</h2>
                {section ? (
                    <code className="min-w-0 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                        <KeyText text={section} />
                    </code>
                ) : null}
            </CardHeader>
            <CardContent>
                <DefinitionList
                    items={settings.map((setting) => ({
                        id: setting.id,
                        label: setting.label,
                        value: setting.value,
                        aside: <SettingSourceBadge source={setting.source} />,
                    }))}
                />
            </CardContent>
        </Card>
    );
}
