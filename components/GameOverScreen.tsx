
import React from 'react';

interface GameOverScreenProps {
  score: number;
  highScore: number;
  onRestart: () => void;
  onBackToMenu: () => void;
}

const GameOverScreen: React.FC<GameOverScreenProps> = ({ score, highScore, onRestart, onBackToMenu }) => {
  return (
    <div className="absolute inset-0 bg-black bg-opacity-80 flex flex-col items-center justify-center text-center p-8 z-30">
      <h2 className="text-8xl font-orbitron font-black text-red-500 drop-shadow-[0_0_10px_theme(colors.red.500)]">
        GAME OVER
      </h2>
      <div className="mt-8 text-2xl text-gray-300">
        <p>Your Score</p>
        <p className="text-6xl font-orbitron font-bold text-white my-2">{score}</p>
        <p className="text-lg">High Score: <span className="font-bold text-cyan-400">{highScore}</span></p>
      </div>
      <div className="flex flex-col sm:flex-row gap-4 mt-12">
        <button
          onClick={onBackToMenu}
          className="px-10 py-4 font-orbitron text-lg font-bold text-cyan-400 bg-transparent border-2 border-cyan-400 rounded-md 
                    hover:bg-cyan-400 hover:text-gray-900
                    active:scale-95 transition-all duration-200 ease-in-out"
        >
          MAIN MENU
        </button>
        <button
          onClick={onRestart}
          className="px-10 py-4 font-orbitron text-lg font-bold text-gray-900 bg-cyan-400 rounded-md 
                    hover:bg-white hover:shadow-[0_0_25px_theme(colors.cyan.300)]
                    active:scale-95 transition-all duration-200 ease-in-out
                    border-2 border-cyan-400 hover:border-white"
        >
          PLAY AGAIN
        </button>
      </div>
    </div>
  );
};

export default GameOverScreen;
