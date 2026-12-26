import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useFormBuilder } from './useFormBuilder';
import { englishBuilderMessages } from '@builder/constants/englishMessages';
import { appendTextField, configurationError } from '@builder/utils/configuration';
import type { FormConfig } from 'rhf-form-studio/schema';

it('reports invalid edits, resets to consumer config and allocates unused field names', () => {
  const config: FormConfig = { version: 1, id: 'builder', nodes: [] };
  const change = vi.fn();
  const { result } = renderHook(() => useFormBuilder(config, change, englishBuilderMessages));
  act(() => result.current.setSource('{'));
  act(() => result.current.addField());
  expect(result.current.error).not.toBe('');
  expect(change).not.toHaveBeenCalled();
  act(() => result.current.reset());
  expect(result.current.error).toBe('');
  expect(JSON.parse(result.current.source)).toEqual(config);
  const next = appendTextField(appendTextField(config));
  expect(next.nodes.map((node) => node.id)).toEqual(['newField1', 'newField2']);
  expect(config.nodes).toEqual([]);
  expect(configurationError('untyped')).toBe(englishBuilderMessages.invalidConfiguration);
});
