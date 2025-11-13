import React, { useState } from 'react';
import { Character } from '../types';
import CreatureCard from './CreatureCard';
import ChevronRightIcon from './icons/ChevronRightIcon';

interface CharacterSelectScreenProps {
  onCharacterSelect: (character: Character) => void;
  onBack: () => void;
}

const CHARACTERS: Character[] = [
  {
    id: 'volt',
    name: 'Volt',
    description: 'A nimble creature of pure energy. Fast and agile.',
    color: 'bg-yellow-400',
    speed: 1.2,
    agility: 1.3,
    dash: { distance: 2, cooldown: 1500 }, // Short dash, fast cooldown
  },
  {
    id: 'shade',
    name: 'Shade',
    description: 'A shadow entity that phases through the city. Balanced stats.',
    color: 'bg-indigo-500',
    speed: 1.0,
    agility: 1.0,
    dash: { distance: 3, cooldown: 2000 }, // Medium dash, medium cooldown
  },
  {
    id: 'scrap',
    name: 'Scrap',
    description: 'A tough, cobbled-together bot. Slower but resilient.',
    color: 'bg-red-600',
    speed: 0.8,
    agility: 0.7,
    dash: { distance: 4, cooldown: 3000 }, // Long dash, slow cooldown
  },
];

const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({ onCharacterSelect, onBack }) => {
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);

  const handleSelect = () => {
    const character = CHARACTERS.find(c => c.id === selectedCharacterId);
    if (character) {
      onCharacterSelect(character);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <h2 className="text-4xl font-orbitron font-bold text-white mb-2">CHOOSE YOUR RIDER</h2>
      <p className="text-gray-400 mb-8">Select a creature to navigate the urban chaos.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl">
        {CHARACTERS.map(char => (
          <CreatureCard
            key={char.id}
            character={char}
            isSelected={selectedCharacterId === char.id}
            onSelect={() => setSelectedCharacterId(char.id)}
          />
        ))}
      </div>
      <div className="mt-10 flex space-x-4">
         <button
            onClick={onBack}
            className="px-8 py-3 font-orbitron text-md font-bold text-cyan-400 bg-transparent border-2 border-cyan-400 rounded-md 
                       hover:bg-cyan-400 hover:text-gray-900
                       active:scale-95 transition-all duration-200 ease-in-out"
        >
            BACK
        </button>
        <button
            onClick={handleSelect}
            disabled={!selectedCharacterId}
            className="px-8 py-3 font-orbitron text-md font-bold text-gray-900 bg-cyan-400 rounded-md 
                       hover:bg-white disabled:bg-gray-600 disabled:cursor-not-allowed
                       active:scale-95 transition-all duration-200 ease-in-out
                       border-2 border-cyan-400 hover:border-white disabled:border-gray-600 flex items-center gap-2"
        >
            RUSH <ChevronRightIcon />
        </button>
      </div>
    </div>
  );
};

export default CharacterSelectScreen;