
import React, { useState, useCallback, useEffect } from 'react';
import { GameState, Character } from './types';
import StartScreen from './components/StartScreen';
import CharacterSelectScreen from './components/CharacterSelectScreen';
import GameplayScreen from './components/GameplayScreen';
import GameOverScreen from './components/GameOverScreen';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.Start);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    const storedHighScore = localStorage.getItem('urbanRushHighScore');
    if (storedHighScore) {
      setHighScore(parseInt(storedHighScore, 10));
    }
  }, []);

  useEffect(() => {
    // This effect handles cases where we might enter a state without the required data.
    if (gameState === GameState.Playing && !selectedCharacter) {
      console.warn("Entered Playing state without a selected character. Returning to character select.");
      setGameState(GameState.CharacterSelect);
    }
  }, [gameState, selectedCharacter]);


  const handleStartGame = useCallback(() => {
    setGameState(GameState.CharacterSelect);
  }, []);

  const handleCharacterSelect = useCallback((character: Character) => {
    setSelectedCharacter(character);
    setGameState(GameState.Playing);
    setScore(0);
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    if (finalScore > highScore) {
      setHighScore(finalScore);
      localStorage.setItem('urbanRushHighScore', finalScore.toString());
    }
    setGameState(GameState.GameOver);
  }, [highScore]);

  const handleRestart = useCallback(() => {
    setGameState(GameState.CharacterSelect);
  }, []);
  
  const handleBackToMenu = useCallback(() => {
    setGameState(GameState.Start);
  }, []);

  const renderScreen = () => {
    switch (gameState) {
      case GameState.Start:
        return <StartScreen onStart={handleStartGame} />;
      case GameState.CharacterSelect:
        return <CharacterSelectScreen onCharacterSelect={handleCharacterSelect} onBack={handleBackToMenu} />;
      case GameState.Playing:
        if (selectedCharacter) {
          return <GameplayScreen character={selectedCharacter} onGameOver={handleGameOver} />;
        }
        // Render nothing while the useEffect redirects
        return null;
      case GameState.GameOver:
        return <GameOverScreen score={score} highScore={highScore} onRestart={handleRestart} onBackToMenu={handleBackToMenu} />;
      default:
        return <StartScreen onStart={handleStartGame} />;
    }
  };

  return (
    <main className="bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center p-4 selection:bg-cyan-400 selection:text-black">
      <div className="w-full max-w-4xl h-[80vh] max-h-[700px] bg-black border-4 border-cyan-400 shadow-[0_0_20px_theme(colors.cyan.400)] rounded-lg relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-gray-700/[0.2] [mask-image:linear-gradient(to_bottom,white_50%,transparent_100%)]"></div>
        <div className="relative z-10 h-full w-full">
          {renderScreen()}
        </div>
      </div>
       <footer className="text-gray-500 text-xs mt-4">
        Urban Rush &copy; 2024. Use Arrow Keys to move. Dodge obstacles and score points.
      </footer>
    </main>
  );
};

export default App;
