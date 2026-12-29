'use client';
import { RefreshLink } from 'navigation-react';

const Error = () => (
  <div>
    Something went wrong
    <RefreshLink includeCurrentData historyAction="replace">Try again</RefreshLink>
  </div>
);

export default Error;
