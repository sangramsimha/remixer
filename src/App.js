import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

const createEmptyBoard = () =>
  Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null));

const TETROMINOES = {
  I: {
    color: '#46c5f1',
    rotations: [
      [
        [0, 1],
        [1, 1],
        [2, 1],
        [3, 1]
      ],
      [
        [2, 0],
        [2, 1],
        [2, 2],
        [2, 3]
      ]
    ]
  },
  J: {
    color: '#4164fb',
    rotations: [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1]
      ],
      [
        [1, 0],
        [2, 0],
        [1, 1],
        [1, 2]
      ],
      [
        [0, 1],
        [1, 1],
        [2, 1],
        [2, 2]
      ],
      [
        [1, 0],
        [1, 1],
        [0, 2],
        [1, 2]
      ]
    ]
  },
  L: {
    color: '#f6a344',
    rotations: [
      [
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1]
      ],
      [
        [1, 0],
        [1, 1],
        [1, 2],
        [2, 2]
      ],
      [
        [0, 1],
        [1, 1],
        [2, 1],
        [0, 2]
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 2]
      ]
    ]
  },
  O: {
    color: '#f5e547',
    rotations: [
      [
        [1, 0],
        [2, 0],
        [1, 1],
        [2, 1]
      ]
    ]
  },
  S: {
    color: '#58d98c',
    rotations: [
      [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1]
      ],
      [
        [1, 0],
        [1, 1],
        [2, 1],
        [2, 2]
      ]
    ]
  },
  T: {
    color: '#af5fea',
    rotations: [
      [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1]
      ],
      [
        [1, 0],
        [1, 1],
        [2, 1],
        [1, 2]
      ],
      [
        [0, 1],
        [1, 1],
        [2, 1],
        [1, 2]
      ],
      [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, 2]
      ]
    ]
  },
  Z: {
    color: '#ef5a61',
    rotations: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [2, 1]
      ],
      [
        [2, 0],
        [1, 1],
        [2, 1],
        [1, 2]
      ]
    ]
  }
};

const randomTetromino = () => {
  const keys = Object.keys(TETROMINOES);
  return keys[Math.floor(Math.random() * keys.length)];
};

const createPiece = (type) => ({
  type,
  rotationIndex: 0,
  position: { x: Math.floor(BOARD_WIDTH / 2) - 2, y: -1 }
});

const mergePiece = (board, piece) => {
  const merged = board.map((row) => row.slice());
  const shape = TETROMINOES[piece.type].rotations[piece.rotationIndex];

  shape.forEach(([x, y]) => {
    const boardX = piece.position.x + x;
    const boardY = piece.position.y + y;
    if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
      merged[boardY][boardX] = { color: TETROMINOES[piece.type].color };
    }
  });

  return merged;
};

const clearLines = (board) => {
  let clearedLines = 0;
  const filtered = board.filter((row) => {
    const isFull = row.every((cell) => cell !== null);
    if (isFull) {
      clearedLines += 1;
      return false;
    }
    return true;
  });

  while (filtered.length < BOARD_HEIGHT) {
    filtered.unshift(Array(BOARD_WIDTH).fill(null));
  }

  return { board: filtered, clearedLines };
};

function App() {
  const [board, setBoard] = useState(createEmptyBoard);
  const [activePiece, setActivePiece] = useState(null);
  const [nextPiece, setNextPiece] = useState(randomTetromino);
  const [gameState, setGameState] = useState('idle'); // idle | playing | paused | over
  const [score, setScore] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    setLevel(Math.floor(linesCleared / 10) + 1);
  }, [linesCleared]);

  const dropTime = useMemo(() => Math.max(100, 800 - (level - 1) * 70), [level]);

  const isCollision = useCallback(
    (
      piece,
      position = piece.position,
      rotationIndex = piece.rotationIndex,
      boardState = board
    ) => {
      const shape = TETROMINOES[piece.type].rotations[rotationIndex];
      return shape.some(([x, y]) => {
        const boardX = position.x + x;
        const boardY = position.y + y;

        if (boardX < 0 || boardX >= BOARD_WIDTH || boardY >= BOARD_HEIGHT) {
          return true;
        }

        if (boardY >= 0 && boardState[boardY] && boardState[boardY][boardX]) {
          return true;
        }

        return false;
      });
    },
    [board]
  );

  const spawnPiece = useCallback(
    (type, boardState = board) => {
      const newPiece = createPiece(type);
      if (isCollision(newPiece, newPiece.position, newPiece.rotationIndex, boardState)) {
        setGameState('over');
        setActivePiece(null);
        return false;
      }
      setActivePiece(newPiece);
      return true;
    },
    [board, isCollision]
  );

  const startGame = useCallback(() => {
    const firstPiece = randomTetromino();
    const secondPiece = randomTetromino();
    const emptyBoard = createEmptyBoard();
    setBoard(emptyBoard);
    setScore(0);
    setLinesCleared(0);
    setLevel(1);
    setNextPiece(secondPiece);
    setGameState('playing');
    spawnPiece(firstPiece, emptyBoard);
  }, [spawnPiece]);

  const pauseGame = useCallback(() => {
    setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const handlePieceLock = useCallback(
    (piece = activePiece, boardState = board) => {
      if (!piece) {
        return;
      }

      const mergedBoard = mergePiece(boardState, piece);
      const { board: clearedBoard, clearedLines } = clearLines(mergedBoard);

      if (clearedLines > 0) {
        setLinesCleared((prev) => prev + clearedLines);
        const linePoints = [0, 100, 300, 500, 800];
        const earned = linePoints[clearedLines] * level;
        setScore((prev) => prev + earned);
      }

      setBoard(clearedBoard);

      const upcoming = randomTetromino();
      const spawned = spawnPiece(nextPiece, clearedBoard);
      setNextPiece(upcoming);

      if (!spawned) {
        setGameState('over');
      }
    },
    [activePiece, board, level, nextPiece, spawnPiece]
  );

  const handleDrop = useCallback(() => {
    if (!activePiece || gameState !== 'playing') {
      return;
    }

    const newPosition = {
      x: activePiece.position.x,
      y: activePiece.position.y + 1
    };

    if (!isCollision(activePiece, newPosition)) {
      setActivePiece((prev) => (prev ? { ...prev, position: newPosition } : prev));
    } else {
      handlePieceLock(activePiece, board);
    }
  }, [activePiece, board, gameState, handlePieceLock, isCollision]);

  useEffect(() => {
    if (gameState !== 'playing') {
      return undefined;
    }
    const interval = setInterval(() => {
      handleDrop();
    }, dropTime);

    return () => clearInterval(interval);
  }, [dropTime, gameState, handleDrop]);

  const movePiece = useCallback(
    (direction) => {
      if (!activePiece) {
        return;
      }
      const newPosition = {
        x: activePiece.position.x + direction,
        y: activePiece.position.y
      };
      if (!isCollision(activePiece, newPosition)) {
        setActivePiece((prev) => (prev ? { ...prev, position: newPosition } : prev));
      }
    },
    [activePiece, isCollision]
  );

  const rotatePiece = useCallback(() => {
    if (!activePiece) {
      return;
    }

    const pieceData = TETROMINOES[activePiece.type];
    const nextRotation = (activePiece.rotationIndex + 1) % pieceData.rotations.length;
    const offsets = [0, -1, 1, -2, 2];

    for (const offset of offsets) {
      const testPosition = {
        x: activePiece.position.x + offset,
        y: activePiece.position.y
      };
      if (!isCollision(activePiece, testPosition, nextRotation)) {
        setActivePiece((prev) =>
          prev
            ? {
                ...prev,
                rotationIndex: nextRotation,
                position: testPosition
              }
            : prev
        );
        return;
      }
    }
  }, [activePiece, isCollision]);

  const hardDrop = useCallback(() => {
    if (!activePiece) {
      return;
    }

    let dropDistance = 0;
    let testPosition = {
      x: activePiece.position.x,
      y: activePiece.position.y
    };

    while (!isCollision(activePiece, { ...testPosition, y: testPosition.y + 1 })) {
      testPosition = { ...testPosition, y: testPosition.y + 1 };
      dropDistance += 1;
    }

    if (dropDistance > 0) {
      setScore((prev) => prev + dropDistance * level);
    }

    handlePieceLock({ ...activePiece, position: testPosition }, board);
  }, [activePiece, board, handlePieceLock, isCollision, level]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.code === 'Space') {
        event.preventDefault();
      }

      if (gameState !== 'playing') {
        if (event.code === 'Space' && gameState === 'over') {
          startGame();
        }
        return;
      }

      switch (event.code) {
        case 'ArrowLeft':
          event.preventDefault();
          movePiece(-1);
          break;
        case 'ArrowRight':
          event.preventDefault();
          movePiece(1);
          break;
        case 'ArrowDown':
          event.preventDefault();
          handleDrop();
          break;
        case 'ArrowUp':
          event.preventDefault();
          rotatePiece();
          break;
        case 'Space':
          hardDrop();
          break;
        case 'KeyP':
          event.preventDefault();
          pauseGame();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleDrop, hardDrop, movePiece, pauseGame, rotatePiece, startGame]);

  const displayBoard = useMemo(() => {
    const boardCopy = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
    if (!activePiece) {
      return boardCopy;
    }
    const shape = TETROMINOES[activePiece.type].rotations[activePiece.rotationIndex];
    shape.forEach(([x, y]) => {
      const boardX = activePiece.position.x + x;
      const boardY = activePiece.position.y + y;
      if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
        boardCopy[boardY][boardX] = { color: TETROMINOES[activePiece.type].color, active: true };
      }
    });
    return boardCopy;
  }, [activePiece, board]);

  const renderNextPiece = () => {
    const previewGrid = Array.from({ length: 4 }, () => Array(4).fill(null));
    const pieceData = TETROMINOES[nextPiece];
    const shape = pieceData.rotations[0];
    shape.forEach(([x, y]) => {
      if (y >= 0 && y < 4 && x >= 0 && x < 4) {
        previewGrid[y][x] = { color: pieceData.color };
      }
    });

    return (
      <div className="next-piece-grid">
        {previewGrid.map((row, rowIndex) => (
          <div key={`preview-row-${rowIndex}`} className="next-piece-row">
            {row.map((cell, cellIndex) => (
              <div
                key={`preview-cell-${rowIndex}-${cellIndex}`}
                className={`next-piece-cell ${cell ? 'filled' : ''}`}
                style={cell ? { backgroundColor: cell.color } : undefined}
              />
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="app">
      <div className="title">Tetris</div>
      <div className="game-container">
        <div className="board" role="grid" aria-label="Tetris board">
          {displayBoard.map((row, rowIndex) => (
            <div key={`row-${rowIndex}`} className="board-row" role="row">
              {row.map((cell, cellIndex) => (
                <div
                  key={`cell-${rowIndex}-${cellIndex}`}
                  className={`board-cell ${cell ? 'filled' : ''} ${cell?.active ? 'active' : ''}`}
                  style={cell ? { backgroundColor: cell.color } : undefined}
                  role="gridcell"
                />
              ))}
            </div>
          ))}
          {gameState === 'over' && (
            <div className="overlay">
              <div className="overlay-content">
                <h2>Game Over</h2>
                <button type="button" onClick={startGame}>
                  Play Again
                </button>
              </div>
            </div>
          )}
          {gameState === 'idle' && (
            <div className="overlay">
              <div className="overlay-content">
                <h2>Press Start to Play</h2>
              </div>
            </div>
          )}
          {gameState === 'paused' && (
            <div className="overlay">
              <div className="overlay-content">
                <h2>Paused</h2>
                <p>Press P to resume</p>
              </div>
            </div>
          )}
        </div>

        <aside className="sidebar">
          <div className="stats">
            <div className="stat">
              <span className="label">Score</span>
              <span className="value">{score}</span>
            </div>
            <div className="stat">
              <span className="label">Level</span>
              <span className="value">{level}</span>
            </div>
            <div className="stat">
              <span className="label">Lines</span>
              <span className="value">{linesCleared}</span>
            </div>
          </div>

          <div className="next-piece">
            <h3>Next</h3>
            {renderNextPiece()}
          </div>

          <div className="controls">
            <h3>Controls</h3>
            <ul>
              <li>← / → : Move</li>
              <li>↑ : Rotate</li>
              <li>↓ : Soft Drop</li>
              <li>Space : Hard Drop</li>
              <li>P : Pause / Resume</li>
            </ul>
          </div>

          <div className="actions">
            <button type="button" onClick={startGame} className="primary">
              {gameState === 'playing' ? 'Restart' : 'Start Game'}
            </button>
            <button
              type="button"
              onClick={pauseGame}
              disabled={gameState !== 'playing' && gameState !== 'paused'}
            >
              {gameState === 'paused' ? 'Resume' : 'Pause'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
