import type { FieldValues } from 'react-hook-form';

import type { StudioFormProps } from '@studio-react/types/renderer';
import { StudioContext } from '@studio-react/components/StudioForm/StudioContext';
import { Tree } from '@studio-react/components/Tree/Tree';
import { useStudioModel } from '@studio-react/hooks/useStudioModel';

export type {
  FieldBinding,
  FieldComponentProps,
  ComponentRegistry,
  StudioFormProps,
  LayoutRegistry,
  LayoutComponentProps,
} from '@studio-react/types/renderer';

export function StudioForm<T extends FieldValues>(props: StudioFormProps<T>) {
  const { runtime, nodes, identity, submit, documentVersion } = useStudioModel(props);

  return (
    <StudioContext.Provider value={runtime}>
      <form className={props.className} noValidate onSubmit={submit}>
        <Tree
          key={documentVersion}
          nodes={nodes}
          rowPath=""
          identity={identity}
          hidden={false}
          disabled={props.disabled ?? false}
        />
        {props.children}
      </form>
    </StudioContext.Provider>
  );
}
