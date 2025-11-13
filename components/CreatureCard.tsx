import React from 'react';
import { Character } from '../types';

interface CreatureCardProps {
  character: Character;
  isSelected: boolean;
  onSelect: () => void;
}

const StatBar: React.FC<{ value: number }> = ({ value }) => (
    <div className="w-full bg-gray-700 rounded-full h-2.5">
        <div className="bg-cyan-400 h-2.5 rounded-full" style={{ width: `${value * 10}%` }}></div>
    </div>
);


const CreatureCard: React.FC<CreatureCardProps> = ({ character, isSelected, onSelect }) => {
  const getDashStat = () => {
      // A simple formula to represent dash power based on distance and cooldown
      return (character.dash.distance / 4) * 5 + (3000 - character.dash.cooldown) / 1500 * 5;
  }

  return (
    <div
      onClick={onSelect}
      className={`p-6 rounded-lg border-2 cursor-pointer transition-all duration-200 
                  ${isSelected ? 'border-cyan-400 bg-gray-800 scale-105 shadow-[0_0_15px_theme(colors.cyan.400)]' : 'border-gray-700 bg-gray-900 hover:border-gray-500'}`}
    >
      <div className="flex items-center mb-4">
        <div className={`w-10 h-10 rounded-full ${character.color} mr-4`}></div>
        <h3 className="text-2xl font-orbitron font-bold text-white">{character.name}</h3>
      </div>
      <p className="text-gray-400 text-sm mb-6 h-10">{character.description}</p>
      
      <div className="space-y-4">
        <div>
            <p className="text-xs font-bold text-gray-300 mb-1">SPEED</p>
            <StatBar value={character.speed * 8}/>
        </div>
         <div>
            <p className="text-xs font-bold text-gray-300 mb-1">AGILITY</p>
            <StatBar value={character.agility * 8}/>
        </div>
         <div>
            <p className="text-xs font-bold text-gray-300 mb-1">DASH</p>
            <StatBar value={getDashStat()}/>
        </div>
      </div>
    </div>
  );
};

export default CreatureCard;