// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { GlobeIcon } from 'lucide-react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMessages } from '@/i18n';

/** A language a console offers: its BCP 47 code and its name in itself. */
export type Language = { code: string; name: string };

/** The compact language choice of the pages without a signed-in user and of the phone menu. */
export function LanguageSelect({
    languages,
    value,
    onChange,
    className,
}: Readonly<{ languages: readonly Language[]; value: string; onChange: (code: string) => void; className?: string }>) {
    const t = useMessages();
    const items = languages.map((language) => ({ value: language.code, label: language.name }));
    return (
        <Select items={items} value={value} onValueChange={(code: string | null) => code && onChange(code)}>
            <SelectTrigger size="sm" aria-label={t.auth.language} className={className}>
                <GlobeIcon aria-hidden="true" />
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {languages.map((language) => (
                    <SelectItem key={language.code} value={language.code} lang={language.code}>
                        {language.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
