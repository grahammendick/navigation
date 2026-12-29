'use client';
import { RefreshLink } from 'navigation-react';

const ErrorFallback = () => (
  <div>
    Something went wrong
    <RefreshLink includeCurrentData historyAction="replace">Try again</RefreshLink>
  </div>
);

export default ErrorFallback;
