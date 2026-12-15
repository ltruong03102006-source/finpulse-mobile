import React from 'react';
import { centerStyle } from './styles';
import { sanitizeWebViewProps } from '../web-style';

import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';

type ICenterProps = React.ComponentPropsWithoutRef<'div'> &
  VariantProps<typeof centerStyle>;

const Center = React.forwardRef<HTMLDivElement, ICenterProps>(function Center(
  { className, ...props },
  ref
) {
  return (
    <div className={centerStyle({ class: className })} {...sanitizeWebViewProps(props)} ref={ref} />
  );
});

Center.displayName = 'Center';

export { Center };
