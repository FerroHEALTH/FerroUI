// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Fragment, useId, useState, type ReactNode, type SyntheticEvent } from 'react';

import { ChoiceField, SwitchField } from '@/components/form-fields';
import type { Language } from '@/components/language-select';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { useShellActions } from '@/components/shell-context';
import { ShortcutList, type Shortcut } from '@/components/shortcut-keys';
import { themes, useTheme, type Density, type Theme } from '@/components/theme-provider';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel, FieldSeparator, FieldSet, FieldLegend } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { dateFormats, dateWriter, isDateFormat, useLocale, useMessages, type DateFormat } from '@/i18n';

/** A person's display choices. */
export type PreferenceValues = {
    theme: Theme;
    density: Density;
    language: string;
    dateFormat: DateFormat;
    timeZone: string;
    singleKeyShortcuts: boolean;
};

// The day each date format is shown on, so a reader sees the form they choose.
const SAMPLE_DATE = new Date('2026-12-18T12:00:00Z');

/** A group of the product's own choices on Preferences, drawn as a fieldset with its legend. */
export type PreferenceSection = { id: string; legend: string; content: ReactNode };

/** One option of a select: its value and what the reader sees. */
export type SelectOption = { value: string; label: string };

function Choose({
    label,
    options,
    value,
    onChange,
}: Readonly<{ label: string; options: readonly SelectOption[]; value: string; onChange: (value: string) => void }>) {
    const id = useId();
    return (
        <Field>
            <FieldLabel id={id}>{label}</FieldLabel>
            <Select items={[...options]} value={value} onValueChange={(next: string | null) => next && onChange(next)}>
                <SelectTrigger aria-labelledby={id} className="w-full sm:w-72">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}

/** Where a console keeps a person's preferences: with their account, or in this browser. */
export type PreferencesKept = 'account' | 'browser';

/**
 * The Preferences page every product has: theme and density, language, date format and time zone,
 * the product's own sections, and the keyboard. Saved through `onSubmit`; `kept` says where, in the
 * page's one line.
 */
export function PreferencesPage({
    initial,
    kept,
    onSubmit,
    cancelHref,
    languages,
    timeZones,
    shortcuts,
    processing,
    sections = [],
}: Readonly<{
    initial: PreferenceValues;
    kept: PreferencesKept;
    onSubmit: (values: PreferenceValues) => void;
    cancelHref: string;
    languages: readonly Language[];
    timeZones: readonly SelectOption[];
    shortcuts: readonly Shortcut[];
    processing?: boolean;
    sections?: readonly PreferenceSection[];
}>) {
    const t = useMessages();
    const { setTheme } = useTheme();
    const shell = useShellActions();
    const [values, setValues] = useState(initial);
    const set = <K extends keyof PreferenceValues>(key: K, value: PreferenceValues[K]) =>
        setValues((was) => ({ ...was, [key]: value }));
    const submit = (event: SyntheticEvent<HTMLFormElement, SubmitEvent>) => {
        event.preventDefault();
        setTheme(values.theme);
        onSubmit(values);
    };
    const themeWords = { light: t.userMenu.light, dark: t.userMenu.dark, system: t.userMenu.system };
    const locale = useLocale();
    const dateFormatOptions = dateFormats.map((format) => ({
        value: format,
        label: t.preferences.dateFormatName(format, dateWriter(locale, values.timeZone, format).date(SAMPLE_DATE)),
    }));
    return (
        <>
            <PageHeader title={t.preferences.title} description={t.preferences.kept[kept]} />
            <form onSubmit={submit} className="max-w-3xl">
                <FieldGroup>
                    <FieldSet>
                        <FieldLegend>{t.preferences.appearance}</FieldLegend>
                        <ChoiceField
                            legend={t.userMenu.theme}
                            name="theme"
                            choices={themes.map((theme) => ({ value: theme, title: themeWords[theme] }))}
                            value={values.theme}
                            onChange={(next) => {
                                const theme = themes.find((each) => each === next);
                                if (theme) set('theme', theme);
                            }}
                        />
                        <ChoiceField
                            legend={t.preferences.density}
                            name="density"
                            choices={[
                                {
                                    value: 'comfortable',
                                    title: t.preferences.comfortable,
                                    description: t.preferences.comfortableHint,
                                },
                                {
                                    value: 'compact',
                                    title: t.preferences.compact,
                                    description: t.preferences.compactHint,
                                },
                            ]}
                            value={values.density}
                            onChange={(next) => set('density', next === 'compact' ? 'compact' : 'comfortable')}
                        />
                    </FieldSet>
                    <FieldSeparator />
                    <FieldSet>
                        <FieldLegend>{t.preferences.languageAndRegion}</FieldLegend>
                        <Choose
                            label={t.userMenu.language}
                            options={languages.map((language) => ({ value: language.code, label: language.name }))}
                            value={values.language}
                            onChange={(next) => set('language', next)}
                        />
                        <Choose
                            label={t.preferences.dateFormat}
                            options={dateFormatOptions}
                            value={values.dateFormat}
                            onChange={(next) => {
                                if (isDateFormat(next)) set('dateFormat', next);
                            }}
                        />
                        <Choose
                            label={t.preferences.timeZone}
                            options={timeZones}
                            value={values.timeZone}
                            onChange={(next) => set('timeZone', next)}
                        />
                    </FieldSet>
                    <FieldSeparator />
                    {sections.map((section) => (
                        <Fragment key={section.id}>
                            <FieldSet>
                                <FieldLegend>{section.legend}</FieldLegend>
                                {section.content}
                            </FieldSet>
                            <FieldSeparator />
                        </Fragment>
                    ))}
                    <FieldSet>
                        <FieldLegend>{t.preferences.keyboard}</FieldLegend>
                        <SwitchField
                            label={t.preferences.singleKey}
                            description={t.preferences.singleKeyHint}
                            name="singleKeyShortcuts"
                            checked={values.singleKeyShortcuts}
                            onChange={(next) => set('singleKeyShortcuts', next)}
                        />
                        <ShortcutList shortcuts={shortcuts} />
                        <Button type="button" variant="link" className="self-start px-0" onClick={shell.showShortcuts}>
                            {t.shortcuts.all}
                        </Button>
                    </FieldSet>
                    <Field orientation="horizontal">
                        <Button type="submit" disabled={processing}>
                            {t.common.save}
                        </Button>
                        <AppLink href={cancelHref} className={buttonVariants({ variant: 'outline' })}>
                            {t.common.cancel}
                        </AppLink>
                    </Field>
                </FieldGroup>
            </form>
        </>
    );
}
