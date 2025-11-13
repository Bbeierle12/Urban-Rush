import React from 'react';

interface GameHUDProps {
  score: number;
  combo: number;
  layer: number;
  dashReady: boolean;
  dashCooldownProgress: number;
  jumpReady: boolean;
  jumpCooldownProgress: number;
  windDirection: 'none' | 'left' | 'right';
  windStrength: number;
}

const GameHUD: React.FC<GameHUDProps> = ({ score, combo, layer, dashReady, dashCooldownProgress, jumpReady, jumpCooldownProgress, windDirection, windStrength }) => {
  const { name: layerName, color: layerColor } = (() => {
    switch (layer) {
      case 1: return { name: 'ROOFTOPS', color: 'text-yellow-400' };
      case -1: return { name: 'SEWER', color: 'text-green-400' };
      default: return { name: 'STREET', color: 'text-white' };
    }
  })();
  
  const windText = () => {
    if (windDirection === 'none') return 'CALM';
    const strengthText = windStrength < 0.4 ? 'LIGHT' : 'STRONG';
    const arrow = windDirection === 'left' ? '«' : '»';
    return `${arrow} ${strengthText}`;
  };

  return (
    <>
      <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/70 to-transparent flex justify-between items-start text-white z-10 pointer-events-none">
        <div>
          <span className="text-lg font-orbitron text-gray-400">SCORE</span>
          <p className="text-4xl font-orbitron font-bold">{score.toLocaleString()}</p>
        </div>
        <div className="flex flex-col items-center gap-2">
            <div className="text-center">
                <span className="text-lg font-orbitron text-gray-400">LAYER</span>
                <p className={`text-4xl font-orbitron font-bold ${layerColor}`}>{layerName}</p>
            </div>
             <div className="text-center">
                <span className="text-sm font-orbitron text-gray-400">WIND</span>
                <p className="text-xl font-orbitron font-bold text-blue-300">{windText()}</p>
            </div>
        </div>
        <div className="text-right">
          <span className="text-lg font-orbitron text-gray-400">COMBO</span>
          <p className="text-4xl font-orbitron font-bold text-cyan-400">x{combo.toFixed(1)}</p>
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-96 flex justify-center items-end gap-4 text-center pointer-events-none z-10">
        {/* Jump Meter */}
        <div className="w-40">
            <p className={`text-xl font-orbitron font-bold transition-colors ${jumpReady ? 'text-green-400' : 'text-gray-500'}`}>
              {jumpReady ? 'JUMP [W]' : '...'}
            </p>
            <div className="w-full bg-gray-800/50 rounded-full h-2 mt-1 border border-gray-700/50">
              <div 
                className="bg-green-400 h-full rounded-full transition-all duration-100 ease-linear" 
                style={{ width: `${jumpCooldownProgress * 100}%` }}>
              </div>
            </div>
        </div>
        {/* Dash Meter */}
        <div className="w-40">
           <p className={`text-xl font-orbitron font-bold transition-colors ${dashReady ? 'text-cyan-400' : 'text-gray-500'}`}>
            {dashReady ? 'DASH [SPACE]' : 'RECHARGING'}
          </p>
          <div className="w-full bg-gray-800/50 rounded-full h-2 mt-1 border border-gray-700/50">
            <div 
              className="bg-cyan-400 h-full rounded-full transition-all duration-100 ease-linear" 
              style={{ width: `${dashCooldownProgress * 100}%` }}>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default GameHUD;