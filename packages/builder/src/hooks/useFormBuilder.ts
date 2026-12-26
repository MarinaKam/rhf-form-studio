import type { BuilderMessages } from '@builder/types/messages';
import { useCallback, useState, useId } from 'react';
import type { FormConfig } from 'rhf-form-studio/schema';
import {
  appendTextField,
  configurationError,
  parseSource,
  serializeConfig,
} from '@builder/utils/configuration';

export function useFormBuilder(
  config: FormConfig,
  onChange: (config: FormConfig) => void,
  messages: BuilderMessages,
) {
  const editorId = useId();
  const errorId = `${editorId}-error`;
  const [source, setSource] = useState(() => serializeConfig(config));
  const [error, setError] = useState('');

  const apply = useCallback(() => {
    try {
      onChange(parseSource(source));
      setError('');
    } catch (reason) {
      setError(configurationError(reason, messages));
    }
  }, [source, onChange, messages]);

  const addField = useCallback(() => {
    try {
      setSource(serializeConfig(appendTextField(parseSource(source), messages)));
      setError('');
    } catch (reason) {
      setError(configurationError(reason, messages));
    }
  }, [source, messages]);

  const reset = useCallback(() => {
    setSource(serializeConfig(config));
    setError('');
  }, [config]);

  return { editorId, errorId, source, setSource, error, apply, addField, reset };
}
