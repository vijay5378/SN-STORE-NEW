'use client';

import { useEffect } from 'react';
import { useStore } from './StoreContext';

export function StoreSettingsSync({
  freeShippingThreshold,
  standardShippingFee,
}: {
  freeShippingThreshold: number;
  standardShippingFee: number;
}) {
  const { setFreeShippingConfig } = useStore();
  useEffect(() => {
    setFreeShippingConfig(freeShippingThreshold, standardShippingFee);
  }, [freeShippingThreshold, standardShippingFee, setFreeShippingConfig]);
  return null;
}
