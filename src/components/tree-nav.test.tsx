// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TreeNav, type TreeRow } from './tree-nav';

const rows: TreeRow[] = [
    { id: 'finding', label: 'Clinical finding', href: '/c/finding', depth: 0, open: true },
    { id: 'endocrine', label: 'Disorder of endocrine system', href: '/c/endocrine', depth: 1, open: true },
    { id: 'diabetes', label: 'Diabetes mellitus', href: '/c/diabetes', depth: 2, open: true, current: true, count: 5 },
    { id: 'type1', label: 'Type 1 diabetes mellitus', href: '/c/type1', depth: 3, open: false, count: 14 },
    { id: 'gestational', label: 'Gestational diabetes', href: '/c/gestational', depth: 3 },
    { id: 'thyroid', label: 'Disorder of thyroid gland', href: '/c/thyroid', depth: 1, open: false },
];

function draw() {
    const onToggle = vi.fn<(id: string) => void>();
    render(<TreeNav label="Hierarchy" rows={rows} onToggle={onToggle} />);
    return onToggle;
}

const item = (name: RegExp) => screen.getByRole('treeitem', { name });

function press(from: RegExp, key: string) {
    const element = item(from);
    act(() => element.focus());
    fireEvent.keyDown(element, { key });
}

describe('TreeNav', () => {
    it('is a tree of links with level, state, position and the current page', () => {
        draw();
        expect(screen.getByRole('tree', { name: 'Hierarchy' })).toBeVisible();
        const diabetes = item(/^Diabetes mellitus/);
        expect(diabetes).toHaveAttribute('href', '/c/diabetes');
        expect(diabetes).toHaveAttribute('aria-level', '3');
        expect(diabetes).toHaveAttribute('aria-expanded', 'true');
        expect(diabetes).toHaveAttribute('aria-current', 'page');
        expect(item(/^Gestational/)).not.toHaveAttribute('aria-expanded');
        expect(item(/^Gestational/)).toHaveAttribute('aria-posinset', '2');
        expect(item(/^Gestational/)).toHaveAttribute('aria-setsize', '2');
        expect(item(/^Disorder of thyroid/)).toHaveAttribute('aria-posinset', '2');
    });

    it('gives one tab stop, on the current page', () => {
        draw();
        expect(item(/^Diabetes mellitus/)).toHaveAttribute('tabindex', '0');
        expect(screen.getAllByRole('treeitem').filter((each) => each.tabIndex === 0)).toHaveLength(1);
    });

    it('moves down and up', () => {
        draw();
        press(/^Diabetes mellitus/, 'ArrowDown');
        expect(item(/^Type 1/)).toHaveFocus();
        press(/^Type 1/, 'ArrowUp');
        expect(item(/^Diabetes mellitus/)).toHaveFocus();
    });

    it('moves to the first and the last row', () => {
        draw();
        press(/^Diabetes mellitus/, 'End');
        expect(item(/^Disorder of thyroid/)).toHaveFocus();
        press(/^Disorder of thyroid/, 'Home');
        expect(item(/^Clinical finding/)).toHaveFocus();
    });

    it('opens a closed node with Right', () => {
        const onToggle = draw();
        press(/^Type 1/, 'ArrowRight');
        expect(onToggle).toHaveBeenCalledWith('type1');
    });

    it('enters the first child of an open node with Right', () => {
        const onToggle = draw();
        press(/^Diabetes mellitus/, 'ArrowRight');
        expect(item(/^Type 1/)).toHaveFocus();
        expect(onToggle).not.toHaveBeenCalled();
    });

    it('closes an open node with Left', () => {
        const onToggle = draw();
        press(/^Diabetes mellitus/, 'ArrowLeft');
        expect(onToggle).toHaveBeenCalledWith('diabetes');
    });

    it('moves from a leaf or a closed node to its parent with Left', () => {
        const onToggle = draw();
        press(/^Gestational/, 'ArrowLeft');
        expect(item(/^Diabetes mellitus/)).toHaveFocus();
        press(/^Disorder of thyroid/, 'ArrowLeft');
        expect(item(/^Clinical finding/)).toHaveFocus();
        expect(onToggle).not.toHaveBeenCalled();
    });

    it('jumps to the next row that starts with a typed letter', () => {
        draw();
        press(/^Clinical finding/, 'd');
        expect(item(/^Disorder of endocrine/)).toHaveFocus();
        press(/^Disorder of endocrine/, 'd');
        expect(item(/^Diabetes mellitus/)).toHaveFocus();
    });

    it('opens and closes a node from its arrow without following the link', () => {
        const onToggle = draw();
        const arrow = item(/^Type 1/).querySelector('span[aria-hidden="true"]');
        if (!arrow) throw new Error('the node should draw its arrow');
        const click = new MouseEvent('click', { bubbles: true, cancelable: true });
        fireEvent(arrow, click);
        expect(onToggle).toHaveBeenCalledWith('type1');
        expect(click.defaultPrevented).toBe(true);
    });
});
