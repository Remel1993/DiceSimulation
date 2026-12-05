// Unified Rules View wrapper (delegates to WelcomeRulesModal as single source of truth)
import React from 'react';
import { WelcomeRulesModal } from './WelcomeRulesModal';

export const RulesView = ({ setView }: { setView: (v: string) => void; embedded?: boolean }) => (
  <WelcomeRulesModal isOpen={true} onClose={() => setView('hub')} />
);
