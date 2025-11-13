
import React from 'react';

interface StartScreenProps {
  onStart: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-black bg-opacity-50">
      <h1 className="text-7xl md:text-9xl font-orbitron font-black text-cyan-400 drop-shadow-[0_0_10px_theme(colors.cyan.400)] tracking-widest">
        URBAN
      </h1>
      <h1 className="text-7xl md:text-9xl font-orbitron font-black text-white drop-shadow-[0_0_10px_theme(colors.white)] tracking-widest -mt-4">
        RUSH
      </h1>
      <p className="text-gray-300 mt-4 max-w-md">
        A fast-paced lane-crossing action game. Dart through the city, chain near-misses, and chase the high score.
      </p>
      <button
        onClick={onStart}
        className="mt-12 px-10 py-4 font-orbitron text-lg font-bold text-gray-900 bg-cyan-400 rounded-md 
                   hover:bg-white hover:shadow-[0_0_25px_theme(colors.cyan.300)]
                   active:scale-95 transition-all duration-200 ease-in-out
                   border-2 border-cyan-400 hover:border-white"
      >
        START GAME
      </button>
    </div>
  );
};

export default StartScreen;
